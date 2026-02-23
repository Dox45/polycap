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

        // Fetch all trades for calculation of cumulative traders if needed
        const { data: allTrades } = await supabase
            .from('amm_trades')
            .select('created_at, user_id')
            .eq('market_id', marketId)
            .order('created_at', { ascending: true })

        const formattedCandles = (candles || []).map(c => {
            const candleTime = new Date(c.candle_start).getTime()
            
            // Filter unique users who traded BEFORE OR DURING this candle
            const cumulativeTraders = new Set(
                (allTrades || [])
                    .filter(t => new Date(t.created_at).getTime() <= candleTime + (3600000)) // Approximate end of candle based on interval or just use candle_start + interval
                    // Actually, more precisely we should use candle_end if available, but let's just filter by time <= candle_start + interval
                    .map(t => t.user_id)
            ).size

            return {
                time: Math.floor(candleTime / 1000),
                open: Number(c.open_price),
                high: Number(c.high_price),
                low: Number(c.low_price),
                close: Number(c.close_price),
                volume: Number(c.volume),
                traders: cumulativeTraders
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
