export type P2PAgent = {
    id: string
    user_id: string
    agent_name: string
    phone_number: string
    whatsapp_number: string | null
    bank_name: string
    account_number: string
    account_name: string
    rate: number
    min_amount: number
    max_amount: number
    available_balance: number
    total_trades: number
    success_rate: number
    is_active: boolean
    is_verified: boolean
    verification_level: 'basic' | 'verified' | 'premium'
    rating: number
    total_reviews: number
    created_at: string
    updated_at: string
}

export type P2POrder = {
    id: string
    order_number: string
    buyer_id: string
    agent_id: string
    amount_ngn: number
    amount_usd: number
    rate: number
    status: 'pending' | 'paid' | 'confirmed' | 'completed' | 'disputed' | 'cancelled'
    payment_proof: string | null
    payment_reference: string | null
    buyer_bank_name: string | null
    buyer_account_name: string | null
    notes: string | null
    agent_notes: string | null
    completed_at: string | null
    cancelled_at: string | null
    created_at: string
    updated_at: string
}

export type P2PReview = {
    id: string
    order_id: string
    agent_id: string
    reviewer_id: string
    rating: number
    comment: string | null
    created_at: string
}

export type P2PAgentStats = P2PAgent & {
    completed_orders: number
    total_volume: number
}