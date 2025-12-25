'use client'

import { Market } from '@/types'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { TrendingUp, Wallet, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'

interface TradingPanelProps {
  market: Market
  userBalance: number
  userId: string
}

export default function TradingPanel({ market, userBalance, userId }: TradingPanelProps) {
  const [selectedOutcome, setSelectedOutcome] = useState<'yes' | 'no'>('yes')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const isMarketExpired = new Date(market.end_date) < new Date()
  const isMarketResolved = market.status === 'resolved'
  const canTrade = !isMarketExpired && !isMarketResolved && market.status === 'active'

  const handleTrade = async () => {

    if (!canTrade) {
      toast.error('Trading is currently unavailable for this market.')
      return
    }

    if (market.price > userBalance) {
      toast.error('Insufficient balance')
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
      toast.success(`Stake placed successfully for ${selectedOutcome.toUpperCase()}!`)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'An error occurred'
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-[#0a0a0b]/60 backdrop-blur-2xl rounded-[2.5rem] p-8 border border-white/5 shadow-2xl">
      <h2 className="text-2xl font-black text-white mb-8 tracking-tight">Executive Terminal</h2>

      {/* Market Status Warning */}
      {!canTrade && (
        <div className="mb-8 p-5 bg-orange-500/10 border border-orange-500/20 rounded-[2rem] backdrop-blur-md">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-orange-400" />
            <p className="text-sm text-orange-400 font-bold uppercase tracking-tight">
              {isMarketResolved
                ? `Resolution Event: ${market.resolution?.toUpperCase()}`
                : isMarketExpired
                  ? 'Market Lifecycle Complete'
                  : 'Trading Temporarily Suspended'}
            </p>
          </div>
        </div>
      )}

      {/* Outcome Selection */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        <button
          onClick={() => setSelectedOutcome('yes')}
          disabled={!canTrade}
          className={`group relative p-6 rounded-[2rem] border-2 transition-all duration-500 disabled:opacity-30 disabled:cursor-not-allowed overflow-hidden ${selectedOutcome === 'yes'
            ? 'bg-purple-600/20 border-purple-500 shadow-[0_0_30px_rgba(168,85,247,0.2)]'
            : 'bg-white/[0.02] border-white/5 hover:border-white/10'
            }`}
        >
          <div className="relative z-10 text-center">
            <div className={`text-[10px] font-black uppercase tracking-[0.2em] mb-2 transition-colors duration-500 ${selectedOutcome === 'yes' ? 'text-purple-400' : 'text-slate-500'}`}>Yes</div>
            <div className="text-3xl font-mono font-black text-white tracking-tighter">${market.price.toFixed(2)}</div>
          </div>
          {selectedOutcome === 'yes' && (
            <div className="absolute inset-x-0 bottom-0 h-1 bg-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.8)]" />
          )}
        </button>

        <button
          onClick={() => setSelectedOutcome('no')}
          disabled={!canTrade}
          className={`group relative p-6 rounded-[2rem] border-2 transition-all duration-500 disabled:opacity-30 disabled:cursor-not-allowed overflow-hidden ${selectedOutcome === 'no'
            ? 'bg-red-600/20 border-red-500 shadow-[0_0_30px_rgba(239,68,68,0.2)]'
            : 'bg-white/[0.02] border-white/5 hover:border-white/10'
            }`}
        >
          <div className="relative z-10 text-center">
            <div className={`text-[10px] font-black uppercase tracking-[0.2em] mb-2 transition-colors duration-500 ${selectedOutcome === 'no' ? 'text-red-400' : 'text-slate-500'}`}>No</div>
            <div className="text-3xl font-mono font-black text-white tracking-tighter">${market.price.toFixed(2)}</div>
          </div>
          {selectedOutcome === 'no' && (
            <div className="absolute inset-x-0 bottom-0 h-1 bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.8)]" />
          )}
        </button>
      </div>

      {/* User Balance */}
      <div className="mb-8 px-6 py-4 rounded-2xl bg-white/[0.03] border border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-2 text-slate-500">
          <Wallet className="w-4 h-4" />
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Available</span>
        </div>
        <div className="text-sm font-mono font-bold text-white">${userBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
      </div>


      {/* Trade Button */}
      <button
        onClick={handleTrade}
        disabled={loading || !canTrade}
        className="group relative w-full py-5 rounded-2xl font-black text-white uppercase tracking-[0.2em] transition-all duration-500 disabled:opacity-30 disabled:cursor-not-allowed overflow-hidden shadow-2xl"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 bg-[length:200%_auto] animate-gradient-slow group-hover:bg-[length:100%_auto]" />
        <span className="relative z-10 flex items-center justify-center gap-2">
          {loading ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              <TrendingUp className="w-5 h-5" />
              Execute Order
            </>
          )}
        </span>
      </button>

      {/* Info */}
      <div className="mt-8 p-5 rounded-2xl bg-white/[0.02] border border-white/5">
        <div className="text-[9px] font-black text-slate-600 uppercase tracking-widest leading-relaxed">
          Order Protocol: Assets are pooled within this market ecosystem. Correct predictions share 100% of opposing stakes minus protocol maintenance.
        </div>
      </div>
    </div>
  )
}
