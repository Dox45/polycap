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

        // Fetch all active positions
        const { data: positions } = await supabase
            .from('positions')
            .select('*')
            .eq('market_id', market_id)
            .eq('is_active', true)

        if (!positions || positions.length === 0) {
            return NextResponse.json({ error: 'No active positions found' }, { status: 400 })
        }

        // Identify winners and losers
        const winners = positions.filter((p) => p.outcome === resolution)
        const losers = positions.filter((p) => p.outcome !== resolution)
        const totalLosingAmount = losers.reduce((sum, p) => sum + p.amount, 0)
        const totalShares = winners.length + 1 // +1 for admin/creator
        const sharePerWinner = totalShares > 0 ? totalLosingAmount / totalShares : 0

        // Payout winners
        for (const winner of winners) {
            const { data: profile } = await supabase
                .from('profiles')
                .select('balance')
                .eq('id', winner.user_id)
                .single()

            const newBalance = (profile?.balance || 0) + winner.amount + sharePerWinner

            await supabase
                .from('profiles')
                .update({ balance: newBalance })
                .eq('id', winner.user_id)
        }

        // Payout admin/creator
        const adminId = market.created_by
        if (adminId) {
            const { data: profile } = await supabase
                .from('profiles')
                .select('balance')
                .eq('id', adminId)
                .single()

            const newBalance = (profile?.balance || 0) + sharePerWinner

            await supabase
                .from('profiles')
                .update({ balance: newBalance })
                .eq('id', adminId)
        }

        // Mark positions inactive
        await supabase
            .from('positions')
            .update({ is_active: false })
            .eq('market_id', market_id)
            .eq('is_active', true)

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
            winners: winners.map((w) => w.user_id),
            total_payouts: totalLosingAmount,
        })
    } catch (err) {
        console.error(err)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
