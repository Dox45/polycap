import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server'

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
        const userClient = await createServerSupabaseClient()
        const supabase = await createAdminClient()

        // Check if current user is admin (using userClient to follow RLS)
        const { data: { user } } = await userClient.auth.getUser()
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

        const { data: profile } = await userClient.from('profiles').select('is_admin').eq('id', user.id).single()
        if (!profile?.is_admin) return NextResponse.json({ error: 'Permission denied' }, { status: 403 })

        const { market_id, resolution: initialResolution } = await req.json()
        let resolution = initialResolution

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

        // Calculate transaction totals for reconciliation and validation
        const positionTotal = Math.round(positions.reduce((sum, p) => sum + p.stake_amount, 0))
        const transactionTotalUsd = stakeTransactions.reduce((sum, t) => sum + t.amount, 0)
        const transactionTotalNgn = Math.round(transactionTotalUsd * NGN_USD_RATE)
        const discrepancy = Math.abs(positionTotal - transactionTotalNgn)

        // VALIDATION 1: Check min_pool requirement (Use Reconciled Total)
        const reconciledTotalPool = Math.max(totalYes + totalNo, transactionTotalNgn)
        if (reconciledTotalPool < market.min_pool) {
            console.log(`[resolve-market] Market ${market_id} below min_pool: ${reconciledTotalPool} < ${market.min_pool}. Auto-resolving as invalid.`)
            resolution = 'invalid'
        }

        // VALIDATION 2: Check for multiple participants (Use Reconciled List)
        const allParticipants = new Set([
            ...positions.map(p => p.user_id),
            ...stakeTransactions.map(t => t.user_id)
        ])
        const uniqueParticipants = allParticipants.size
        if (uniqueParticipants < 2) {
            console.log(`[resolve-market] Market ${market_id} has only ${uniqueParticipants} participant(s). Auto-resolving as invalid.`)
            resolution = 'invalid'
        }

        if (discrepancy > 100) { // 100 NGN tolerance for rounding
            console.error(`[resolve-market] Data integrity issue - Position total: ₦${positionTotal}, Transaction total: ₦${transactionTotalNgn}, Discrepancy: ₦${discrepancy}`)

            // RECONCILIATION: If transaction total is higher, it means some positions were missed/overwritten
            // but the money was actually paid. We use the transaction total as the source of truth for the pool.
            if (transactionTotalNgn > positionTotal) {
                console.warn(`[resolve-market] RECONCILIATION: Transaction total (₦${transactionTotalNgn}) is higher than position total (₦${positionTotal}). Using transaction total for pool validations.`)
                // We don't throw here anymore
            } else {
                throw new Error(`Data integrity check failed: ₦${discrepancy} discrepancy between positions and transactions. Transaction total (₦${transactionTotalNgn}) is unexpectedly lower than position total (₦${positionTotal}).`)
            }
        }

        // Use the reconciled totals for payout calculations
        // Since we don't know which outcome the "missing" transaction belong to if we use transactionTotalNgn,
        // we have to be careful. However, the integrity check is mostly to ensure we don't pay out more than we have.
        // If we use transactionTotalNgn, we are using the actual money collected.

        // Edge case: One-sided market or Invalid
        if (resolution === 'invalid' || totalYes === 0 || totalNo === 0) {
            console.log(`[resolve-market] Processing refunds for ${stakeTransactions.length} transactions (one-sided or invalid)`)

            let refundCount = 0
            let totalRefundedNgn = 0

            // Aggregate refunds by user to process atomically
            const refundsByUser = new Map<string, number>()
            for (const tx of stakeTransactions) {
                const current = refundsByUser.get(tx.user_id) || 0
                refundsByUser.set(tx.user_id, current + tx.amount)
            }

            // Refund all participants based on ACTUAL TRANSACTIONS (the source of truth)
            for (const [userId, totalRefundUsd] of refundsByUser.entries()) {
                const refundNgn = totalRefundUsd * NGN_USD_RATE

                const updateResult = await supabase.rpc('update_profile_atomic', {
                    p_user_id: userId,
                    p_balance_inc: totalRefundUsd,
                    p_winnings_inc: 0
                })

                checkError(updateResult, `atomic refund update for user ${userId}`)

                const insertResult = await supabase.from('transactions').insert({
                    user_id: userId,
                    market_id,
                    type: 'refund',
                    amount: totalRefundUsd,
                    status: 'completed',
                })

                checkError(insertResult, `insert refund transaction for user ${userId}`)

                refundCount++
                totalRefundedNgn += refundNgn
                console.log(`[resolve-market] Refunded user ${userId}: ₦${refundNgn} (${totalRefundUsd} USD)`)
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

        // Aggregate payouts by user
        const payoutsByUser = new Map<string, { payoutUsd: number, profitUsd: number, payoutNgn: number }>()

        for (const pos of positions) {
            if (pos.outcome === resolution) {
                const profitNgn = (pos.stake_amount / W) * distributable
                const payoutNgn = pos.stake_amount + profitNgn
                const payoutUsd = payoutNgn / NGN_USD_RATE
                const profitUsd = profitNgn / NGN_USD_RATE

                const current = payoutsByUser.get(pos.user_id) || { payoutUsd: 0, profitUsd: 0, payoutNgn: 0 }
                payoutsByUser.set(pos.user_id, {
                    payoutUsd: current.payoutUsd + payoutUsd,
                    profitUsd: current.profitUsd + profitUsd,
                    payoutNgn: current.payoutNgn + payoutNgn
                })
            }
        }

        // Process aggregated payouts atomically
        for (const [userId, totals] of payoutsByUser.entries()) {
            const updateResult = await supabase.rpc('update_profile_atomic', {
                p_user_id: userId,
                p_balance_inc: totals.payoutUsd,
                p_winnings_inc: totals.profitUsd
            })

            checkError(updateResult, `atomic payout update for winner ${userId}`)

            const insertResult = await supabase.from('transactions').insert({
                user_id: userId,
                market_id,
                type: 'payout',
                amount: totals.payoutUsd,
                status: 'completed',
            })

            checkError(insertResult, `insert payout transaction for winner ${userId}`)

            winnersCount++
            totalPayoutsNgn += totals.payoutNgn
            console.log(`[resolve-market] Paid winner ${userId}: ₦${totals.payoutNgn.toFixed(2)}`)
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
