import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(
    req: Request,
    { params }: { params: Promise<{ marketId: string }> }
) {
    try {
        const { marketId } = await params
        const { searchParams } = new URL(req.url)
        const interval = searchParams.get('interval') || '1h'

        const supabase = await createServerSupabaseClient()

        // Fetch candles
        const { data: candles, error: candlesError } = await supabase
            .from('amm_price_candles')
            .select('*')
            .eq('market_id', marketId)
            .eq('interval', interval)
            .order('candle_start', { ascending: true })

        if (candlesError) throw candlesError;

        // Fetch all trades for calculation of cumulative traders and positions
        const { data: allTrades } = await supabase
            .from('amm_trades')
            .select('created_at, user_id, side, trade_type, shares')
            .eq('market_id', marketId)
            .order('created_at', { ascending: true })

        let yesCumulativeShares = 0;
        let noCumulativeShares = 0;
        const yesTraders = new Set<string>();
        const noTraders = new Set<string>();

        // We'll mark processed trades with an internal flag
        const trades = (allTrades || []).map(t => ({ ...t, _processed: false }));

        const formattedCandles = (candles || []).map(c => {
            const candleEndTime = new Date(c.candle_end).getTime()

            // Process trades up to this candle's end
            trades.forEach(t => {
                const tradeTime = new Date(t.created_at).getTime();
                if (tradeTime <= candleEndTime && !t._processed) {
                    if (t.side === 'yes') {
                        if (t.trade_type === 'buy') yesCumulativeShares += Number(t.shares);
                        if (t.trade_type === 'sell') yesCumulativeShares -= Number(t.shares);
                        yesTraders.add(t.user_id);
                    } else {
                        if (t.trade_type === 'buy') noCumulativeShares += Number(t.shares);
                        if (t.trade_type === 'sell') noCumulativeShares -= Number(t.shares);
                        noTraders.add(t.user_id);
                    }
                    t._processed = true;
                }
            });

            return {
                time: Math.floor(new Date(c.candle_start).getTime() / 1000),
                open: Number(c.open_price) * 100,
                high: Number(c.high_price) * 100,
                low: Number(c.low_price) * 100,
                close: Number(c.close_price) * 100,
                volume: Number(c.volume),
                yesTraders: yesTraders.size,
                noTraders: noTraders.size,
                yesShares: yesCumulativeShares,
                noShares: noCumulativeShares
            }
        })

        // Fetch User Trades as markers if authenticated
        const { data: { user } } = await supabase.auth.getUser()
        let markers = []
        if (user) {
            const { data: userTrades } = await supabase
                .from('amm_trades')
                .select('created_at, side, trade_type, price_per_share')
                .eq('market_id', marketId)
                .eq('user_id', user.id)

            markers = (userTrades || []).map(t => ({
                time: Math.floor(new Date(t.created_at).getTime() / 1000),
                position: t.trade_type === 'buy' ? 'belowBar' : 'aboveBar',
                color: t.side === 'yes' ? '#8b5cf6' : '#ef4444',
                shape: t.trade_type === 'buy' ? 'arrowUp' : 'arrowDown',
                text: `${t.trade_type === 'buy' ? 'B' : 'S'} ${t.side.toUpperCase()}`
            }))
        }

        return NextResponse.json({
            candles: formattedCandles,
            markers
        })
    } catch (error: any) {
        console.error('Fetch candles error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
