import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()

    // Check authentication
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user is admin
    const { data: profile } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', user.id)
      .single()

    if (!profile?.is_admin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Extract new fields from request
    const {
      title,
      description,
      school,
      category,
      end_date,
      price,
      minParticipants,
      maxParticipants,
      platformFee,
    } = await request.json()

    // Validate input
    if (!title || !category || !end_date || !price || !minParticipants || !school) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    if (!['School', 'Politics', 'Business', 'Entertainment'].includes(category)) {
      return NextResponse.json({ error: 'Invalid category' }, { status: 400 })
    }

    // Validate end date
    if (new Date(end_date) <= new Date()) {
      return NextResponse.json(
        { error: 'End date must be in the future' },
        { status: 400 }
      )
    }

    if (price <= 0) {
      return NextResponse.json({ error: 'Stake amount must be greater than 0' }, { status: 400 })
    }

    if (minParticipants < 1) {
      return NextResponse.json({ error: 'Minimum participants must be at least 1' }, { status: 400 })
    }

    // Insert market into DB
    const { data: market, error } = await supabase
      .from('markets')
      .insert({
        title,
        description,
        category,
        end_date,
        created_by: user.id,
        price,
        min_participants: minParticipants,
        max_participants: maxParticipants || null,
        platform_fee: platformFee || 0,
        status: 'active',
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating market:', error)
      return NextResponse.json({ error: 'Failed to create market' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Market created successfully',
      market,
    })
  } catch (error) {
    console.error('Create market error:', error)
    return NextResponse.json(
      { error: 'An unexpected error occurred' },
      { status: 500 }
    )
  }
}
