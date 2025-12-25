import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

const MARKET_CREATION_FEE = 1 // $50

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

    const {
      title,
      description,
      school,
      category,
      end_date,
      resolution_criteria,
      price,
      minParticipants,
      maxParticipants,
      platformFee
    } = await request.json()

    // Validate input
    if (!title || title.length < 10) {
      return NextResponse.json(
        { error: 'Title must be at least 10 characters' },
        { status: 400 }
      )
    }

    if (!description || description.length < 20) {
      return NextResponse.json(
        { error: 'Description must be at least 20 characters' },
        { status: 400 }
      )
    }
    if (!school || school.length > 10) {
      return NextResponse.json(
        { error: 'School must not be greater than 10 characters' },
        { status: 400 }
      )
    }

    if (!['School', 'Politics', 'Business', 'Entertainment'].includes(category)) {
      return NextResponse.json(
        { error: 'Invalid category' },
        { status: 400 }
      )
    }

    if (!end_date || new Date(end_date) <= new Date()) {
      return NextResponse.json(
        { error: 'End date must be in the future' },
        { status: 400 }
      )
    }

    if (!resolution_criteria || resolution_criteria.length < 20) {
      return NextResponse.json(
        { error: 'Resolution criteria must be at least 20 characters' },
        { status: 400 }
      )
    }

    if (!price || price <= 0) {
      return NextResponse.json(
        { error: 'Stake amount must be greater than 0' },
        { status: 400 }
      )
    }

    if (!minParticipants || minParticipants < 1) {
      return NextResponse.json(
        { error: 'Minimum participants per side must be at least 1' },
        { status: 400 }
      )
    }

    if (maxParticipants && maxParticipants < minParticipants) {
      return NextResponse.json(
        { error: 'Maximum participants must be greater than or equal to minimum participants' },
        { status: 400 }
      )
    }

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('balance')
      .eq('id', user.id)
      .single()

    if (profileError || !profile) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Check balance
    if (profile.balance < MARKET_CREATION_FEE) {
      return NextResponse.json(
        { error: `Insufficient balance. Need $${MARKET_CREATION_FEE}` },
        { status: 400 }
      )
    }

    // Charge the fee
    const { error: chargeError } = await supabase
      .from('profiles')
      .update({
        balance: profile.balance - MARKET_CREATION_FEE,
      })
      .eq('id', user.id)

    if (chargeError) {
      return NextResponse.json(
        { error: 'Failed to process fee' },
        { status: 500 }
      )
    }

    // Create market
    const { data: market, error: marketError } = await supabase
      .from('markets')
      .insert({
        title,
        description,
        school,
        category,
        end_date,
        created_by: user.id,
        price,
        resolution: resolution_criteria,
        min_participants: minParticipants,
        max_participants: maxParticipants || null,
        platform_fee: platformFee || 0,
        status: 'active',
      })
      .select()
      .single()

    if (marketError) {
      // Refund the fee
      await supabase
        .from('profiles')
        .update({
          balance: profile.balance,
        })
        .eq('id', user.id)

      console.error('Error creating market:', marketError)
      return NextResponse.json(
        { error: 'Failed to create market' },
        { status: 500 }
      )
    }

    // Add resolution criteria as market metadata
    await supabase
      .from('markets')
      .update({
        description: `${description}\n\nResolution Criteria: ${resolution_criteria}`,
      })
      .eq('id', market.id)

    // Create initial price history entry
    // await supabase.from('price_history').insert({
    //   market_id: market.id,
    //   yes_price: 0.5,
    //   no_price: 0.5,
    //   volume: 0,
    // })

    // Create transaction record for the fee
    await supabase.from('transactions').insert({
      user_id: user.id,
      market_id: market.id,
      type: 'market_creation_fee',
      amount: MARKET_CREATION_FEE,
      status: 'completed',
    })

    return NextResponse.json({
      success: true,
      message: 'Market created successfully',
      market,
      fee_charged: MARKET_CREATION_FEE,
    })
  } catch (error) {
    console.error('Create market error:', error)
    return NextResponse.json(
      { error: 'An unexpected error occurred' },
      { status: 500 }
    )
  }
}