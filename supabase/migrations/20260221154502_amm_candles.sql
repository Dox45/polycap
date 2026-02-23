-- AMM CANDLE AGGREGATION TRIGGER
-- This automatically updates OHLCV candles whenever a trade is recorded.

CREATE OR REPLACE FUNCTION update_amm_candles() RETURNS TRIGGER AS $$
DECLARE
  v_intervals TEXT[] := ARRAY['1m', '5m', '15m', '1h', '4h', '1d'];
  v_interval TEXT;
  v_candle_start TIMESTAMPTZ;
  v_candle_end TIMESTAMPTZ;
  v_price NUMERIC;
BEGIN
  v_price := NEW.yes_price_after * 100; -- Use Naira price for charting

  FOREACH v_interval IN ARRAY v_intervals LOOP
    -- Calculate candle start based on interval
    CASE v_interval
      WHEN '1m' THEN v_candle_start := date_trunc('minute', NEW.created_at);
      WHEN '5m' THEN v_candle_start := date_trunc('hour', NEW.created_at) + (floor(extract(minute from NEW.created_at) / 5) * 5 || ' minutes')::interval;
      WHEN '15m' THEN v_candle_start := date_trunc('hour', NEW.created_at) + (floor(extract(minute from NEW.created_at) / 15) * 15 || ' minutes')::interval;
      WHEN '1h' THEN v_candle_start := date_trunc('hour', NEW.created_at);
      WHEN '4h' THEN v_candle_start := date_trunc('day', NEW.created_at) + (floor(extract(hour from NEW.created_at) / 4) * 4 || ' hours')::interval;
      WHEN '1d' THEN v_candle_start := date_trunc('day', NEW.created_at);
    END CASE;

    -- Calculate candle end
    v_candle_end := v_candle_start + (CASE v_interval
      WHEN '1m' THEN '1 minute'::interval
      WHEN '5m' THEN '5 minutes'::interval
      WHEN '15m' THEN '15 minutes'::interval
      WHEN '1h' THEN '1 hour'::interval
      WHEN '4h' THEN '4 hours'::interval
      WHEN '1d' THEN '1 day'::interval
    END);

    -- Upsert candle
    INSERT INTO amm_price_candles (
      market_id, interval, open_price, high_price, low_price, close_price, volume, trade_count, candle_start, candle_end
    ) VALUES (
      NEW.market_id, v_interval, v_price, v_price, v_price, v_price, NEW.amount_naira, 1, v_candle_start, v_candle_end
    ) ON CONFLICT (market_id, interval, candle_start) DO UPDATE SET
      high_price = GREATEST(amm_price_candles.high_price, v_price),
      low_price = LEAST(amm_price_candles.low_price, v_price),
      close_price = v_price,
      volume = amm_price_candles.volume + NEW.amount_naira,
      trade_count = amm_price_candles.trade_count + 1;
  END LOOP;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_update_amm_candles
AFTER INSERT ON amm_trades
FOR EACH ROW
EXECUTE FUNCTION update_amm_candles();
