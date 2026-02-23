-- AMM FEATURE MIGRATION
-- This creates the necessary tables for the tradeable prediction market feature.

-- MARKETS TABLE (Tradeable AMM Markets)
CREATE TABLE tradeable_markets (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id        UUID NOT NULL, -- Simplified for local ref if users table is handled by Supabase auth
  title             TEXT NOT NULL,
  description       TEXT,
  category          TEXT,                          -- e.g. 'sports', 'entertainment', 'politics'
  resolution_source TEXT NOT NULL,                 -- verifiable source of truth URL or description
  
  -- AMM State
  yes_reserve       NUMERIC(20, 6) NOT NULL DEFAULT 100000,
  no_reserve        NUMERIC(20, 6) NOT NULL DEFAULT 100000,
  k_constant        NUMERIC(30, 6) NOT NULL DEFAULT 10000000000,
  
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
  resolved_by       UUID,
  resolved_at       TIMESTAMPTZ,
  
  -- Metadata
  closes_at         TIMESTAMPTZ NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- POSITIONS TABLE (user share holdings)
CREATE TABLE amm_positions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL,
  market_id       UUID NOT NULL REFERENCES tradeable_markets(id),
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
CREATE TABLE amm_trades (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id       UUID NOT NULL REFERENCES tradeable_markets(id),
  user_id         UUID NOT NULL,
  position_id     UUID NOT NULL REFERENCES amm_positions(id),
  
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
CREATE INDEX idx_amm_trades_market_time ON amm_trades(market_id, created_at);

-- MARKET PRICE HISTORY (OHLCV candles — pre-aggregated for charting)
CREATE TABLE amm_price_candles (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id     UUID NOT NULL REFERENCES tradeable_markets(id),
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

-- PAYOUTS TABLE (resolution payouts)
CREATE TABLE amm_payouts (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id       UUID NOT NULL REFERENCES tradeable_markets(id),
  user_id         UUID NOT NULL,
  position_id     UUID NOT NULL REFERENCES amm_positions(id),
  
  winning_shares  NUMERIC(20, 6) NOT NULL,
  payout_gross    NUMERIC(20, 6) NOT NULL,   -- shares × ₦100
  platform_fee    NUMERIC(20, 6) NOT NULL,   -- 3% of gross
  payout_net      NUMERIC(20, 6) NOT NULL,   -- gross - fee
  
  paid_at         TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- AMM WALLETS (supplementary balance system for tradeable markets)
CREATE TABLE amm_wallets (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL UNIQUE,
  usdt_balance    NUMERIC(20, 6) NOT NULL DEFAULT 0,
  naira_balance   NUMERIC(20, 6) NOT NULL DEFAULT 0,
  locked_balance  NUMERIC(20, 6) NOT NULL DEFAULT 0,  -- funds in active positions
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
