'use client'

import { Market } from '@/types'
import { format } from 'date-fns'
import Link from 'next/link'
import { ExternalLink, DollarSign, CheckCircle, XCircle, AlertCircle, Trophy, Users, TrendingUp } from 'lucide-react'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

const NGN_USD_RATE = 1500

interface SuccessData {
  resolution: string
  winners_count: number
  total_payouts: number
}

interface MarketsListProps {
  markets: Market[]
}

export default function MarketsList({ markets }: MarketsListProps) {
  const [resolving, setResolving] = useState<string | null>(null)
  const [successData, setSuccessData] = useState<SuccessData | null>(null)
  const [error, setError] = useState('')
  const router = useRouter()

  // Success Modal Component
  const ResolutionSuccessModal = ({ data, onClose }: { data: SuccessData; onClose: () => void }) => {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-300">
        <div className="bg-slate-900/90 border border-purple-500/30 rounded-3xl p-8 max-w-md w-full shadow-[0_0_50px_-12px_rgba(139,92,246,0.5)] animate-in zoom-in-95 duration-300">
          <div className="flex flex-col items-center text-center">
            <div className="relative mb-6">
              <div className="absolute inset-0 bg-purple-500 blur-2xl opacity-20 rounded-full animate-pulse"></div>
              <div className="relative bg-purple-500/20 p-4 rounded-2xl border border-purple-500/30">
                <Trophy className="w-12 h-12 text-purple-400" />
              </div>
            </div>

            <h3 className="text-3xl font-bold text-white mb-2">Market Resolved!</h3>
            <p className="text-slate-400 mb-8">
              Resolution: <span className="text-purple-400 font-bold uppercase tracking-wider">{data.resolution}</span>
            </p>

            <div className="grid grid-cols-2 gap-4 w-full mb-8">
              <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-4">
                <div className="flex items-center gap-2 text-slate-400 text-xs mb-1 justify-center">
                  <Users className="w-3 h-3" />
                  <span>Winners</span>
                </div>
                <div className="text-2xl font-bold text-white">{data.winners_count}</div>
              </div>

              <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-4">
                <div className="flex items-center gap-2 text-slate-400 text-xs mb-1 justify-center">
                  <TrendingUp className="w-3 h-3" />
                  <span>Total Payout</span>
                </div>
                <div className="text-2xl font-bold text-green-400">
                  ₦{data.total_payouts.toLocaleString()}
                </div>
                <div className="text-[10px] font-black text-blue-500/60 uppercase">
                  ≈ ${(data.total_payouts / NGN_USD_RATE).toFixed(2)} USD
                </div>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-full py-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold rounded-2xl shadow-lg shadow-purple-500/20 transition-all transform hover:scale-[1.02] active:scale-[0.98]"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    )
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-500/20 text-green-400 border-green-500/30'
      case 'closed':
        return 'bg-orange-500/20 text-orange-400 border-orange-500/30'
      case 'resolved':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30'
      default:
        return 'bg-slate-500/20 text-slate-400 border-slate-500/30'
    }
  }

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'School':
        return 'bg-blue-500/20 text-blue-400'
      case 'Politics':
        return 'bg-red-500/20 text-red-400'
      case 'Business':
        return 'bg-green-500/20 text-green-400'
      default:
        return 'bg-purple-500/20 text-purple-400'
    }
  }

  const handleResolve = async (marketId: string, resolution: 'yes' | 'no' | 'invalid') => {
    if (!confirm(`Are you sure you want to resolve this market as "${resolution.toUpperCase()}"?\n\nThis will:\n- Close the market\n- Process all payouts\n- Cannot be undone`)) return

    setResolving(marketId)
    setError('')

    try {
      const response = await fetch('/api/admin/resolve-market', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ market_id: marketId, resolution }),
      })

      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Failed to resolve market')

      setSuccessData({
        resolution: resolution.toUpperCase(),
        winners_count: data.winners_count ?? 0,
        total_payouts: data.total_payouts ?? 0
      })
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      alert(`Error: ${err instanceof Error ? err.message : 'An error occurred'}`)
    } finally {
      setResolving(null)
    }
  }

  const isPostLock = (closeTime: string) => new Date(closeTime) < new Date()
  const isResolutionReady = (resolutionTime: string) => new Date(resolutionTime) <= new Date()

  return (
    <div className="bg-[#0a0a0b]/40 backdrop-blur-xl rounded-[2.5rem] border border-white/5 overflow-hidden shadow-[0_0_50px_-12px_rgba(0,0,0,0.5)]">
      <div className="p-8 border-b border-white/5 bg-white/[0.02]">
        <h2 className="text-2xl font-black text-white tracking-tight">Market Manifest</h2>
        <p className="text-sm text-slate-500 mt-1 font-medium">Institutional-grade prediction monitoring</p>
      </div>

      <div className="p-4 space-y-3">
        {markets.length === 0 ? (
          <div className="py-20 text-center rounded-[2rem] border border-dashed border-white/5">
            <div className="w-16 h-16 bg-white/[0.02] rounded-full flex items-center justify-center mx-auto mb-4">
              <TrendingUp className="w-8 h-8 text-slate-700" />
            </div>
            <h3 className="text-lg font-bold text-slate-400">The manifest is empty</h3>
            <p className="text-slate-600 text-sm">Initiate a market to see activity here.</p>
          </div>
        ) : (
          markets.map((market) => (
            <div
              key={market.id}
              className="group relative overflow-hidden rounded-3xl border border-white/[0.03] bg-white/[0.01] hover:bg-white/[0.03] hover:border-white/10 transition-all duration-300"
            >
              <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-3 flex-wrap">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${getCategoryColor(market.category).replace('bg-', 'bg-opacity-20 ')} border-current`}>
                      {market.category}
                    </span>
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-blue-500/30 text-blue-400 bg-blue-500/10">
                      {market.school}
                    </span>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${getStatusColor(market.status)}`}>
                      {market.status.toUpperCase()}
                    </span>

                    {market.status === 'resolved' && market.resolution && (
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${market.resolution === 'yes'
                          ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                          : market.resolution === 'no'
                            ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                            : 'bg-slate-500/10 text-slate-400 border border-slate-500/20'
                          }`}
                      >
                        Result: {market.resolution.toUpperCase()}
                      </span>
                    )}

                    {isPostLock(market.close_time) && market.status === 'active' && (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-orange-500/10 text-orange-400 border border-orange-500/30 animate-pulse">
                        TERMINAL LOCK ACTIVE
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg font-black text-white group-hover:text-purple-400 transition-colors mb-1 truncate">{market.title}</h3>

                  <div className="flex flex-wrap gap-4 text-[11px] font-bold uppercase tracking-wider">
                    <div className="flex items-center gap-2 text-slate-500">
                      <DollarSign className="w-3.5 h-3.5 text-purple-500/50" />
                      <span>Base/U: <span className="text-white font-mono">₦{market.base_unit.toLocaleString()}</span> <span className="text-blue-500/40 text-[9px]">(${(market.base_unit / NGN_USD_RATE).toFixed(2)})</span></span>
                    </div>
                    <div className="text-slate-500">
                      Lock: <span className="text-slate-300">{format(new Date(market.close_time), 'MMM dd, HH:mm')}</span>
                    </div>
                  </div>

                  {/* Resolution Controls - Only show after resolution_time has passed */}
                  {market.status !== 'resolved' && isResolutionReady(market.resolution_time) && (
                    <div className="mt-5 p-4 rounded-2xl bg-black/40 border border-white/5">
                      <div className="text-[10px] font-black text-slate-500 mb-3 uppercase tracking-widest">Resolution Authority</div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleResolve(market.id, 'yes')}
                          disabled={resolving === market.id}
                          className="flex-1 bg-green-500/10 hover:bg-green-500/20 border border-green-500/20 text-green-400 px-4 py-2.5 rounded-xl transition-all text-[11px] font-black uppercase tracking-widest flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                          <CheckCircle className="w-4 h-4" />
                          YES
                        </button>
                        <button
                          onClick={() => handleResolve(market.id, 'no')}
                          disabled={resolving === market.id}
                          className="flex-1 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 px-4 py-2.5 rounded-xl transition-all text-[11px] font-black uppercase tracking-widest flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                          <XCircle className="w-4 h-4" />
                          NO
                        </button>
                        <button
                          onClick={() => handleResolve(market.id, 'invalid')}
                          disabled={resolving === market.id}
                          className="flex-1 bg-slate-500/10 hover:bg-slate-500/20 border border-white/10 text-slate-400 px-4 py-2.5 rounded-xl transition-all text-[11px] font-black uppercase tracking-widest flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                          <AlertCircle className="w-4 h-4" />
                          VOID
                        </button>
                      </div>
                      {resolving === market.id && (
                        <div className="mt-3 flex items-center justify-center gap-2 text-[10px] font-black text-purple-400 uppercase tracking-widest">
                          <div className="w-3 h-3 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
                          Processing Returns...
                        </div>
                      )}
                    </div>
                  )}

                  {market.status === 'resolved' && market.resolved_at && (
                    <div className="mt-4 text-[10px] font-bold text-slate-600 uppercase tracking-widest flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-slate-800" />
                      Finalized {format(new Date(market.resolved_at), 'MMM dd, yyyy HH:mm')}
                    </div>
                  )}
                </div>

                <Link
                  href={`/market/${market.id}`}
                  className="group/btn flex-shrink-0 bg-white/[0.03] hover:bg-white/[0.08] border border-white/5 hover:border-white/10 text-white px-6 py-3 rounded-2xl transition-all flex items-center gap-2 text-sm font-black uppercase tracking-widest"
                >
                  <span>Analyze</span>
                  <ExternalLink className="w-4 h-4 text-purple-500 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 transition-transform" />
                </Link>
              </div>
            </div>
          ))
        )}
      </div>

      {successData && (
        <ResolutionSuccessModal
          data={successData}
          onClose={() => setSuccessData(null)}
        />
      )}
    </div>
  )
}
