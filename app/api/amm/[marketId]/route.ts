import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(
    req: Request,
    { params }: { params: Promise<{ marketId: string }> }
) {
    try {
        const { marketId } = await params
        const supabase = await createServerSupabaseClient()
        const { data: { user } } = await supabase.auth.getUser()

        // 1. Fetch Market
        const { data: market, error: marketError } = await supabase
            .from('tradeable_markets')
            .select('*')
            .eq('id', marketId)
            .single()

        if (marketError) {
            return NextResponse.json({ error: 'Market not found' }, { status: 404 })
        }

        // 2. Fetch User Data (Position, Balance, PnL) if authenticated
        let user_position = null
        let user_balance = 0
        if (user) {
            // Fetch Profile for balance
            const { data: profile } = await supabase
                .from('profiles')
                .select('balance')
                .eq('id', user.id)
                .single()

            if (profile) {
                user_balance = Number(profile.balance || 0)
            }

            const { data: positions } = await supabase
                .from('amm_positions')
                .select('*')
                .eq('market_id', marketId)
                .eq('user_id', user.id)

            if (positions && positions.length > 0) {
                const yesPos = positions.find(p => p.side === 'yes')
                const noPos = positions.find(p => p.side === 'no')

                const yesShares = yesPos?.shares_held || 0
                const noShares = noPos?.shares_held || 0
                const avgCostYes = Number(yesPos?.avg_cost_price || 0)
                const avgCostNo = Number(noPos?.avg_cost_price || 0)

                // Prices are internally 0-1, but we display 0-100 NGN
                const currentYesPriceNaira = Number(market.yes_price) * 100
                const currentNoPriceNaira = Number(market.no_price) * 100

                const unrealizedPnLYes = (currentYesPriceNaira - avgCostYes) * yesShares
                const unrealizedPnLNo = (currentNoPriceNaira - avgCostNo) * noShares

                user_position = {
                    yes_shares: yesShares,
                    no_shares: noShares,
                    avg_cost_yes: avgCostYes,
                    avg_cost_no: avgCostNo,
                    unrealized_pnl: unrealizedPnLYes + unrealizedPnLNo,
                    unrealized_pnl_pct: (avgCostYes > 0 || avgCostNo > 0)
                        ? ((unrealizedPnLYes + unrealizedPnLNo) / (avgCostYes * yesShares + avgCostNo * noShares)) * 100
                        : 0
                }
            }
        }

        return NextResponse.json({
            ...market,
            yes_price: Number(market.yes_price) * 100,
            no_price: Number(market.no_price) * 100,
            user_position,
            user_balance
        })
    } catch (error: any) {
        console.error('Fetch market error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
