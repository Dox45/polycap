import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

const NGN_USD_RATE = 1500

export async function POST(req: NextRequest) {
    try {
        const supabase = await createServerSupabaseClient()
        const { market_id, resolution } = await req.json()

        if (!['yes', 'no', 'invalid'].includes(resolution)) {
            return NextResponse.json({ error: 'Invalid resolution type' }, { status: 400 })
        }

        // Fetch the market
        const { data: market } = await supabase
            .from('markets')
            .select('*')
            .eq('id', market_id)
            .single()

        if (!market) {
            return NextResponse.json({ error: 'Market not found' }, { status: 404 })
        }

        if (market.status === 'resolved') {
            return NextResponse.json({ error: 'Market already resolved' }, { status: 400 })
        }

        // Fetch all successful stake transactions for this market
        const { data: stakeTransactions } = await supabase
            .from('transactions')
            .select('*')
            .eq('market_id', market_id)
            .eq('type', 'stake')
            .eq('status', 'completed')

        if (!stakeTransactions || stakeTransactions.length === 0) {
            // Even if no transactions, we should resolve the market if it's expired
            await supabase
                .from('markets')
                .update({
                    status: 'resolved',
                    resolution,
                    resolved_at: new Date().toISOString(),
                })
                .eq('id', market_id)

            return NextResponse.json({ message: 'Market resolved (no participants)' })
        }

        // Calculate pool totals
        const { data: positions } = await supabase
            .from('positions')
            .select('*')
            .eq('market_id', market_id)
            .eq('is_active', true)

        if (!positions || positions.length === 0) {
            await supabase.from('markets').update({ status: 'resolved', resolution, resolved_at: new Date().toISOString() }).eq('id', market_id)
            return NextResponse.json({ message: 'Market resolved (no positions)' })
        }

        const platformFeePercent = market.platform_fee || 10
        const f = platformFeePercent / 100

        // YES pool and NO pool
        let totalYes = 0
        let totalNo = 0
        positions.forEach(p => {
            if (p.outcome === 'yes') totalYes += p.stake_amount
            if (p.outcome === 'no') totalNo += p.stake_amount
        })

        // Edge case: One-sided market or Invalid
        if (resolution === 'invalid' || totalYes === 0 || totalNo === 0) {
            // Refund all participants
            for (const pos of positions) {
                const { data: profile } = await supabase.from('profiles').select('balance').eq('id', pos.user_id).single()
                const refundNgn = pos.stake_amount
                const refundUsd = refundNgn / NGN_USD_RATE

                await supabase.from('profiles').update({ balance: (profile?.balance || 0) + refundUsd }).eq('id', pos.user_id)

                await supabase.from('transactions').insert({
                    user_id: pos.user_id,
                    market_id,
                    type: 'refund',
                    amount: refundUsd,
                    outcome: pos.outcome,
                    status: 'completed',
                })
            }

            await supabase.from('markets').update({ status: 'resolved', resolution: 'invalid', resolved_at: new Date().toISOString() }).eq('id', market_id)
            return NextResponse.json({ message: 'Market invalidated/one-sided. All stakes refunded.' })
        }

        // Payout Calculation
        // W = total stake on winning side
        // L = total stake on losing side
        const W = resolution === 'yes' ? totalYes : totalNo
        const L = resolution === 'yes' ? totalNo : totalYes

        // distributable = L * (1 - f)
        const distributable = L * (1 - f)

        // Process payouts
        for (const pos of positions) {
            if (pos.outcome === resolution) {
                // payout_i = s_i + (s_i / W) * distributable
                const profitNgn = (pos.stake_amount / W) * distributable
                const payoutNgn = pos.stake_amount + profitNgn
                const payoutUsd = payoutNgn / NGN_USD_RATE
                const profitUsd = profitNgn / NGN_USD_RATE

                const { data: profile } = await supabase.from('profiles').select('balance, total_winnings').eq('id', pos.user_id).single()
                await supabase.from('profiles').update({
                    balance: (profile?.balance || 0) + payoutUsd,
                    total_winnings: (profile?.total_winnings || 0) + profitUsd
                }).eq('id', pos.user_id)

                await supabase.from('transactions').insert({
                    user_id: pos.user_id,
                    market_id,
                    type: 'payout',
                    amount: payoutUsd,
                    outcome: pos.outcome,
                    status: 'completed',
                })
            }
        }

        // Mark positions inactive
        await supabase.from('positions').update({ is_active: false }).eq('market_id', market_id)

        // Update market status
        await supabase
            .from('markets')
            .update({
                status: 'resolved',
                resolution,
                resolved_at: new Date().toISOString(),
            })
            .eq('id', market_id)

        return NextResponse.json({
            success: true,
            message: 'Market resolved successfully with pooled payouts',
            winners_pool_ngn: W,
            losers_pool_ngn: L,
            platform_fee_collected_ngn: L * f,
        })
    } catch (err) {
        console.error(err)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
