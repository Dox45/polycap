import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

const NGN_USD_RATE = 1500

// Helper to check Supabase errors and throw with context
const checkError = (result: { error: unknown }, operation: string) => {
    if (result.error) {
        console.error(`[resolve-market] ${operation} failed:`, result.error)
        throw new Error(`Database operation failed: ${operation}`)
    }
}

export async function POST(req: NextRequest) {
    try {
        const supabase = await createServerSupabaseClient()
        const { market_id, resolution } = await req.json()

        console.log(`[resolve-market] Starting resolution for market ${market_id} with outcome: ${resolution}`)

        if (!['yes', 'no', 'invalid'].includes(resolution)) {
            return NextResponse.json({ error: 'Invalid resolution type' }, { status: 400 })
        }

        // Fetch the market
        const { data: market, error: marketError } = await supabase
            .from('markets')
            .select('*')
            .eq('id', market_id)
            .single()

        if (marketError) {
            console.error('[resolve-market] Failed to fetch market:', marketError)
            return NextResponse.json({ error: 'Failed to fetch market' }, { status: 500 })
        }

        if (!market) {
            return NextResponse.json({ error: 'Market not found' }, { status: 404 })
        }

        if (market.status === 'resolved') {
            return NextResponse.json({ error: 'Market already resolved' }, { status: 400 })
        }

        // Check if resolution time has passed
        const now = new Date()
        const resolutionTime = new Date(market.resolution_time)
        if (now < resolutionTime) {
            return NextResponse.json({
                error: `Cannot resolve market before resolution time. Resolution available after ${resolutionTime.toISOString()}`
            }, { status: 400 })
        }

        // Fetch all successful stake transactions for this market
        const { data: stakeTransactions, error: txError } = await supabase
            .from('transactions')
            .select('*')
            .eq('market_id', market_id)
            .eq('type', 'stake')
            .eq('status', 'completed')

        if (txError) {
            console.error('[resolve-market] Failed to fetch transactions:', txError)
            return NextResponse.json({ error: 'Failed to fetch stake transactions' }, { status: 500 })
        }

        if (!stakeTransactions || stakeTransactions.length === 0) {
            // Even if no transactions, we should resolve the market if it's expired
            const updateResult = await supabase
                .from('markets')
                .update({
                    status: 'resolved',
                    resolution,
                    resolved_at: new Date().toISOString(),
                })
                .eq('id', market_id)

            checkError(updateResult, 'update market status (no participants)')

            console.log(`[resolve-market] Market ${market_id} resolved with no participants`)
            return NextResponse.json({
                success: true,
                message: 'Market resolved (no participants)',
                winners_count: 0,
                total_payouts: 0
            })
        }

        // Calculate pool totals
        const { data: positions, error: posError } = await supabase
            .from('positions')
            .select('*')
            .eq('market_id', market_id)
            .eq('is_active', true)

        if (posError) {
            console.error('[resolve-market] Failed to fetch positions:', posError)
            return NextResponse.json({ error: 'Failed to fetch positions' }, { status: 500 })
        }

        if (!positions || positions.length === 0) {
            const updateResult = await supabase
                .from('markets')
                .update({ status: 'resolved', resolution, resolved_at: new Date().toISOString() })
                .eq('id', market_id)

            checkError(updateResult, 'update market status (no positions)')

            console.log(`[resolve-market] Market ${market_id} resolved with no active positions`)
            return NextResponse.json({
                success: true,
                message: 'Market resolved (no positions)',
                winners_count: 0,
                total_payouts: 0
            })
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

        console.log(`[resolve-market] Market ${market_id} pools - YES: ${totalYes}, NO: ${totalNo}`)

        // Edge case: One-sided market or Invalid
        if (resolution === 'invalid' || totalYes === 0 || totalNo === 0) {
            console.log(`[resolve-market] Processing refunds for ${positions.length} positions (one-sided or invalid)`)

            let refundCount = 0
            let totalRefundedNgn = 0

            // Refund all participants
            for (const pos of positions) {
                const { data: profile, error: profileError } = await supabase
                    .from('profiles')
                    .select('balance')
                    .eq('id', pos.user_id)
                    .single()

                if (profileError) {
                    console.error(`[resolve-market] Failed to fetch profile for user ${pos.user_id}:`, profileError)
                    // Continue with other refunds, but log this failure
                    continue
                }

                const refundNgn = pos.stake_amount
                const refundUsd = refundNgn / NGN_USD_RATE

                const updateResult = await supabase
                    .from('profiles')
                    .update({ balance: (profile?.balance || 0) + refundUsd })
                    .eq('id', pos.user_id)

                checkError(updateResult, `update balance for user ${pos.user_id}`)

                const insertResult = await supabase.from('transactions').insert({
                    user_id: pos.user_id,
                    market_id,
                    type: 'refund',
                    amount: refundUsd,
                    outcome: pos.outcome,
                    status: 'completed',
                })

                checkError(insertResult, `insert refund transaction for user ${pos.user_id}`)

                refundCount++
                totalRefundedNgn += refundNgn
                console.log(`[resolve-market] Refunded user ${pos.user_id}: ₦${refundNgn} (${refundUsd} USD)`)
            }

            // Mark positions inactive
            const posUpdateResult = await supabase
                .from('positions')
                .update({ is_active: false })
                .eq('market_id', market_id)

            checkError(posUpdateResult, 'deactivate positions')

            const marketUpdateResult = await supabase
                .from('markets')
                .update({ status: 'resolved', resolution: 'invalid', resolved_at: new Date().toISOString() })
                .eq('id', market_id)

            checkError(marketUpdateResult, 'update market status to resolved')

            console.log(`[resolve-market] Market ${market_id} invalidated. Refunded ${refundCount} users, total ₦${totalRefundedNgn}`)
            return NextResponse.json({
                success: true,
                message: 'Market invalidated/one-sided. All stakes refunded.',
                winners_count: refundCount,
                total_payouts: totalRefundedNgn
            })
        }

        // Payout Calculation
        // W = total stake on winning side
        // L = total stake on losing side
        const W = resolution === 'yes' ? totalYes : totalNo
        const L = resolution === 'yes' ? totalNo : totalYes

        // distributable = L * (1 - f)
        const distributable = L * (1 - f)

        console.log(`[resolve-market] Payout calculation - Winners pool: ${W}, Losers pool: ${L}, Distributable: ${distributable}`)

        // Track winners for response
        let winnersCount = 0
        let totalPayoutsNgn = 0

        // Process payouts
        for (const pos of positions) {
            if (pos.outcome === resolution) {
                // payout_i = s_i + (s_i / W) * distributable
                const profitNgn = (pos.stake_amount / W) * distributable
                const payoutNgn = pos.stake_amount + profitNgn
                const payoutUsd = payoutNgn / NGN_USD_RATE
                const profitUsd = profitNgn / NGN_USD_RATE

                const { data: profile, error: profileError } = await supabase
                    .from('profiles')
                    .select('balance, total_winnings')
                    .eq('id', pos.user_id)
                    .single()

                if (profileError) {
                    console.error(`[resolve-market] Failed to fetch profile for winner ${pos.user_id}:`, profileError)
                    throw new Error(`Failed to fetch profile for user ${pos.user_id}`)
                }

                const updateResult = await supabase.from('profiles').update({
                    balance: (profile?.balance || 0) + payoutUsd,
                    total_winnings: (profile?.total_winnings || 0) + profitUsd
                }).eq('id', pos.user_id)

                checkError(updateResult, `update balance/winnings for winner ${pos.user_id}`)

                const insertResult = await supabase.from('transactions').insert({
                    user_id: pos.user_id,
                    market_id,
                    type: 'payout',
                    amount: payoutUsd,
                    outcome: pos.outcome,
                    status: 'completed',
                })

                checkError(insertResult, `insert payout transaction for winner ${pos.user_id}`)

                // Track for response
                winnersCount++
                totalPayoutsNgn += payoutNgn
                console.log(`[resolve-market] Paid winner ${pos.user_id}: ₦${payoutNgn.toFixed(2)} (stake: ${pos.stake_amount}, profit: ${profitNgn.toFixed(2)})`)
            }
        }

        // Mark positions inactive
        const posDeactivateResult = await supabase
            .from('positions')
            .update({ is_active: false })
            .eq('market_id', market_id)

        checkError(posDeactivateResult, 'deactivate all positions')

        // Update market status
        const marketFinalResult = await supabase
            .from('markets')
            .update({
                status: 'resolved',
                resolution,
                resolved_at: new Date().toISOString(),
            })
            .eq('id', market_id)

        checkError(marketFinalResult, 'update market status to resolved')

        console.log(`[resolve-market] SUCCESS - Market ${market_id} resolved as ${resolution}. ${winnersCount} winners, ₦${totalPayoutsNgn} paid out`)

        return NextResponse.json({
            success: true,
            message: 'Market resolved successfully with pooled payouts',
            winners_count: winnersCount,
            total_payouts: totalPayoutsNgn,
            winners_pool_ngn: W,
            losers_pool_ngn: L,
            platform_fee_collected_ngn: L * f,
        })
    } catch (err) {
        console.error('[resolve-market] FATAL ERROR:', err)
        return NextResponse.json({
            error: err instanceof Error ? err.message : 'Internal server error'
        }, { status: 500 })
    }
}
