'use client'

import { Market } from '@/types'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { TrendingUp, Wallet, AlertCircle } from 'lucide-react'

interface TradingPanelProps {
  market: Market
  userBalance: number
  userId: string
}

export default function TradingPanel({ market, userBalance, userId }: TradingPanelProps) {
  const [selectedOutcome, setSelectedOutcome] = useState<'yes' | 'no'>('yes')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()
  const supabase = createClient()

  const isMarketExpired = new Date(market.end_date) < new Date()
  const isMarketResolved = market.status === 'resolved'
  const canTrade = !isMarketExpired && !isMarketResolved && market.status === 'active'

  const handleTrade = async () => {
    setError('')

    if (!canTrade) {
      setError('Trading is currently unavailable for this market.')
      return
    }

    if (market.price > userBalance) {
      setError('Insufficient balance')
      return
    }

    try {
      setLoading(true)

      const response = await fetch('/api/markets/stake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          market_id: market.id,
          outcome: selectedOutcome,
          amount: market.price
        }),
      })

      const data = await response.json()

      if (!response.ok) throw new Error(data.error || 'Failed to place stake')

      router.refresh()
      alert(`Stake placed successfully for ${selectedOutcome.toUpperCase()}!`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-[rgba(20,23,25,0.4)] backdrop-blur-lg rounded-2xl p-6 border border-slate-800">
      <h2 className="text-xl font-bold text-white mb-6">Make your prediction</h2>

      {/* Market Status Warning */}
      {!canTrade && (
        <div className="mb-6 p-4 bg-orange-500/10 border border-orange-500/30 rounded-xl">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-orange-400" />
            <p className="text-sm text-orange-400 font-semibold">
              {isMarketResolved
                ? `Market Resolved: ${market.resolution?.toUpperCase()}`
                : isMarketExpired
                  ? 'This market has ended. Trading is now closed.'
                  : 'Trading is currently unavailable.'}
            </p>
          </div>
        </div>
      )}

      {/* Outcome Selection */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <button
          onClick={() => setSelectedOutcome('yes')}
          disabled={!canTrade}
          className={`p-4 rounded-xl border-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed ${selectedOutcome === 'yes'
            ? 'bg-purple-500/20 border-purple-500 shadow-lg shadow-purple-500/20'
            : 'bg-slate-800/50 border-slate-700 hover:border-slate-600'
            }`}
        >
          <div className="text-center">
            <div className="text-sm font-medium text-purple-400 mb-1">Yes</div>
            <div className="text-2xl font-bold text-white">${market.price.toFixed(2)}</div>
            <div className="text-xs text-slate-400 mt-1">
              Participants: {market.yes_participants || 0}
            </div>
          </div>
        </button>

        <button
          onClick={() => setSelectedOutcome('no')}
          disabled={!canTrade}
          className={`p-4 rounded-xl border-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed ${selectedOutcome === 'no'
            ? 'bg-red-500/20 border-red-500 shadow-lg shadow-red-500/20'
            : 'bg-slate-800/50 border-slate-700 hover:border-slate-600'
            }`}
        >
          <div className="text-center">
            <div className="text-sm font-medium text-red-400 mb-1">No</div>
            <div className="text-2xl font-bold text-white">${market.price.toFixed(2)}</div>
            <div className="text-xs text-slate-400 mt-1">
              Participants: {market.no_participants || 0}
            </div>
          </div>
        </button>
      </div>

      {/* User Balance */}
      <div className="mb-6 text-sm text-slate-400 flex items-center gap-1">
        <Wallet className="w-4 h-4" />
        Balance: ${userBalance.toFixed(2)}
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-2 text-sm text-red-400">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      {/* Trade Button */}
      <button
        onClick={handleTrade}
        disabled={loading || !canTrade}
        className="w-full py-4 rounded-xl font-semibold bg-black text-white shadow-lg shadow-black/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? 'Processing...' : `Buy ${selectedOutcome.toUpperCase()} for $${market.price.toFixed(2)}`}
      </button>

      {/* Info */}
      <div className="mt-4 p-3 bg-slate-800/30 rounded-xl text-xs text-slate-400">
        Prices are fixed per participant. Each correct prediction pays $1.
      </div>
    </div>
  )
}
