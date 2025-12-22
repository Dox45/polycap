import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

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

        let totalLosingPool = 0
        const winners: typeof stakeTransactions = []
        const participants: typeof stakeTransactions = stakeTransactions

        if (resolution === 'invalid') {
            // Refund everyone
            for (const participant of participants) {
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('balance')
                    .eq('id', participant.user_id)
                    .single()

                const refundAmount = participant.amount
                await supabase.from('profiles').update({ balance: (profile?.balance || 0) + refundAmount }).eq('id', participant.user_id)

                // Record refund
                await supabase.from('transactions').insert({
                    user_id: participant.user_id,
                    market_id,
                    type: 'refund',
                    amount: refundAmount,
                    outcome: participant.outcome,
                    status: 'completed',
                    created_at: new Date().toISOString(),
                })
            }
        } else {
            // Calculate winners and losers
            participants.forEach(tx => {
                if (tx.outcome === resolution) {
                    winners.push(tx)
                } else {
                    totalLosingPool += tx.amount
                }
            })

            // If there are winners
            if (winners.length > 0) {
                const totalShares = winners.length + (market.created_by ? 1 : 0)
                const sharePerWinner = totalLosingPool / totalShares

                // Payout winners
                for (const winner of winners) {
                    const { data: profile } = await supabase
                        .from('profiles')
                        .select('balance')
                        .eq('id', winner.user_id)
                        .single()

                    const totalPayout = winner.amount + sharePerWinner
                    await supabase.from('profiles').update({ balance: (profile?.balance || 0) + totalPayout }).eq('id', winner.user_id)

                    // Record payout
                    await supabase.from('transactions').insert({
                        user_id: winner.user_id,
                        market_id,
                        type: 'payout',
                        amount: totalPayout,
                        outcome: winner.outcome,
                        status: 'completed',
                        created_at: new Date().toISOString(),
                    })
                }

                // Payout creator
                if (market.created_by) {
                    const { data: creatorProfile } = await supabase
                        .from('profiles')
                        .select('balance')
                        .eq('id', market.created_by)
                        .single()

                    await supabase.from('profiles').update({
                        balance: (creatorProfile?.balance || 0) + sharePerWinner
                    }).eq('id', market.created_by)

                    // Record creator payout
                    await supabase.from('transactions').insert({
                        user_id: market.created_by,
                        market_id,
                        type: 'payout',
                        amount: sharePerWinner,
                        outcome: null,
                        status: 'completed',
                        created_at: new Date().toISOString(),
                    })
                }
            } else {
                // No winners, everyone loses or what? 
                // In prediction markets if no one is right, often the house (creator) takes it all or it gets moved to next round.
                // Let's give the whole pool to the creator if there are no winners.
                if (market.created_by) {
                    const { data: creatorProfile } = await supabase
                        .from('profiles')
                        .select('balance')
                        .eq('id', market.created_by)
                        .single()

                    await supabase.from('profiles').update({
                        balance: (creatorProfile?.balance || 0) + totalLosingPool
                    }).eq('id', market.created_by)

                    await supabase.from('transactions').insert({
                        user_id: market.created_by,
                        market_id,
                        type: 'payout',
                        amount: totalLosingPool,
                        outcome: null,
                        status: 'completed',
                        created_at: new Date().toISOString(),
                    })
                }
            }
        }

        // Mark positions inactive (if we still use positions table for something)
        await supabase
            .from('positions')
            .update({ is_active: false })
            .eq('market_id', market_id)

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
            message: 'Market resolved successfully',
            winners_count: winners.length,
            total_payouts: totalLosingPool,
        })
    } catch (err) {
        console.error(err)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
