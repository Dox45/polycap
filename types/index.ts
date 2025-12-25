export type Profile = {
  id: string
  email: string
  full_name: string | null
  avatar_url: string | null
  is_admin: boolean
  balance: number
  total_trades: number
  total_winnings: number
  created_at: string
  updated_at: string
}

export type Market = {
  id: string
  title: string
  description: string | null
  school: string | null
  category: 'School' | 'Politics' | 'Business' | 'Entertainment'
  price: number                 // fixed stake per participant
  status: 'active' | 'closed' | 'resolved'
  resolution: 'yes' | 'no' | 'invalid' | null
  end_date: string
  resolved_at: string | null
  created_by: string | null
  created_at: string
  updated_at: string
  platform_fee?: number         // optional: % fee for platform revenue
  max_participants?: number | null
  min_participants?: number | null
}


export type Position = {
  id: string
  user_id: string
  market_id: string
  outcome: 'yes' | 'no'
  amount: number
  is_active: boolean
  payout: number
  created_at: string
}

export type Transaction = {
  id: string
  user_id: string
  market_id: string | null
  type: 'deposit' | 'withdraw' | 'stake' | 'unstake' | 'payout' | 'refund'
  amount: number
  outcome: 'yes' | 'no' | null
  status: 'pending' | 'completed' | 'failed'
  tx_hash: string | null
  payment_id: string | null
  created_at: string
}

export type PriceHistory = {
  id: string
  market_id: string
  total_yes: number        // total staked on YES at this timestamp
  total_no: number         // total staked on NO at this timestamp
  total_volume: number     // total staked across YES and NO
  timestamp: string        // ISO string timestamp
}


export type Deposit = {
  id: string
  user_id: string
  payment_id: string
  payment_status: string
  pay_address: string
  pay_amount: number
  pay_currency: string
  price_amount: number
  price_currency: string
  actually_paid: number
  network: string
  created_at: string
  updated_at: string
}

export type LeaderboardEntry = {
  id: string
  full_name: string | null
  email: string
  avatar_url: string | null
  total_trades: number
  total_winnings: number
  rank: number
}

export type CreateMarketInput = {
  title: string
  description: string
  school: string
  category: 'School' | 'Politics' | 'Business' | 'Entertainment'
  end_date: string
}

export type StakeInput = {
  market_id: string
  outcome: 'yes' | 'no'
  amount: number
}

export type NowPaymentsCreatePaymentResponse = {
  payment_id: string
  payment_status: string
  pay_address: string
  pay_amount: number
  pay_currency: string
  price_amount: number
  price_currency: string
  order_id: string
  order_description: string
  purchase_id: string
  created_at: string
  updated_at: string
}

export type NowPaymentsPaymentStatus = {
  payment_id: string
  payment_status: string
  pay_address: string
  pay_amount: number
  actually_paid: number
  pay_currency: string
  order_id: string
  price_amount: number
  price_currency: string
  purchase_id: string
  created_at: string
  updated_at: string
}