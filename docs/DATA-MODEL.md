# DATA MODEL: SLUICE

Postgres is the source of truth. Redis is a rebuildable fast path and coordination layer (R1).

## 1. Postgres: `sluice` database (`db/migrations/0001_init.sql`)

```sql
-- +goose Up
CREATE TYPE event_status   AS ENUM ('SCHEDULED','ON_SALE','SOLD_OUT','CLOSED');
CREATE TYPE seat_state     AS ENUM ('AVAILABLE','HELD','SOLD');
CREATE TYPE hold_status    AS ENUM ('ACTIVE','PAYMENT_PENDING','CONSUMED','RELEASED','EXPIRED');
CREATE TYPE order_status   AS ENUM ('PENDING_PAYMENT','CONFIRMED','FAILED','EXPIRED','REFUNDED');
CREATE TYPE payment_status AS ENUM ('CREATED','AUTHORIZED','CAPTURED','VOIDED','FAILED','REFUNDED');

CREATE TABLE events (
  id                 uuid PRIMARY KEY DEFAULT uuidv7(),
  slug               text NOT NULL UNIQUE,
  name               text NOT NULL,
  venue              text NOT NULL,
  starts_at          timestamptz NOT NULL,
  prequeue_opens_at  timestamptz NOT NULL,
  sale_opens_at      timestamptz NOT NULL,
  capacity           int    NOT NULL CHECK (capacity > 0),
  price_paise        bigint NOT NULL CHECK (price_paise > 0),
  max_per_user       int    NOT NULL DEFAULT 4 CHECK (max_per_user BETWEEN 1 AND 10),
  status             event_status NOT NULL DEFAULT 'SCHEDULED',
  layout             jsonb  NOT NULL,              -- sections/rows/cols for rendering
  created_at         timestamptz NOT NULL DEFAULT now(),
  CHECK (prequeue_opens_at <= sale_opens_at AND sale_opens_at < starts_at)
);

CREATE TABLE seats (
  event_id    uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  seat_no     int  NOT NULL CHECK (seat_no >= 0),   -- 0..capacity-1, compact for Redis intsets
  label       text NOT NULL,                        -- e.g. C3-27
  section     text NOT NULL,                        -- e.g. C3
  row_no      int  NOT NULL,
  col_no      int  NOT NULL,
  state       seat_state NOT NULL DEFAULT 'AVAILABLE',
  hold_id     uuid,
  held_until  timestamptz,
  order_id    uuid,
  version     bigint NOT NULL DEFAULT 0,            -- bumps on every transition (fencing)
  PRIMARY KEY (event_id, seat_no),
  UNIQUE (event_id, label),
  CONSTRAINT seat_state_shape CHECK (
    (state = 'AVAILABLE' AND hold_id IS NULL     AND held_until IS NULL     AND order_id IS NULL) OR
    (state = 'HELD'      AND hold_id IS NOT NULL AND held_until IS NOT NULL AND order_id IS NULL) OR
    (state = 'SOLD'      AND hold_id IS NULL     AND held_until IS NULL     AND order_id IS NOT NULL)
  )
);
CREATE INDEX seats_hold_idx ON seats (hold_id) WHERE hold_id IS NOT NULL;

CREATE TABLE holds (
  id          uuid PRIMARY KEY,                     -- UUIDv5(NS_HOLD, user_id || ':' || idempotency_key)
  event_id    uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL,
  seat_nos    int[] NOT NULL CHECK (cardinality(seat_nos) BETWEEN 1 AND 10),
  status      hold_status NOT NULL DEFAULT 'ACTIVE',
  fence       bigint NOT NULL,                      -- from Redis INCR (or PG sequence on pg_only)
  expires_at  timestamptz NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE SEQUENCE hold_fence_seq;                     -- fence source when HOLD_PATH=pg_only
CREATE INDEX holds_expiry_idx ON holds (expires_at) WHERE status IN ('ACTIVE','PAYMENT_PENDING');
-- one active hold per user per event
CREATE UNIQUE INDEX holds_one_active_per_user ON holds (event_id, user_id)
  WHERE status IN ('ACTIVE','PAYMENT_PENDING');

CREATE TABLE orders (
  id            uuid PRIMARY KEY DEFAULT uuidv7(),
  event_id      uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id       uuid NOT NULL,
  hold_id       uuid NOT NULL UNIQUE REFERENCES holds(id),   -- one order per hold
  seat_nos      int[] NOT NULL,
  amount_paise  bigint NOT NULL CHECK (amount_paise > 0),
  currency      char(3) NOT NULL DEFAULT 'INR',
  status        order_status NOT NULL DEFAULT 'PENDING_PAYMENT',
  failure_code  text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  confirmed_at  timestamptz
);
CREATE INDEX orders_user_idx ON orders (user_id, created_at DESC);

CREATE TABLE payments (
  id                   uuid PRIMARY KEY DEFAULT uuidv7(),
  order_id             uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  attempt              int  NOT NULL CHECK (attempt BETWEEN 1 AND 3),
  provider             text NOT NULL DEFAULT 'mockpay',
  provider_intent_id   text UNIQUE,
  psp_idempotency_key  text NOT NULL UNIQUE,        -- order:<order_id>:attempt:<n>
  amount_paise         bigint NOT NULL CHECK (amount_paise > 0),
  status               payment_status NOT NULL DEFAULT 'CREATED',
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now(),
  UNIQUE (order_id, attempt)
);
-- I2 backstop: at most one live payment per order
CREATE UNIQUE INDEX payments_one_live_per_order ON payments (order_id)
  WHERE status IN ('AUTHORIZED','CAPTURED');

CREATE TABLE tickets (
  id         uuid PRIMARY KEY DEFAULT uuidv7(),
  event_id   uuid NOT NULL,
  seat_no    int  NOT NULL,
  order_id   uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  user_id    uuid NOT NULL,
  code       text NOT NULL UNIQUE,                  -- e.g. SLC-7Q4K-92XM
  issued_at  timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (event_id, seat_no) REFERENCES seats(event_id, seat_no) ON DELETE CASCADE,
  UNIQUE (event_id, seat_no)                        -- I1: the last line of defence
);

CREATE TABLE event_user_quota (
  event_id         uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id          uuid NOT NULL,
  seats_purchased  int  NOT NULL CHECK (seats_purchased >= 0),
  max_allowed      int  NOT NULL,                   -- copied from events.max_per_user on insert
  PRIMARY KEY (event_id, user_id),
  CONSTRAINT quota_cap CHECK (seats_purchased <= max_allowed)   -- I4
);

CREATE TABLE idempotency_keys (
  user_id        uuid NOT NULL,
  key            text NOT NULL CHECK (length(key) BETWEEN 8 AND 128),
  method         text NOT NULL,
  route          text NOT NULL,                     -- route pattern, not the raw path
  request_hash   bytea NOT NULL,                    -- sha256(method|route|canonical JSON body)
  status         text NOT NULL CHECK (status IN ('STARTED','COMPLETED')),
  response_code  int,
  response_body  jsonb,
  locked_until   timestamptz NOT NULL,              -- STARTED rows become re-executable after this
  created_at     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, key)
);
CREATE INDEX idempotency_gc_idx ON idempotency_keys (created_at);   -- GC after 24h

CREATE TABLE webhook_events (                        -- inbox
  provider      text NOT NULL,
  event_id      text NOT NULL,
  type          text NOT NULL,
  payload       jsonb NOT NULL,
  received_at   timestamptz NOT NULL DEFAULT now(),
  processed_at  timestamptz,
  PRIMARY KEY (provider, event_id)                  -- dedupe
);

CREATE TABLE queue_snapshots (                       -- R1: queue restore after Redis loss
  event_id   uuid PRIMARY KEY REFERENCES events(id) ON DELETE CASCADE,
  presize    bigint,
  tail       bigint NOT NULL DEFAULT 0,
  cursor     bigint NOT NULL DEFAULT 0,
  sold_out   boolean NOT NULL DEFAULT false,
  taken_at   timestamptz NOT NULL DEFAULT now()
);
-- +goose Down
-- drop in reverse order (write it out in the real file)
```
River creates its own tables (`river_job`, ...) through its migrator. `sluice migrate` runs goose first, then River.

**`0002_queue_snapshot_state.sql`** (P4, ADR 0009): `queue_snapshots` also stores what was live when the snapshot was taken, so a restore re-creates exactly that:
```sql
ALTER TABLE queue_snapshots
  ADD COLUMN admit_rate    double precision NOT NULL DEFAULT 0,
  ADD COLUMN offers        bigint[] NOT NULL DEFAULT '{}',   -- outstanding offer tickets
  ADD COLUMN active_uids   uuid[]   NOT NULL DEFAULT '{}',   -- admitted users ...
  ADD COLUMN active_exp_ms bigint[] NOT NULL DEFAULT '{}',   -- ... and their expiries (same order)
  ADD CONSTRAINT queue_snapshots_active_len CHECK (cardinality(active_uids) = cardinality(active_exp_ms));
```
`UpsertQueueSnapshot` only replaces a row whose `taken_at` is not newer, so a slow writer never regresses it.

**`0003_naive_baseline.sql`** (P5, baseline only, deliberately unsafe; renumbered from 0002 by ADR 0009; shape per ADR 0011). Used only when `BASELINE=naive`; nothing in the real system reads these tables, and `/stats` cannot see them:
```sql
-- BASELINE ONLY: check-then-insert sales so concurrent buyers can sell one seat twice.
CREATE TABLE naive_orders (
  order_ref     uuid PRIMARY KEY,                    -- the pseudo-hold id, then the order id
  event_id      uuid NOT NULL,
  user_id       uuid NOT NULL,
  seat_nos      int[] NOT NULL,
  amount_paise  bigint NOT NULL,
  status        text NOT NULL DEFAULT 'PENDING_PAYMENT',  -- PENDING_PAYMENT | CONFIRMED | FAILED
  attempts      int NOT NULL DEFAULT 1,
  pay_status    text NOT NULL DEFAULT 'CREATED',          -- last payment: CREATED | CAPTURED | FAILED
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE naive_sales (                           -- deliberately no UNIQUE (event_id, seat_no)
  id         bigserial PRIMARY KEY,
  event_id   uuid NOT NULL,
  seat_no    int NOT NULL,
  order_ref  uuid NOT NULL,
  user_id    uuid NOT NULL,
  sold_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX naive_sales_lookup_idx ON naive_sales (event_id, seat_no);   -- an index, not a constraint
```

## 2. Postgres: `mockpay` database (owned by the MockPay service only)
Source of truth: `internal/mockpay/migrations/0001_mockpay.sql`, applied by `sluice mockpay` at start-up (goose, embedded). Queries: `internal/mockpay/queries/mockpay.sql` → sqlc package `internal/mockpay/mpdb`.
```sql
CREATE TABLE merchants (
  id              text PRIMARY KEY,                 -- 'sluice' (upserted from config at start-up)
  api_key_hash    bytea NOT NULL,                   -- sha256(MOCKPAY_API_KEY)
  webhook_url     text NOT NULL,
  webhook_secret  text NOT NULL
);

CREATE TABLE intents (
  id               text PRIMARY KEY,                -- pi_<uuidv7 hex>
  merchant_id      text NOT NULL REFERENCES merchants(id),
  idempotency_key  text NOT NULL,
  request_hash     bytea NOT NULL,
  merchant_ref     text NOT NULL,                   -- SLUICE's order_id
  metadata         jsonb NOT NULL DEFAULT '{}',     -- event_id, attempt, run_id
  amount_paise     bigint NOT NULL CHECK (amount_paise > 0),
  currency         char(3) NOT NULL,
  status           text NOT NULL CHECK (status IN ('requires_payment','authorized','captured','canceled','failed','refunded')),
  return_url       text NOT NULL DEFAULT '',        -- hosted checkout redirects here (ADR 0007)
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (merchant_id, idempotency_key)
);
CREATE INDEX intents_ref_idx ON intents (merchant_id, merchant_ref);
CREATE INDEX intents_status_idx ON intents (merchant_id, status, updated_at);

CREATE TABLE ledger_entries (                       -- append-only money movements
  id               bigserial PRIMARY KEY,
  intent_id        text NOT NULL REFERENCES intents(id),
  kind             text NOT NULL CHECK (kind IN ('AUTH','CAPTURE','VOID','REFUND')),
  amount_paise     bigint NOT NULL,
  idempotency_key  text NOT NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (intent_id, kind)                          -- full-amount ops only; no double capture per intent
);

-- Append-only, enforced by the database rather than by convention (ADR 0007):
-- a money movement is corrected by a new entry (VOID, REFUND), never edited.
CREATE FUNCTION ledger_entries_append_only() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'ledger_entries is append-only (% rejected)', TG_OP USING ERRCODE = 'insufficient_privilege';
END;
$$;
CREATE TRIGGER ledger_entries_no_update_delete
  BEFORE UPDATE OR DELETE OR TRUNCATE ON ledger_entries
  FOR EACH STATEMENT EXECUTE FUNCTION ledger_entries_append_only();

CREATE TABLE idempotency (
  merchant_id    text NOT NULL,
  key            text NOT NULL,
  request_hash   bytea NOT NULL,
  response_code  int NOT NULL,
  response_body  jsonb NOT NULL,
  created_at     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (merchant_id, key)
);

CREATE TABLE webhook_deliveries (
  id               bigserial PRIMARY KEY,
  event_id         text NOT NULL,                   -- evt_...; duplicates share an event_id
  intent_id        text NOT NULL,
  type             text NOT NULL,
  payload          jsonb NOT NULL,
  attempt          int NOT NULL DEFAULT 0,
  next_attempt_at  timestamptz NOT NULL DEFAULT now(),
  delivered_at     timestamptz,
  last_error       text
);
CREATE INDEX webhook_due_idx ON webhook_deliveries (next_attempt_at) WHERE delivered_at IS NULL;
```
Duplicate-charge truth comes from the ledger: per `merchant_ref`, count intents that have a `CAPTURE` entry and no `REFUND` entry. An intent's `authorized` flag in the API is derived from the ledger (it has an `AUTH` entry), so a canceled intent still says whether money was ever held. Voiding a `requires_payment` intent cancels it without a ledger entry.

## 3. State machines (pure Go in `internal/orders` and `internal/inventory`, with exhaustive tests)
```
seat:     AVAILABLE ─hold→ HELD ─confirm→ SOLD
          HELD ─release/reclaim→ AVAILABLE
hold:     ACTIVE ─order created→ PAYMENT_PENDING ─confirm→ CONSUMED
          ACTIVE|PAYMENT_PENDING ─release→ RELEASED
          ACTIVE|PAYMENT_PENDING ─reclaim (expired)→ EXPIRED
order:    PENDING_PAYMENT ─confirm→ CONFIRMED
          PENDING_PAYMENT ─hold lost / quota / 3 failed attempts→ FAILED
          PENDING_PAYMENT ─hold reclaimed, money was authorized (voided/refunded first)→ FAILED (HOLD_LOST)
          PENDING_PAYMENT ─hold reclaimed, no money ever authorized→ EXPIRED
          CONFIRMED ─admin refund (not in v1 UI)→ REFUNDED
payment:  CREATED ─authorized→ AUTHORIZED ─captured→ CAPTURED ─refund→ REFUNDED
          CREATED ─declined→ FAILED
          CREATED ─void (intent canceled; it had been authorized at the PSP)→ VOIDED   (ADR 0007)
          AUTHORIZED ─void→ VOIDED
```
Every other transition is rejected. Out-of-order events (for example `captured` arriving before `authorized`) apply only if they move forward; regressions are ignored and counted.

## 4. Redis keyspace
Every per-event key carries the hash tag `{e:<eid>}`, so it's cluster-safe and Lua can touch all of them at once. Seat numbers are ints, so sets use the compact intset encoding.

| Key | Type | Meaning |
|---|---|---|
| `sl:{e:<eid>}:meta` | HASH | capacity, max_per_user, sale_opens_ms, price, status, loaded=1 |
| `sl:{e:<eid>}:avail` | SET\<int\> | seats free to hold |
| `sl:{e:<eid>}:sold` | SET\<int\> | seats sold |
| `sl:{e:<eid>}:hold:<hid>` | HASH | uid, seats (csv), exp_ms, fence, state (ACTIVE\|PAYMENT); `PEXPIREAT` exp + 10 min safety |
| `sl:{e:<eid>}:holds` | ZSET | hid → exp_ms (sweeper index) |
| `sl:{e:<eid>}:holding` | SET\<uid\> | users who currently hold seats |
| `sl:{e:<eid>}:fence` | INT | monotonic fence counter |
| `sl:{e:<eid>}:ver` | INT | seat-map version (bumps on every seat change; a rebuild sets it to at least `now_ms`, so it never repeats after a flush) |
| `sl:{e:<eid>}:rebuild_lock` | STRING | `SET NX PX 30000` token: one process rebuilds an event at a time (§6, ADR 0006) |
| `sl:{e:<eid>}:q:pre` | ZSET | uid → random score (pre-queue lottery) |
| `sl:{e:<eid>}:q:presize` | INT | ZCARD(pre), frozen at T0 (SET NX) |
| `sl:{e:<eid>}:q:tail` | INT | post-T0 join counter |
| `sl:{e:<eid>}:q:cursor` | INT | highest ticket offered |
| `sl:{e:<eid>}:q:user:<uid>` | STRING | `<pre\|ticket>:<rejoins>`, e.g. `pre:0` or `41234:1` (ADR 0008) |
| `sl:{e:<eid>}:q:offers` | ZSET | ticket → claim deadline ms |
| `sl:{e:<eid>}:q:active` | ZSET | uid → admission lease expiry ms = `min(last admission-token request + ADMISSION_IDLE_TTL, cap)`, renewed by `queue_touch`. Removed early when the user's hold or order ends (`hold_consume`, `hold_release` with free_admission, `inventory_repair`) and by the tick once the lease passes (ADR 0010 addendum) |
| `sl:{e:<eid>}:q:cap` | ZSET | uid → admission hard cap ms (claim + `ADMISSION_TTL`, the admission token's `exp`). Written by `queue_claim`, pruned by `queue_tick` |
| `sl:{e:<eid>}:q:soldout` | STRING | `1` once sold out |
| `sl:{e:<eid>}:q:rate` | STRING | admit_rate_ema in admissions/s, a time-decayed counter `rate·e^(−dt/τ) + k/τ`, τ = 5 s (written by tick) |
| `sl:{e:<eid>}:q:rate_at` | STRING | ms timestamp of the last `q:rate` update |
| `sl:{e:<eid>}:q:init` | STRING | `1` once the queue counters were initialised from `queue_snapshots` (zeros for a fresh event). `queue_join` / `queue_tick` answer `NOT_INIT` without it (ADR 0009) |
| `sl:{e:<eid>}:q:opens` | STRING | T0 override in ms, set by admin open-sale; `queue_join` / `queue_tick` prefer it to the caller's cached `sale_opens_at` (ADR 0009) |
| `sl:{e:<eid>}:audit` | HASH | live audit cache (oversold, dup, orphan, at_ms), written by the worker every 5 s |
| `sl:{e:<eid>}:demo` | HASH | Reserved, never written: the demo rush is cut from v1 (ADR 0020) |
| `rate:sl:rl:<rule>:<ip or user>:<subject>` | — | redis_rate GCRA keys (the library prepends `rate:`) |

Redis config: `appendonly yes`, `appendfsync everysec`, **`maxmemory-policy noeviction`** (a silent eviction would be data loss; writes must fail loudly instead).

## 5. Lua script contracts (`internal/redisx/scripts/`)
Every script is atomic and idempotent where noted, and returns a status string first. The Go side passes **all** randomness and time in through ARGV; scripts never read the clock or call math.random (the one exception is `SPOP` in `hold_best`; scripts replicate as effects). Key names come only from `internal/redisx/keys`, and every script declares its keys in KEYS. The two that touch hold hashes by id (`inventory_load`, `inventory_repair`) build those names from the event prefix, which carries the same hash tag, so they stay in one slot. Every script has a direct test against Redis 8 (`internal/redisx/scripts_test.go`).

Hold ids are deterministic: `hid = UUIDv5(NS_HOLD, user_id || ':' || idempotency_key)` with `NS_HOLD = UUIDv5(NameSpaceURL, "https://sluice.dev/ns/hold")`. Expiries are whole milliseconds, so Redis `exp_ms`, PG `holds.expires_at` and `seats.held_until` are the same instant.

| Script | Input (ARGV) | Effect | Returns |
|---|---|---|---|
| `hold_seats.lua` | hid, uid, now_ms, ttl_ms, seat... | If the hold exists → REPLAY. If `meta.loaded` ≠ 1 → NOT_LOADED (the API rebuilds the event, then retries once). If `q:soldout` is set → SOLD_OUT. If uid is already in `holding` → HOLD_LIMIT. If any seat isn't in `avail` → TAKEN with the list. Otherwise SREM avail, INCR fence, HSET hold, PEXPIREAT exp + 10 min, ZADD holds, SADD holding, INCR ver. (The per-user quota is pre-checked in PG inside the hold transaction, after the grant, and enforced at confirm; ADR 0006.) | `OK fence exp` \| `REPLAY fence exp seats_csv uid` \| `TAKEN s...` \| `HOLD_LIMIT` \| `SOLD_OUT` \| `NOT_LOADED` |
| `hold_best.lua` | hid, uid, now_ms, ttl_ms, qty | Same guards. If SCARD(avail) < qty → INSUFFICIENT n. Otherwise SPOP avail qty (sorted), then the same bookkeeping | `OK fence exp seats...` \| `INSUFFICIENT n` \| ... |
| `hold_extend.lua` | hid, new_exp_ms | Set state=PAYMENT and the new exp; PEXPIREAT; ZADD holds | `OK` \| `MISSING` |
| `hold_consume.lua` | hid, uid (`''` = from the hash) | SADD sold seats; SREM avail seats; DEL hold; ZREM holds; SREM holding uid; INCR ver. If missing: ZREM holds only. Then (the order is CONFIRMED) release the admission: ZREM `q:active` uid unless uid is still in `holding` (ADR 0010 addendum) | `OK seats_csv freed` \| `MISSING freed` (freed = 0\|1; idempotent) |
| `hold_release.lua` | hid, uid (`''` = from the hash), free_admission (0\|1) | If present (consumed holds are already deleted): SADD avail every seat not in `sold`; DEL; ZREM; SREM holding; INCR ver. If missing: ZREM holds only. With free_admission = 1 (the hold or its order ended in PG: user release, expiry, order FAILED/EXPIRED) also ZREM `q:active` uid unless uid is still in `holding`; a compensation passes 0 (ADR 0010 addendum) | `OK seats_csv freed` \| `MISSING freed` (freed = 0\|1; idempotent) |
| `inventory_repair.lua` | prefix, n, hid × n, then (seat, `A`\|`H`\|`S`)... | Forget n holds without touching avail (DEL hash, ZREM, SREM holding uid, ZREM `q:active` uid: a forgotten hold is one PG already ended), then set each seat to PG's state: A → in avail; H → in neither set; S → in sold. INCR ver. Used after a compensation (seats PG says are taken) and after a PG takeover (ADR 0006) | `OK` |
| `queue_join.lua` | uid, now_ms, sale_opens_ms, rand_score, rejoin(0/1), max_rejoins | `q:init` missing → NOT_INIT (the API restores, then retries once; ADR 0009). T0 = `q:opens` if set, else ARGV. If now ≥ open and presize unset → freeze. An existing pre entry is resolved to its lottery ticket once frozen. Existing entry and not a rejoin → return it. Sold out → SOLD_OUT. Rejoin: honoured only after OFFER_EXPIRED (ticket ≤ cursor, offer gone or past its deadline, user not active), else the current entry is returned; past max_rejoins → REJOIN_LIMIT. Pre path (only while presize is **unset**): ZADD pre NX. Post path: ticket = presize + INCR tail (ADR 0008) | `PRE` \| `TICKET n` \| `SOLD_OUT` \| `REJOIN_LIMIT` \| `NOT_INIT` |
| `queue_resolve.lua` | uid | ZRANK pre uid + 1 → store it as the user's ticket (idempotent). presize unset → PENDING | `TICKET n` \| `PENDING` \| `NOT_FOUND` |
| `queue_claim.lua` | ticket, uid, now_ms, admission_ttl_ms, idle_ttl_ms | Sold out → SOLD_OUT. uid already active → ADMITTED with its `q:cap` (the lease expiry if `q:cap` was lost to a flush; idempotent). ticket > cursor → WAITING. Offer missing or expired → OFFER_EXPIRED. Otherwise ZREM offers, ZADD active `min(now + idle, cap)`, ZADD cap `now + admission_ttl` | `ADMITTED cap new(1\|0)` \| `OFFER_EXPIRED` \| `SOLD_OUT` \| `WAITING` |
| `queue_touch.lua` | KEYS active, init; uid, now_ms, idle_ttl_ms, cap_ms (the token's exp) | Reports the lease state and renews a live lease. `UNKNOWN` if `init` is missing (Redis lost the queue state). `LAPSED` if uid is not in `active` or its score is ≤ now (never renewed). Otherwise `LIVE` and `ZADD active XX GT CH min(now + idle, cap) uid` (never re-creates, never shortens, never passes the cap). `POST /holds` and `POST /orders` refuse `LAPSED` with 403 `ADMISSION_EXPIRED` (ADR 0010 addendum parts 2–3) | `OK renewed(1\|0) LIVE\|LAPSED\|UNKNOWN` |
| `queue_leave.lua` | uid, ticket (0 = none) | ZREM active; DEL user entry; ZREM offers ticket; before the freeze also ZREM pre uid | `OK` |
| `queue_tick.lua` | now_ms, sale_opens_ms, max_active, overadmit, min_admit, max_per_tick, offer_ttl_ms, rate_tau_ms | `meta.loaded` ≠ 1 → NOT_LOADED (never mistaken for sold out). `q:init` missing → NOT_INIT (the worker restores, then re-ticks). T0 = `q:opens` if set. Otherwise the algorithm in ARCHITECTURE §5 | `NOT_LOADED` \| `NOT_INIT` \| `PREQUEUE` \| `PAUSED` \| `SOLD_OUT` \| `ADMITTING k target seeking outstanding expired_offers` |
| `queue_restore.lua` | now_ms, offer_ttl_ms, presize (−1 = unfrozen), tail, cursor, soldout, rate, n_offers, ticket..., n_active, (uid, exp_ms)... | If `q:init` exists → ALREADY. Else SET presize NX, tail/cursor = max(current, snapshot), soldout, rate; ZADD offers NX each ticket with deadline now + OFFER_CLAIM_TTL; ZADD active NX each still-live (uid, exp); SET `q:init` (ADR 0009) | `OK` \| `ALREADY` |
| `queue_dump.lua` | — | One read for the snapshot writer: init, presize (−1), tail, cursor, soldout, rate, ZCARD pre, the offer tickets, the active (uid, exp) pairs | flat array |
| `queue_reopen.lua` | sale_opens_ms | Admin open-sale. If anybody holds a ticket or lottery entry (presize + tail + ZCARD pre > 0) or sold out → BUSY. Else DEL presize, tail, cursor, offers, active, rate, rate_at; SET `q:init`; SET `q:opens` = new T0 | `OK` \| `BUSY joined` |
| `snapshot.lua` | — | One read of cursor, presize, tail, soldout, SCARD avail, ZCARD holds, SCARD sold, ver, rate, ZCARD offers, ZCARD active, ZCARD pre | array |
| `inventory_load.lua` | prefix, now_ms, fence_floor, capacity, max_per_user, sale_opens_ms, price, status, n_avail, avail..., n_sold, sold..., then per live hold: hid, uid, exp_ms, fence, state, seats_csv | Delete the old hold hashes, meta, avail, sold, holds and holding; SADD avail and sold (chunks of 5,000); recreate each hold hash, its ZADD and its holding entry; fence = max(current, fence_floor); ver = max(current + 1, now_ms); HSET meta last, with loaded=1 (used by rebuild) | `OK` |

## 6. Rebuild procedures (R1)
- **Inventory rebuild** (`inventory.Service.Rebuild`; admin endpoint `POST /admin/events/{id}/rebuild-cache`, plus automatically through `EnsureLoaded` whenever `meta.loaded` is missing: the worker checks every open event on each sweeper tick, and a hold script that answers NOT_LOADED triggers it in the API). Steps: reclaim expired holds in PG first (the sweeper's PG pass). Then, in one REPEATABLE READ read-only snapshot, read `seats`, the live holds and `max(holds.fence)`. avail = AVAILABLE seats plus HELD seats whose `held_until` has passed (a hold takes those over in PG). sold = SOLD. Recreate the hold hashes, the `holds` ZSET and `holding` from live, unexpired PG holds, then run `inventory_load.lua`. `EnsureLoaded` takes `rebuild_lock` (SET NX, 30 s) so one process rebuilds at a time; the others answer 503 with `Retry-After: 1`. Throughout, PG wins. Tested by `TestRebuildAfterFlushAll`: 300 holds, `FLUSHALL`, rebuild, then Redis matches PG seat by seat and hold by hold.
- **Queue restore** (`queue.Restorer`, `queue_restore.lua`; ADR 0009). The worker's `Snapshotter` writes `queue_snapshots` every 1 s for every open event whose `q:init` is set (never for a flushed, unrestored queue, so a flush cannot overwrite a good snapshot with zeros). It stores presize, tail, cursor, soldout, admit_rate, the outstanding offer tickets and the live admissions. `queue_join` and `queue_tick` answer `NOT_INIT` while `q:init` is missing; the API join path and the worker's ticker then restore from the snapshot (zeros for a fresh event) and retry once. The restore runs once per Redis lifetime of an event (`q:init` gate). Users carry signed queue tokens (ticket inside), so positions survive exactly. Outstanding offers get a fresh claim deadline, and live admissions come back with their original expiry, so a user who had claimed is not admitted again. Offers made after the last snapshot (≤ 1 s) are simply re-offered as the cursor advances; a claim made after it can be repeated once by the same uid (still one entry in `active`; HOLD_LIMIT and the PG quota still bind). Users whose dedupe key (`q:user`) or lottery entry was lost may rejoin at the back, and their old token stays valid. Tested by `TestRestoreAfterFlushAll`.

## 7. Seed data (`sluice seed`, idempotent)
| slug | Name (fictional) | Capacity | Layout | Price | Notes |
|---|---|---|---|---|---|
| `tatkal-chn-sbc` | Demo Express, Chennai → Bengaluru (Tatkal drop) | 500 | 10 coaches C1–C10 × 10 rows × 5 seats (3+2, aisle after col 3) | ₹1,250 (125000 paise) | Rush event. Sale opens `now + 10 min` on seed (admin can reset or open-sale) |
| `quiet-tuesday` | Quiet Tuesday, Chennai → Bengaluru | 500 | same | ₹1,250 | On sale immediately, no rush |

Labels are `C<coach>-<1..50>`. `seat_no = (coach−1)×50 + (row−1)×5 + (col−1)`. The layout JSON carries coach, row and col so the UI can draw it.

**Layout JSON** (`events.layout`, ADR 0005). It's a compact descriptor; the per-seat truth stays in `seats`:
```json
{ "version": 1, "kind": "train", "cols": 5, "aisle_after_col": 3, "seats_per_coach": 50,
  "coaches": [ { "coach": 1, "label": "C1", "first_seat_no": 0, "rows": 10, "seats": 50 }, ... ] }
```
Within a coach, `seat_no = first_seat_no + (row−1)×cols + (col−1)` and `label = <label>-<seat_no − first_seat_no + 1>`. Only the last coach can be partial (capacity not a multiple of 50).

**Seed rules:** the rush event's `sale_opens_at = now + 10 min` (or `--opens-in`). quiet-tuesday goes on sale at seed time (`ON_SALE`). `prequeue_opens_at` = seed time, `starts_at = sale_opens_at + 3 h` (`DepartureLead`). Re-running seed keeps an existing event's sale times, status, capacity and seats: it fills in missing seats and refuses a capacity mismatch. The one thing it changes is the departure: when `starts_at` is sooner than `max(now, sale_opens_at) + 3 h`, it is moved forward to that, never earlier (`RollDepartureForward`, ADR 0022), so a kept demo volume never shows a train that already left. Re-time the sale with the admin open-sale endpoint.

`sluice seed --event loadtest-big --capacity 50000` (rush/test only) creates a large event for the k6 checkout-capacity test.
