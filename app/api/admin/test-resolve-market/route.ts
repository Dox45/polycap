import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

const NGN_USD_RATE = 1500

// Helper to check Supabase errors and throw with context
const checkError = (result: { error: unknown }, operation: string) => {
    if (result.error) {
        console.error(`[test-resolve] ${operation} failed:`, result.error)
        throw new Error(`Database operation failed: ${operation}`)
    }
}

export async function POST(req: NextRequest) {
    try {
        const supabase = await createServerSupabaseClient()
        const { market_id, resolution, dry_run = false } = await req.json()

        // Check authentication and admin status
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { data: profile } = await supabase
            .from('profiles')
            .select('is_admin')
            .eq('id', user.id)
            .single()

        if (!profile?.is_admin) {
            return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
        }

        console.log(`[test-resolve] ${dry_run ? 'DRY RUN' : 'EXECUTING'} resolution for market ${market_id} with outcome: ${resolution}`)

        if (!['yes', 'no', 'invalid'].includes(resolution)) {
            return NextResponse.json({ error: 'Invalid resolution type' }, { status: 400 })
        }

        // Fetch the market
        const { data: market, error: marketError } = await supabase
            .from('markets')
            .select('*')
            .eq('id', market_id)
            .single()

        if (marketError || !market) {
            return NextResponse.json({ error: 'Market not found' }, { status: 404 })
        }

        if (market.status === 'resolved') {
            return NextResponse.json({ error: 'Market already resolved' }, { status: 400 })
        }

        // NOTE: Bypassing time check for testing purposes
        console.log(`[test-resolve] ⚠️  BYPASSING time validation for testing`)

        // Fetch all successful stake transactions
        const { data: stakeTransactions, error: txError } = await supabase
            .from('transactions')
            .select('*')
            .eq('market_id', market_id)
            .eq('type', 'stake')
            .eq('status', 'completed')

        if (txError) {
            return NextResponse.json({ error: 'Failed to fetch transactions' }, { status: 500 })
        }

        // Fetch positions
        const { data: positions, error: posError } = await supabase
            .from('positions')
            .select('*')
            .eq('market_id', market_id)
            .eq('is_active', true)

        if (posError) {
            return NextResponse.json({ error: 'Failed to fetch positions' }, { status: 500 })
        }

        if (!positions || positions.length === 0) {
            return NextResponse.json({
                dry_run,
                message: 'No active positions found',
                validations: {
                    has_participants: false,
                    min_pool_met: false,
                    multiple_participants: false,
                    data_integrity: true
                }
            })
        }

        const platformFeePercent = market.platform_fee || 10
        const f = platformFeePercent / 100

        // Calculate pool totals
        let totalYes = 0
        let totalNo = 0
        positions.forEach(p => {
            if (p.outcome === 'yes') totalYes += p.stake_amount
            if (p.outcome === 'no') totalNo += p.stake_amount
        })

        // Run validations
        const totalPool = totalYes + totalNo
        const uniqueParticipants = new Set(positions.map(p => p.user_id)).size
        const positionTotal = Math.round(positions.reduce((sum, p) => sum + p.stake_amount, 0))
        const transactionTotalUsd = stakeTransactions?.reduce((sum, t) => sum + t.amount, 0) || 0
        const transactionTotalNgn = Math.round(transactionTotalUsd * NGN_USD_RATE)
        const discrepancy = Math.abs(positionTotal - transactionTotalNgn)

        const validations = {
            min_pool_met: totalPool >= market.min_pool,
            min_pool_required: market.min_pool,
            total_pool: totalPool,
            multiple_participants: uniqueParticipants >= 2,
            participant_count: uniqueParticipants,
            data_integrity: discrepancy <= 100,
            discrepancy_ngn: discrepancy,
            one_sided: totalYes === 0 || totalNo === 0
        }

        // Determine if market should auto-resolve to invalid
        let effectiveResolution = resolution
        const invalidReasons = []

        if (totalPool < market.min_pool) {
            effectiveResolution = 'invalid'
            invalidReasons.push(`Below min_pool: ₦${totalPool} < ₦${market.min_pool}`)
        }
        if (uniqueParticipants < 2) {
            effectiveResolution = 'invalid'
            invalidReasons.push(`Only ${uniqueParticipants} participant(s)`)
        }
        if (totalYes === 0 || totalNo === 0) {
            effectiveResolution = 'invalid'
            invalidReasons.push('One-sided market')
        }
        if (discrepancy > 100) {
            if (transactionTotalNgn > positionTotal) {
                console.warn(`[test-resolve] RECONCILIATION: Transaction total (₦${transactionTotalNgn}) is higher than position total (₦${positionTotal}).`)
                validations.data_integrity = true // Reconciled
            } else {
                return NextResponse.json({
                    error: 'Data integrity check failed (transaction total lower than position total)',
                    validations,
                    discrepancy_ngn: discrepancy
                }, { status: 400 })
            }
        }

        // Calculate payouts/refunds
        let breakdown: any = {
            resolution: effectiveResolution,
            original_resolution: resolution,
            auto_invalidated: effectiveResolution === 'invalid' && resolution !== 'invalid',
            invalid_reasons: invalidReasons,
            validations,
            pools: {
                yes: totalYes,
                no: totalNo,
                total: totalPool
            }
        }

        if (effectiveResolution === 'invalid' || totalYes === 0 || totalNo === 0) {
            // Calculate refunds - Use TRANSACTIONS for truth
            const refunds = stakeTransactions.map(tx => ({
                user_id: tx.user_id,
                stake_ngn: tx.amount * NGN_USD_RATE,
                refund_usd: tx.amount,
                outcome: tx.outcome
            }))

            breakdown.refunds = refunds
            breakdown.total_refunded_ngn = refunds.reduce((sum, r) => sum + r.stake_ngn, 0)
            breakdown.refund_count = refunds.length
        } else {
            // Calculate payouts
            const W = effectiveResolution === 'yes' ? totalYes : totalNo
            const L = effectiveResolution === 'yes' ? totalNo : totalYes
            const distributable = L * (1 - f)

            const payouts = positions
                .filter(pos => pos.outcome === effectiveResolution)
                .map(pos => {
                    const profitNgn = (pos.stake_amount / W) * distributable
                    const payoutNgn = pos.stake_amount + profitNgn
                    return {
                        user_id: pos.user_id,
                        stake_ngn: pos.stake_amount,
                        profit_ngn: profitNgn,
                        payout_ngn: payoutNgn,
                        payout_usd: payoutNgn / NGN_USD_RATE,
                        outcome: pos.outcome
                    }
                })

            breakdown.payouts = payouts
            breakdown.winners_pool_ngn = W
            breakdown.losers_pool_ngn = L
            breakdown.distributable_ngn = distributable
            breakdown.platform_fee_ngn = L * f
            breakdown.total_paid_ngn = payouts.reduce((sum, p) => sum + p.payout_ngn, 0)
            breakdown.winner_count = payouts.length
        }

        if (dry_run) {
            return NextResponse.json({
                dry_run: true,
                message: 'Dry run completed - no changes made',
                ...breakdown
            })
        }

        // Execute actual resolution by calling the real endpoint
        console.log(`[test-resolve] Executing actual resolution...`)

        // We'll just return the breakdown with a note to use the regular endpoint
        return NextResponse.json({
            dry_run: false,
            message: 'Test endpoint - use /api/admin/resolve-market for actual resolution',
            note: 'This endpoint is for testing calculations only. To execute, call the regular resolve-market endpoint.',
            ...breakdown
        })

    } catch (err) {
        console.error('[test-resolve] ERROR:', err)
        return NextResponse.json({
            error: err instanceof Error ? err.message : 'Internal server error'
        }, { status: 500 })
    }
}
