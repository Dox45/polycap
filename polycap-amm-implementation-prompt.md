# POLYCAP — Tradeable AMM Prediction Market: Full Implementation Prompt

## CONTEXT & MISSION

You are implementing a **tradeable binary prediction market system** for Polycap, replacing its existing pari-mutuel (pool-based) system. The goal is to make prediction markets feel like **real financial trading** — not betting. Users should see price charts, analyze market movement, place buy/sell orders through a TradingView-style interface, and trade shares in real time.

This is a **full-stack implementation** covering:
1. Database schema (PostgreSQL)
2. Core AMM pricing engine (business logic)
3. Backend API routes (Next.js serverless)
4. Frontend UI (React/Next.js — TradingView-style)

**Do not migrate existing pari-mutuel markets.** The old user market creation will exist side by side with this new one, that way users can decide to either create a pari-mutel always locked market but can also create a tradeable market that allows early exit

---

## TECH STACK

| Pricing Engine | Constant Product AMM (x * y = k) adapted for binary markets |
| Currency | USDT deposited → displayed as ₦ (Naira equivalent) at a fixed or dynamic conversion rate |
| Fee | 3% platform fee on net winnings at resolution |
| Market Types | Binary only: YES / NO |

---

## PART 1 — CORE CONCEPTS & MENTAL MODEL

### 1.1 What Changes From Pari-Mutuel

In the existing pari-mutuel system:
- Users deposit into a pool
- Odds are calculated at the END when the market closes
- No trading during the market — you are locked in

In the new AMM system:
- Shares are bought and sold at **any time** before resolution
- Price is determined **algorithmically in real time** by the AMM formula
- Users can exit early by selling shares back to the market
- Price movements are recorded and displayed as a trading chart
- The market feels like a stock/crypto trading terminal

### 1.2 The Binary Share Model

Every market has exactly two share types:

- **YES shares**: Pay out ₦100 per share if event resolves YES
- **NO shares**: Pay out ₦100 per share if event resolves NO

At any time:
```
YES_price + NO_price = ₦100
```

This identity is always maintained. If YES = ₦65, NO = ₦35 automatically.

The YES price represents the market's **implied probability** of the event happening:
- YES = ₦65 → market believes 65% chance of YES
- YES = ₦30 → market believes 30% chance of YES

### 1.3 How Shares Are Created (Self-Seeding, No LP Required)

When a user buys YES shares, the AMM mints new YES shares and prices them according to the reserve ratio. The user's deposited USDT goes into the **market liquidity pool**, which backs all future payouts.

The pool is always fully collateralized:
```
Total Pool = (Total YES shares outstanding × YES_price) + (Total NO shares outstanding × NO_price)
```

No external liquidity provider is ever needed. The buyers on both sides collectively fund the payout. The AMM formula governs pricing automatically.

---

## PART 2 — AMM PRICING ENGINE

### 2.1 The Formula

Polycap uses a **Constant Product Market Maker** adapted for binary prediction markets, the same model pioneered by Uniswap but applied to YES/NO share reserves.

The AMM maintains two virtual reserves:
- `yes_reserve`: virtual pool of YES shares available
- `no_reserve`: virtual pool of NO shares available

The invariant is:
```
yes_reserve × no_reserve = k  (constant)
```

The price of YES shares at any moment:
```
YES_price = no_reserve / (yes_reserve + no_reserve)
NO_price  = yes_reserve / (yes_reserve + no_reserve)
```

Verify the identity holds:
```
YES_price + NO_price = no_reserve/(yes_reserve+no_reserve) + yes_reserve/(yes_reserve+no_reserve) = 1 ✓
```

### 2.2 Initial Seeding (Market Creation)

When a market creator stakes on a side, the initial reserves are set symmetrically, anchoring the starting price based on the creator's initial deposit.

**Rule:** Markets start at 50/50 (₦50 YES / ₦50 NO) unless the creator explicitly seeds with a bias.

For simplicity, initialize symmetrically:
```
yes_reserve = INITIAL_LIQUIDITY
no_reserve  = INITIAL_LIQUIDITY
k           = yes_reserve × no_reserve
```

Where `INITIAL_LIQUIDITY` = the minimum pool threshold set by the creator (in share units, e.g. 1000 virtual shares each side).

The creator's stake is treated as the **first buy order** on their chosen side, which shifts the price immediately from 50/50.

### 2.3 Buying YES Shares — Step-by-Step Calculation

When a user wants to spend amount `Δ` (in ₦) to buy YES shares:

**Step 1:** Calculate how many YES shares they receive.

The user's ₦ deposit increases the NO reserve (they are effectively trading ₦ for YES, which depletes the YES reserve). Using constant product:

```
new_no_reserve  = no_reserve + Δ
new_yes_reserve = k / new_no_reserve
shares_received = yes_reserve - new_yes_reserve
```

**Step 2:** Update reserves:
```
yes_reserve = new_yes_reserve
no_reserve  = new_no_reserve
```

**Step 3:** Recalculate price:
```
new_YES_price = no_reserve / (yes_reserve + no_reserve)
```

**Full Example:**

```
Initial state:
  yes_reserve = 1000
  no_reserve  = 1000
  k           = 1,000,000
  YES_price   = 1000/(1000+1000) = 0.50 → ₦50

User buys YES worth ₦200:

  new_no_reserve  = 1000 + 200 = 1200
  new_yes_reserve = 1,000,000 / 1200 = 833.33
  shares_received = 1000 - 833.33 = 166.67 YES shares

  Average price paid = ₦200 / 166.67 = ₦1.20 per share
  (Note: price moved against them — this is price impact / slippage)

New state:
  yes_reserve = 833.33
  no_reserve  = 1200
  YES_price   = 1200 / (833.33 + 1200) = 0.59 → ₦59

Price moved from ₦50 → ₦59 due to this buy. ✓
```

### 2.4 Buying NO Shares — Step-by-Step Calculation

Symmetrically, buying NO shares depletes no_reserve:

```
new_yes_reserve = yes_reserve + Δ
new_no_reserve  = k / new_yes_reserve
shares_received = no_reserve - new_no_reserve
```

### 2.5 Selling YES Shares (Early Exit) — Step-by-Step Calculation

When a user sells `s` YES shares back to the AMM:

```
new_yes_reserve = yes_reserve + s
new_no_reserve  = k / new_yes_reserve
proceeds        = no_reserve - new_no_reserve  (in ₦)
```

Update reserves:
```
yes_reserve = new_yes_reserve
no_reserve  = new_no_reserve
```

**Full Example (continuing from above):**

```
Current state after previous buy:
  yes_reserve = 833.33
  no_reserve  = 1200
  k           = 1,000,000

User sells 100 YES shares:

  new_yes_reserve = 833.33 + 100 = 933.33
  new_no_reserve  = 1,000,000 / 933.33 = 1071.43
  proceeds        = 1200 - 1071.43 = ₦128.57

Price after sell:
  YES_price = 1071.43 / (933.33 + 1071.43) = 0.534 → ₦53.4

Price moved from ₦59 → ₦53.4 due to sell pressure. ✓
```

### 2.6 Price Impact & Slippage

Large trades relative to pool size cause significant price impact. This is intentional — it discourages market manipulation.

**Price Impact formula:**
```
price_impact = |new_price - old_price| / old_price × 100%
```

Always calculate and display this to the user BEFORE they confirm a trade. If price impact > 5%, show a warning.

### 2.7 The 20% Maximum Stake Per Side Rule

To prevent any single user from dominating a side (which would cause extreme price impact and manipulation), enforce:

```
MAX_STAKE_PER_USER_PER_SIDE = 20% of that side's current pool value
```

At any point:
```
yes_pool_value = total ₦ deposited by all YES buyers
user_yes_stake = total ₦ spent by this user on YES in this market

if (user_yes_stake + new_spend) > (0.20 × yes_pool_value):
    REJECT transaction → "You have reached the maximum stake limit for this side"
```

This is checked server-side before every trade execution.

### 2.8 Minimum Pool Threshold (Market Goes Live)

Each market has a `minimum_pool` set by the creator. The market is in **PENDING** status until:

```
total_yes_deposits + total_no_deposits >= minimum_pool
```

AND both sides have at least one participant (you cannot go live with 100% on one side only — enforce minimum of 10% on each side).

Once threshold is crossed, status changes to **ACTIVE** and trading begins.

In PENDING state, users can deposit (pre-seed) but no price movement is recorded. The market seeds at 50/50.

---

## PART 3 — DATABASE SCHEMA (PostgreSQL)

Implement the following new tables exactly. Use UUIDs for all primary keys.

```sql
-- MARKETS TABLE
CREATE TABLE tradeable_markets (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id        UUID NOT NULL REFERENCES users(id),
  title             TEXT NOT NULL,
  description       TEXT,
  category          TEXT,                          -- e.g. 'sports', 'entertainment', 'politics'
  resolution_source TEXT NOT NULL,                 -- verifiable source of truth URL or description
  
  -- AMM State
  yes_reserve       NUMERIC(20, 6) NOT NULL DEFAULT 1000,
  no_reserve        NUMERIC(20, 6) NOT NULL DEFAULT 1000,
  k_constant        NUMERIC(30, 6) NOT NULL DEFAULT 1000000,
  
  -- Pool tracking
  yes_pool_total    NUMERIC(20, 6) NOT NULL DEFAULT 0,  -- total ₦ deposited on YES side
  no_pool_total     NUMERIC(20, 6) NOT NULL DEFAULT 0,  -- total ₦ deposited on NO side
  total_volume      NUMERIC(20, 6) NOT NULL DEFAULT 0,  -- cumulative trading volume
  
  -- Thresholds
  minimum_pool      NUMERIC(20, 6) NOT NULL,            -- creator-set minimum to go live
  max_user_stake_pct NUMERIC(5,2)  NOT NULL DEFAULT 20, -- default 20%
  
  -- Pricing
  yes_price         NUMERIC(10, 6) NOT NULL DEFAULT 0.5, -- current YES price (0-1 scale, ×100 = ₦)
  no_price          NUMERIC(10, 6) NOT NULL DEFAULT 0.5,
  
  -- Status
  status            TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'active', 'closed', 'resolved', 'cancelled')),
  winning_outcome   TEXT CHECK (winning_outcome IN ('yes', 'no', NULL)),
  
  -- Resolution
  resolution_notes  TEXT,
  resolved_by       UUID REFERENCES users(id),
  resolved_at       TIMESTAMPTZ,
  
  -- Metadata
  closes_at         TIMESTAMPTZ NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- POSITIONS TABLE (user share holdings)
CREATE TABLE positions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id),
  market_id       UUID NOT NULL REFERENCES markets(id),
  side            TEXT NOT NULL CHECK (side IN ('yes', 'no')),
  
  shares_held     NUMERIC(20, 6) NOT NULL DEFAULT 0,    -- current shares owned
  avg_cost_price  NUMERIC(10, 6) NOT NULL DEFAULT 0,    -- average ₦ paid per share
  total_invested  NUMERIC(20, 6) NOT NULL DEFAULT 0,    -- total ₦ spent (for this side)
  total_sold      NUMERIC(20, 6) NOT NULL DEFAULT 0,    -- total ₦ received from sells
  realized_pnl    NUMERIC(20, 6) NOT NULL DEFAULT 0,    -- locked-in profit/loss from sells
  
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  UNIQUE(user_id, market_id, side)
);

-- TRADES TABLE (every buy/sell event — this feeds the price chart)
CREATE TABLE trades (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id       UUID NOT NULL REFERENCES markets(id),
  user_id         UUID NOT NULL REFERENCES users(id),
  position_id     UUID NOT NULL REFERENCES positions(id),
  
  trade_type      TEXT NOT NULL CHECK (trade_type IN ('buy', 'sell')),
  side            TEXT NOT NULL CHECK (side IN ('yes', 'no')),
  
  -- Trade amounts
  shares          NUMERIC(20, 6) NOT NULL,    -- shares bought or sold
  amount_naira    NUMERIC(20, 6) NOT NULL,    -- ₦ spent (buy) or received (sell)
  price_per_share NUMERIC(10, 6) NOT NULL,    -- effective price = amount/shares
  
  -- AMM state snapshot at time of trade (for charting)
  yes_price_after NUMERIC(10, 6) NOT NULL,
  no_price_after  NUMERIC(10, 6) NOT NULL,
  yes_reserve_after NUMERIC(20,6) NOT NULL,
  no_reserve_after  NUMERIC(20,6) NOT NULL,
  
  -- Price impact
  price_impact_pct NUMERIC(8, 4),
  
  -- Slippage
  yes_price_before NUMERIC(10, 6) NOT NULL,
  no_price_before  NUMERIC(10, 6) NOT NULL,
  
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- Index for chart queries
CREATE INDEX idx_trades_market_time ON trades(market_id, created_at);

-- MARKET PRICE HISTORY (OHLCV candles — pre-aggregated for charting)
CREATE TABLE price_candles (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id     UUID NOT NULL REFERENCES markets(id),
  interval      TEXT NOT NULL CHECK (interval IN ('1m','5m','15m','1h','4h','1d')),
  
  open_price    NUMERIC(10, 6) NOT NULL,
  high_price    NUMERIC(10, 6) NOT NULL,
  low_price     NUMERIC(10, 6) NOT NULL,
  close_price   NUMERIC(10, 6) NOT NULL,
  volume        NUMERIC(20, 6) NOT NULL DEFAULT 0,
  trade_count   INTEGER NOT NULL DEFAULT 0,
  
  candle_start  TIMESTAMPTZ NOT NULL,
  candle_end    TIMESTAMPTZ NOT NULL,
  
  UNIQUE(market_id, interval, candle_start)
);

-- MARKET ORDERS (pending limit orders — Phase 2, implement after AMM is live)
-- For now, all trades are market orders (execute immediately at AMM price)
CREATE TABLE orders (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id),
  market_id     UUID NOT NULL REFERENCES markets(id),
  side          TEXT NOT NULL CHECK (side IN ('yes', 'no')),
  order_type    TEXT NOT NULL CHECK (order_type IN ('market', 'limit')),
  direction     TEXT NOT NULL CHECK (direction IN ('buy', 'sell')),
  
  limit_price   NUMERIC(10, 6),       -- only for limit orders
  shares        NUMERIC(20, 6) NOT NULL,
  filled_shares NUMERIC(20, 6) NOT NULL DEFAULT 0,
  status        TEXT NOT NULL DEFAULT 'open'
                CHECK (status IN ('open', 'filled', 'cancelled', 'partial')),
  
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at    TIMESTAMPTZ
);

-- PAYOUTS TABLE (resolution payouts)
CREATE TABLE payouts (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id       UUID NOT NULL REFERENCES markets(id),
  user_id         UUID NOT NULL REFERENCES users(id),
  position_id     UUID NOT NULL REFERENCES positions(id),
  
  winning_shares  NUMERIC(20, 6) NOT NULL,
  payout_gross    NUMERIC(20, 6) NOT NULL,   -- shares × ₦100
  platform_fee    NUMERIC(20, 6) NOT NULL,   -- 3% of gross
  payout_net      NUMERIC(20, 6) NOT NULL,   -- gross - fee
  
  paid_at         TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- WALLETS (simplified — extend your existing wallet system)
CREATE TABLE wallets (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) UNIQUE,
  usdt_balance    NUMERIC(20, 6) NOT NULL DEFAULT 0,
  naira_balance   NUMERIC(20, 6) NOT NULL DEFAULT 0,
  locked_balance  NUMERIC(20, 6) NOT NULL DEFAULT 0,  -- funds in active positions
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## PART 4 — BACKEND API ROUTES (Next.js Serverless)

All routes live in `/pages/api/markets/` or `/app/api/markets/` depending on your router version.

Implement the following endpoints:

### 4.1 Create Market (do not alter an existing) everything should be new so that it doesn't conflict with the existing one

```
POST /api/markets/create
```

**Request body:**
```json
{
  "title": "Will Burna Boy win a Grammy in 2025?",
  "description": "...",
  "category": "entertainment",
  "resolution_source": "https://grammy.com/awards/2025",
  "closes_at": "2025-02-05T23:59:00Z",
  "minimum_pool": 50000,
  "initial_stake_amount": 10000,
  "initial_stake_side": "yes"
}
```

**Server logic:**
```
1. Validate user is authenticated
2. Validate closes_at is in the future
3. Validate minimum_pool > 0
4. Validate initial_stake_amount >= minimum_pool × 0.05 (creator must put in at least 5% of threshold)
5. Deduct initial_stake_amount from user's wallet (lock it)
6. Create market record with:
     yes_reserve = 1000 (virtual units)
     no_reserve  = 1000
     k           = 1,000,000
     status      = 'pending'
7. Execute creator's initial buy order via AMM engine (see 4.2)
8. Return market object
```

### 4.2 Execute Trade (Core Route)

```
POST /api/markets/[marketId]/trade
```

**Request body:**
```json
{
  "side": "yes",
  "direction": "buy",
  "amount_naira": 5000
}
```

**Server logic (atomic PostgreSQL transaction):**

```javascript
// PSEUDOCODE — implement this exactly

async function executeTrade(userId, marketId, side, direction, amountNaira) {

  // === VALIDATIONS ===
  const market = await db.query('SELECT * FROM markets WHERE id = $1 FOR UPDATE', [marketId])
  
  if (market.status !== 'active' && market.status !== 'pending') 
    throw new Error('Market is not open for trading')
  
  if (market.status === 'pending' && direction === 'sell')
    throw new Error('Cannot sell in a pending market')
  
  if (new Date() > market.closes_at)
    throw new Error('Market has closed')

  // === 20% MAX STAKE CHECK (for buys only) ===
  if (direction === 'buy') {
    const userPosition = await db.query(
      'SELECT total_invested FROM positions WHERE user_id=$1 AND market_id=$2 AND side=$3',
      [userId, marketId, side]
    )
    const currentUserStake = userPosition?.total_invested || 0
    const sidePoolTotal = side === 'yes' ? market.yes_pool_total : market.no_pool_total
    const maxAllowed = sidePoolTotal * 0.20
    
    if (currentUserStake + amountNaira > maxAllowed && sidePoolTotal > 0) {
      throw new Error(`Maximum stake per side is 20% of the pool. You can stake max ₦${(maxAllowed - currentUserStake).toFixed(2)} more.`)
    }
  }

  // === WALLET CHECK ===
  if (direction === 'buy') {
    const wallet = await db.query('SELECT naira_balance FROM wallets WHERE user_id=$1 FOR UPDATE', [userId])
    if (wallet.naira_balance < amountNaira)
      throw new Error('Insufficient balance')
  }

  // === AMM CALCULATION ===
  const { yes_reserve, no_reserve, k_constant } = market
  const yes_price_before = no_reserve / (yes_reserve + no_reserve)
  const no_price_before  = yes_reserve / (yes_reserve + no_reserve)
  
  let sharesAmount, new_yes_reserve, new_no_reserve, proceeds

  if (direction === 'buy') {
    if (side === 'yes') {
      new_no_reserve  = no_reserve + amountNaira
      new_yes_reserve = k_constant / new_no_reserve
      sharesAmount    = yes_reserve - new_yes_reserve
    } else { // buy NO
      new_yes_reserve = yes_reserve + amountNaira
      new_no_reserve  = k_constant / new_yes_reserve
      sharesAmount    = no_reserve - new_no_reserve
    }
  } else { // SELL
    // For sells, sharesAmount is input (not amountNaira — adjust request body for sells):
    // Request body for sell: { side, direction: 'sell', shares: 100 }
    if (side === 'yes') {
      new_yes_reserve = yes_reserve + sharesAmount  // sharesAmount passed in for sells
      new_no_reserve  = k_constant / new_yes_reserve
      proceeds        = no_reserve - new_no_reserve
      amountNaira     = proceeds  // ₦ returned to user
    } else {
      new_no_reserve  = no_reserve + sharesAmount
      new_yes_reserve = k_constant / new_no_reserve
      proceeds        = yes_reserve - new_yes_reserve
      amountNaira     = proceeds
    }
  }

  const yes_price_after = new_no_reserve / (new_yes_reserve + new_no_reserve)
  const no_price_after  = new_yes_reserve / (new_yes_reserve + new_no_reserve)
  const price_impact    = Math.abs(yes_price_after - yes_price_before) / yes_price_before * 100

  // === SCALE TO ₦ (multiply by 100) ===
  // Note: internally prices are 0-1. Multiply by 100 when displaying to users.
  // yes_price_display = yes_price_after * 100 → "₦59"

  // === DATABASE WRITES (all in one transaction) ===
  
  // 1. Update AMM reserves on market
  await db.query(`
    UPDATE markets SET
      yes_reserve = $1, no_reserve = $2, k_constant = $3,
      yes_price = $4, no_price = $5,
      yes_pool_total = yes_pool_total + $6,
      no_pool_total  = no_pool_total  + $7,
      total_volume   = total_volume   + $8,
      updated_at     = NOW()
    WHERE id = $9
  `, [
    new_yes_reserve, new_no_reserve, k_constant,
    yes_price_after, no_price_after,
    direction === 'buy' && side === 'yes' ? amountNaira : 0,
    direction === 'buy' && side === 'no'  ? amountNaira : 0,
    Math.abs(amountNaira),
    marketId
  ])

  // 2. Upsert user position
  await db.query(`
    INSERT INTO positions (user_id, market_id, side, shares_held, avg_cost_price, total_invested)
    VALUES ($1, $2, $3, $4, $5, $6)
    ON CONFLICT (user_id, market_id, side) DO UPDATE SET
      shares_held    = positions.shares_held    + EXCLUDED.shares_held,
      total_invested = positions.total_invested + EXCLUDED.total_invested,
      avg_cost_price = (positions.total_invested + EXCLUDED.total_invested) / 
                       (positions.shares_held + EXCLUDED.shares_held),
      updated_at     = NOW()
  `, [userId, marketId, side, 
      direction === 'buy' ? sharesAmount : -sharesAmount,
      direction === 'buy' ? amountNaira / sharesAmount : 0,
      direction === 'buy' ? amountNaira : 0
  ])

  // 3. Insert trade record
  await db.query(`
    INSERT INTO trades (market_id, user_id, position_id, trade_type, side, shares, 
      amount_naira, price_per_share, yes_price_after, no_price_after,
      yes_reserve_after, no_reserve_after, price_impact_pct, yes_price_before, no_price_before)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
  `, [marketId, userId, positionId, direction, side, sharesAmount, amountNaira,
      amountNaira/sharesAmount, yes_price_after, no_price_after,
      new_yes_reserve, new_no_reserve, price_impact, yes_price_before, no_price_before])

  // 4. Update wallet
  if (direction === 'buy') {
    await db.query('UPDATE wallets SET naira_balance = naira_balance - $1 WHERE user_id = $2', [amountNaira, userId])
  } else {
    await db.query('UPDATE wallets SET naira_balance = naira_balance + $1 WHERE user_id = $2', [amountNaira, userId])
  }

  // 5. Check if market should go live
  await checkAndActivateMarket(marketId)

  // 6. Update OHLCV candles (async, non-blocking)
  updateCandles(marketId, yes_price_after, amountNaira)

  return { success: true, shares: sharesAmount, price: yes_price_after * 100, priceImpact: price_impact }
}
```

### 4.3 Get Market + Orderbook State

```
GET /api/markets/[marketId]
```

Returns:
```json
{
  "id": "...",
  "title": "Will Burna Boy win a Grammy?",
  "status": "active",
  "yes_price": 65.4,
  "no_price": 34.6,
  "yes_pool_total": 250000,
  "no_pool_total": 180000,
  "total_volume": 430000,
  "closes_at": "...",
  "resolution_source": "...",
  "user_position": {
    "yes_shares": 150,
    "no_shares": 0,
    "avg_cost_yes": 52.0,
    "unrealized_pnl": 2010,
    "unrealized_pnl_pct": 25.8
  }
}
```

**Unrealized PnL Calculation:**
```
unrealized_pnl = (current_yes_price - avg_cost_yes) × shares_held
unrealized_pnl_pct = unrealized_pnl / (avg_cost_yes × shares_held) × 100
```

### 4.4 Get Price History (for Charts)

```
GET /api/markets/[marketId]/candles?interval=1h&from=...&to=...
```

Returns OHLCV array for the charting library:
```json
[
  {
    "time": 1700000000,
    "open": 50.0,
    "high": 68.0,
    "low": 48.0,
    "close": 65.4,
    "volume": 45000
  }
]
```

### 4.5 Admin: Resolve Market

```
POST /api/admin/markets/[marketId]/resolve
```

**Request body:**
```json
{
  "winning_outcome": "yes",
  "resolution_notes": "Verified via grammy.com official results page",
  "resolution_source_snapshot": "https://grammy.com/awards/2025#results"
}
```

**Server logic:**
```
1. Validate admin auth
2. Set market status = 'resolved', winning_outcome = 'yes'
3. Fetch all positions where side = 'yes' AND shares_held > 0
4. For each position:
     payout_gross = shares_held × 100  (₦100 per winning share)
     platform_fee = payout_gross × 0.03
     payout_net   = payout_gross - platform_fee
     Credit user wallet with payout_net
     Insert payout record
5. Losing positions (NO holders) receive ₦0
6. Update market resolved_at, resolved_by
```

---

## PART 5 — CANDLE GENERATION (Price History for Charts)

Every time a trade executes, update the OHLCV candles. Implement this as a utility function:

```javascript
async function updateCandles(marketId, newPrice, volume) {
  const intervals = ['1m', '5m', '15m', '1h', '4h', '1d']
  const now = new Date()
  
  for (const interval of intervals) {
    const candleStart = getCandleStart(now, interval)
    const candleEnd   = getCandleEnd(candleStart, interval)
    
    // Upsert: create candle if not exists, update if exists
    await db.query(`
      INSERT INTO price_candles 
        (market_id, interval, open_price, high_price, low_price, close_price, volume, trade_count, candle_start, candle_end)
      VALUES 
        ($1, $2, $3, $3, $3, $3, $4, 1, $5, $6)
      ON CONFLICT (market_id, interval, candle_start) DO UPDATE SET
        high_price  = GREATEST(price_candles.high_price, $3),
        low_price   = LEAST(price_candles.low_price, $3),
        close_price = $3,
        volume      = price_candles.volume + $4,
        trade_count = price_candles.trade_count + 1
    `, [marketId, interval, newPrice * 100, volume, candleStart, candleEnd])
  }
}

function getCandleStart(date, interval) {
  const d = new Date(date)
  switch(interval) {
    case '1m':  d.setSeconds(0, 0); break
    case '5m':  d.setMinutes(Math.floor(d.getMinutes()/5)*5, 0, 0); break
    case '15m': d.setMinutes(Math.floor(d.getMinutes()/15)*15, 0, 0); break
    case '1h':  d.setMinutes(0, 0, 0); break
    case '4h':  d.setHours(Math.floor(d.getHours()/4)*4, 0, 0, 0); break
    case '1d':  d.setHours(0, 0, 0, 0); break
  }
  return d
}
```

---

## PART 6 — FRONTEND UI (React/Next.js)

Build the market view page to feel like a professional trading terminal. Use **Lightweight Charts** by TradingView (free, open source) for the price chart.

### 6.1 Install Dependencies

```bash
npm install lightweight-charts
npm install @tanstack/react-query  # for data fetching
npm install recharts               # for secondary charts (volume bars, liquidity depth)
```

### 6.2 Page Layout

```
┌─────────────────────────────────────────────────────────────┐
│  HEADER: Market title + category tag + closes in X days     │
│  Resolution source: [verified link]                         │
├──────────────────────────────┬──────────────────────────────┤
│                              │  TRADE PANEL                 │
│   PRICE CHART (TradingView   │  ┌──────────┬─────────────┐  │
│   Lightweight Charts)        │  │  YES     │  NO         │  │
│                              │  └──────────┴─────────────┘  │
│   YES price (green line)     │  Buy / Sell toggle           │
│   Candlesticks               │  Amount input (₦)            │
│   Volume bars at bottom      │  ─────────────────────────  │
│                              │  Shares you get: 142.5       │
│                              │  Avg price: ₦65.2            │
│                              │  Price impact: 1.4% ⚠        │
│                              │  ─────────────────────────  │
│                              │  [CONFIRM BUY YES]           │
├──────────────────────────────┴──────────────────────────────┤
│  MARKET STATS BAR                                           │
│  YES ₦65  |  NO ₦35  |  Vol ₦430,000  |  Liquidity ₦XX     │
├──────────────────────────────┬──────────────────────────────┤
│  YOUR POSITION               │  MARKET ACTIVITY (trade feed)│
│  150 YES shares              │  User A bought YES ₦5,000    │
│  Avg cost: ₦52               │  User B sold NO ₦2,000       │
│  Current value: ₦9,810       │  User C bought YES ₦12,000   │
│  P&L: +₦2,010 (+25.8%) 🟢   │  ...                         │
└──────────────────────────────┴──────────────────────────────┘
```

### 6.3 TradingView Lightweight Chart Implementation

```jsx
// components/MarketChart.jsx
'use client'

import { useEffect, useRef } from 'react'
import { createChart } from 'lightweight-charts'

export default function MarketChart({ marketId, interval = '1h' }) {
  const chartContainerRef = useRef(null)
  const chartRef = useRef(null)
  const seriesRef = useRef(null)

  useEffect(() => {
    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { color: '#0f1117' },
        textColor: '#d1d5db',
      },
      grid: {
        vertLines: { color: '#1f2937' },
        horzLines: { color: '#1f2937' },
      },
      width:  chartContainerRef.current.clientWidth,
      height: 400,
      timeScale: {
        timeVisible: true,
        secondsVisible: false,
      },
      rightPriceScale: {
        borderColor: '#1f2937',
        // Price axis represents ₦0 - ₦100
      },
      crosshair: {
        mode: 1, // MagnetCrosshair
      },
    })

    // Candlestick series for YES price
    const candleSeries = chart.addCandlestickSeries({
      upColor:   '#22c55e',  // green for up candles
      downColor: '#ef4444',  // red for down candles
      borderVisible: false,
      wickUpColor:   '#22c55e',
      wickDownColor: '#ef4444',
    })

    // Volume histogram at bottom
    const volumeSeries = chart.addHistogramSeries({
      color: '#374151',
      priceFormat: { type: 'volume' },
      priceScaleId: 'volume',
      scaleMargins: { top: 0.8, bottom: 0 },
    })

    chartRef.current  = chart
    seriesRef.current = { candleSeries, volumeSeries }

    // Fetch initial candle data
    fetchCandles(marketId, interval).then(data => {
      candleSeries.setData(data.candles)
      volumeSeries.setData(data.volumes)
      chart.timeScale().fitContent()
    })

    // Real-time updates via polling (or WebSocket if available)
    const pollInterval = setInterval(async () => {
      const latest = await fetchLatestCandle(marketId, interval)
      if (latest) {
        candleSeries.update(latest.candle)
        volumeSeries.update(latest.volume)
      }
    }, 5000)

    return () => {
      clearInterval(pollInterval)
      chart.remove()
    }
  }, [marketId, interval])

  return (
    <div className="relative">
      <div ref={chartContainerRef} className="w-full rounded-lg overflow-hidden" />
    </div>
  )
}
```

### 6.4 Trade Panel Component

```jsx
// components/TradePanel.jsx
'use client'

import { useState, useEffect } from 'react'

export default function TradePanel({ market }) {
  const [side, setSide]           = useState('yes')
  const [direction, setDirection] = useState('buy')
  const [amount, setAmount]       = useState('')
  const [preview, setPreview]     = useState(null)

  // Calculate preview using AMM formula on client-side (for instant feedback)
  useEffect(() => {
    if (!amount || isNaN(amount)) return setPreview(null)
    
    const { yes_reserve, no_reserve, k_constant } = market
    const amt = parseFloat(amount)
    
    let sharesOut, newYesPrice, priceImpact
    const yesPriceBefore = no_reserve / (yes_reserve + no_reserve)
    
    if (direction === 'buy') {
      if (side === 'yes') {
        const newNoRes  = no_reserve + amt
        const newYesRes = k_constant / newNoRes
        sharesOut       = yes_reserve - newYesRes
        newYesPrice     = newNoRes / (newYesRes + newNoRes)
      } else {
        const newYesRes = yes_reserve + amt
        const newNoRes  = k_constant / newYesRes
        sharesOut       = no_reserve - newNoRes
        newYesPrice     = newNoRes / (newYesRes + newNoRes)
      }
      priceImpact = Math.abs(newYesPrice - yesPriceBefore) / yesPriceBefore * 100
      
      setPreview({
        shares:      sharesOut.toFixed(2),
        avgPrice:    (amt / sharesOut * 100).toFixed(2),  // multiply by 100 for ₦ display
        newPrice:    (newYesPrice * 100).toFixed(2),
        priceImpact: priceImpact.toFixed(2),
        potentialPayout: (sharesOut * 100).toFixed(2),
        potentialProfit: ((sharesOut * 100) - amt).toFixed(2),
        roi:         (((sharesOut * 100) - amt) / amt * 100).toFixed(1)
      })
    }
  }, [amount, side, direction, market])

  async function handleTrade() {
    const res = await fetch(`/api/markets/${market.id}/trade`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ side, direction, amount_naira: parseFloat(amount) })
    })
    const data = await res.json()
    if (data.success) {
      // show success toast, refresh position
    }
  }

  return (
    <div className="bg-gray-900 rounded-xl p-4 space-y-4">
      {/* BUY / SELL TOGGLE */}
      <div className="flex gap-2">
        {['buy', 'sell'].map(d => (
          <button key={d}
            onClick={() => setDirection(d)}
            className={`flex-1 py-2 rounded-lg font-semibold capitalize
              ${direction === d 
                ? d === 'buy' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
                : 'bg-gray-800 text-gray-400'}`}>
            {d}
          </button>
        ))}
      </div>

      {/* YES / NO TOGGLE */}
      <div className="flex gap-2">
        {['yes', 'no'].map(s => (
          <button key={s}
            onClick={() => setSide(s)}
            className={`flex-1 py-2 rounded-lg font-semibold uppercase
              ${side === s
                ? s === 'yes' ? 'bg-blue-600 text-white' : 'bg-orange-500 text-white'
                : 'bg-gray-800 text-gray-400'}`}>
            {s} {s === 'yes' ? `₦${(market.yes_price * 100).toFixed(1)}` : `₦${(market.no_price * 100).toFixed(1)}`}
          </button>
        ))}
      </div>

      {/* AMOUNT INPUT */}
      <div>
        <label className="text-sm text-gray-400">Amount (₦)</label>
        <input
          type="number"
          value={amount}
          onChange={e => setAmount(e.target.value)}
          placeholder="e.g. 5000"
          className="w-full mt-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500"
        />
      </div>

      {/* TRADE PREVIEW */}
      {preview && (
        <div className="bg-gray-800 rounded-lg p-3 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-400">Shares</span>
            <span className="text-white font-mono">{preview.shares}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Avg Price</span>
            <span className="text-white font-mono">₦{preview.avgPrice}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">New Market Price</span>
            <span className="text-white font-mono">₦{preview.newPrice}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Price Impact</span>
            <span className={`font-mono ${parseFloat(preview.priceImpact) > 5 ? 'text-red-400' : 'text-yellow-400'}`}>
              {preview.priceImpact}% {parseFloat(preview.priceImpact) > 5 ? '⚠️ HIGH' : ''}
            </span>
          </div>
          <hr className="border-gray-700" />
          <div className="flex justify-between">
            <span className="text-gray-400">If correct, payout</span>
            <span className="text-green-400 font-mono font-bold">₦{preview.potentialPayout}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Potential profit</span>
            <span className="text-green-400 font-mono">₦{preview.potentialProfit} (+{preview.roi}%)</span>
          </div>
        </div>
      )}

      {/* CONFIRM BUTTON */}
      <button
        onClick={handleTrade}
        disabled={!preview}
        className={`w-full py-3 rounded-xl font-bold text-white transition
          ${direction === 'buy' ? 'bg-green-500 hover:bg-green-400' : 'bg-red-500 hover:bg-red-400'}
          disabled:opacity-50 disabled:cursor-not-allowed`}>
        {direction === 'buy' ? `Buy ${side.toUpperCase()} Shares` : `Sell ${side.toUpperCase()} Shares`}
      </button>
    </div>
  )
}
```

### 6.5 Market Discovery Page (Browse Markets)

Build a `/markets` page showing:
- Active markets as cards
- Each card shows: YES price (large), price change in last 24h (green/red), volume, closing date
- Sort by: Volume (default), Newest, Closing Soon, Biggest Move
- Filter by: Category, Status (Active / Pending / Resolved)

Each card should show a **mini sparkline** (tiny price chart) using the 1d candles for that market.

---

## PART 7 — COMPLETE CALCULATION WALKTHROUGH

This section gives your model a full end-to-end example to verify implementation correctness.

### Market: "Will the Naira hit ₦1,800/$ before April?"

**Creation:**
- Creator stakes ₦10,000 on YES
- minimum_pool = ₦50,000
- Initial reserves: yes_reserve = 1000, no_reserve = 1000, k = 1,000,000
- Starting price: YES = ₦50, NO = ₦50

**After Creator's ₦10,000 YES buy:**
```
new_no_reserve  = 1000 + 100 = 1100  (₦ is on 0-1 scale internally, 10000/100 = 100 units)
new_yes_reserve = 1,000,000 / 1100 = 909.09
shares_creator  = 1000 - 909.09 = 90.91 YES shares
new YES_price   = 1100 / (909.09 + 1100) = 0.547 → ₦54.7
```

**User A buys ₦25,000 YES:**
```
State: yes_reserve=909.09, no_reserve=1100, k=1,000,000
amt_units = 250 (25000/100)

new_no_reserve  = 1100 + 250 = 1350
new_yes_reserve = 1,000,000 / 1350 = 740.74
shares_A        = 909.09 - 740.74 = 168.35 YES shares
avg_price_A     = 250 / 168.35 = 1.486 units = ₦148.6... 

Wait — NOTE: This scaling needs clarification for your implementation.
```

**IMPORTANT IMPLEMENTATION NOTE ON SCALING:**

The internal AMM works in abstract units. You must decide your unit system upfront:

**Recommended: Work entirely in Naira directly.**

Set initial reserves to large numbers to reduce price impact on small trades:
```
yes_reserve = 100,000  (₦100,000 worth of virtual YES liquidity)
no_reserve  = 100,000
k           = 10,000,000,000

YES_price = 100000 / (100000 + 100000) = 0.5 → ₦50 ✓
```

Now repeat with ₦10,000 buy:
```
new_no_reserve  = 100,000 + 10,000 = 110,000
new_yes_reserve = 10,000,000,000 / 110,000 = 90,909.09
shares_received = 100,000 - 90,909.09 = 9,090.91 YES shares
avg_price       = 10,000 / 9,090.91 = ₦1.10 per share

YES_price_after = 110,000 / (90,909.09 + 110,000) = 0.5476 → ₦54.76
price_impact    = (54.76 - 50) / 50 × 100 = 9.52% ← high, warn user
```

User A buys ₦25,000 YES (continuing):
```
yes_reserve = 90,909.09, no_reserve = 110,000, k = 10,000,000,000

new_no_reserve  = 110,000 + 25,000 = 135,000
new_yes_reserve = 10,000,000,000 / 135,000 = 74,074.07
shares_A        = 90,909.09 - 74,074.07 = 16,835.02 YES shares
avg_price_A     = 25,000 / 16,835.02 = ₦1.486 per share

YES_price_after = 135,000 / (74,074.07 + 135,000) = 0.6457 → ₦64.57
```

User B buys ₦15,000 NO:
```
yes_reserve = 74,074.07, no_reserve = 135,000, k = 10,000,000,000

new_yes_reserve = 74,074.07 + 15,000 = 89,074.07
new_no_reserve  = 10,000,000,000 / 89,074.07 = 112,263.6
shares_B        = 135,000 - 112,263.6 = 22,736.4 NO shares
avg_price_B     = 15,000 / 22,736.4 = ₦0.66 per share

YES_price_after = 112,263.6 / (89,074.07 + 112,263.6) = 0.5578 → ₦55.78
NO_price_after  = 1 - 0.5578 = 0.4422 → ₦44.22

Verify identity: ₦55.78 + ₦44.22 = ₦100 ✓
```

User A sells 8,000 YES shares (early exit):
```
yes_reserve = 89,074.07, no_reserve = 112,263.6, k = 10,000,000,000

new_yes_reserve = 89,074.07 + 8,000 = 97,074.07
new_no_reserve  = 10,000,000,000 / 97,074.07 = 103,012.37
proceeds        = 112,263.6 - 103,012.37 = ₦9,251.23

User A originally paid: 25,000 / 16,835 × 8,000 = ₦11,882.46 for those 8,000 shares
User A receives: ₦9,251.23
Loss on this partial exit: ₦2,631.23 (market moved against them)

YES_price_after = 103,012.37 / (97,074.07 + 103,012.37) = 0.5149 → ₦51.49
```

**RESOLUTION — YES wins:**
```
Creator holds: 9,090.91 YES shares
  payout_gross = 9,090.91 × ₦1 = ₦9,090.91
  platform_fee = 9,090.91 × 0.03 = ₦272.73
  payout_net   = ₦8,818.18
  cost_basis   = ₦10,000
  NET LOSS     = -₦1,181.82

User A holds: 16,835.02 - 8,000 = 8,835.02 YES shares
  payout_gross = 8,835.02 × ₦1 = ₦8,835.02
  platform_fee = 8,835.02 × 0.03 = ₦265.05
  payout_net   = ₦8,569.97
  cost_basis   = ₦25,000 - ₦9,251.23 (recouped) = ₦15,748.77 net spent
  NET LOSS     = -₦7,178.80 (market moved against them overall)

User B holds: 22,736.4 NO shares → resolves at ₦0
  TOTAL LOSS = ₦15,000 (their full stake)
```

---

## PART 8 — EDGE CASES & RULES TO IMPLEMENT

1. **Market never reaches minimum_pool before closes_at:**
   → Status transitions to `cancelled`. All deposited funds returned to users in full.

2. **Only one side has participants at close:**
   → Cannot resolve. Admin can either extend the market or cancel with full refunds.

3. **User tries to sell more shares than they hold:**
   → Hard reject server-side. `shares_to_sell <= position.shares_held`

4. **AMM produces negative reserves (impossible mathematically but validate):**
   → Add guard: `if new_yes_reserve <= 0 || new_no_reserve <= 0: throw error`

5. **Price goes to 0 or 1 (100% certainty):**
   → Cap prices at 0.01 and 0.99 (₦1 and ₦99) to always maintain minimal liquidity.

6. **Market creator sells all their stake:**
   → Allowed — they are a regular trader. No special lock.

7. **Race conditions on concurrent trades:**
   → Use PostgreSQL `SELECT FOR UPDATE` on the market row inside every trade transaction.

8. **USDT ↔ Naira conversion:**
   → Store a `usd_to_naira_rate` in a `settings` table. Update it daily or on deposit.
   → All internal calculations in Naira. Display USDT equivalent on wallet pages.

9. **20% cap recalculation on every trade:**
   → The pool grows with each trade, so the 20% cap is dynamic. A user who hit 20% earlier may trade again if the pool grew. Recalculate on every trade attempt.

---

## PART 9 — IMPLEMENTATION ORDER

Follow this sequence strictly:

**Phase 1 — Core Engine (Backend Only):**
1. PostgreSQL schema migration
2. AMM calculation utility functions (pure functions, unit-testable)
3. Trade execution API route with full validation
4. Market creation API route
5. Admin resolution API route
6. Candle generation utility

**Phase 2 — Data Layer:**
7. Market listing API (with filters/sort)
8. User portfolio API (all positions, P&L)
9. Trade history API (for activity feed)
10. Candle history API (for charts)

**Phase 3 — Frontend:**
11. Market discovery page (`/markets`) the market page should be able to display both the pari-mutel and AMM based markets
12. Individual market page with chart + trade panel
13. Portfolio page (user's open positions)
14. Market creation flow (multi-step form)
15. Admin resolution panel

**Phase 4 — Polish:**
16. Real-time price updates (polling every 5s, or WebSocket)
17. Push notifications on large price moves
18. Market share / referral links
19. Leaderboard (top traders by P&L)

---

## IMPORTANT NOTES FOR YOUR MODEL

- All monetary calculations must use **NUMERIC(20,6)** in PostgreSQL — never floats
- In JavaScript, use a library like **decimal.js** for all AMM math to avoid floating point errors
- Every trade must execute inside a **single PostgreSQL transaction** — partial writes are catastrophic
- Never expose internal reserve values to the frontend (they reveal the AMM depth)
- YES price displayed to user is always `yes_price × 100` (to convert 0-1 scale to ₦ scale)
- The phrase "buy YES" = buying belief the event happens. Make this crystal clear in UI copy.
- Show "Potential payout if correct: ₦X,XXX" prominently — this is what makes it exciting
- The resolution_source field is mandatory and should be displayed publicly so users trust the outcome
