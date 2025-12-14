// 'use client'

// import { Market } from '@/types'
// import { format } from 'date-fns'
// import Link from 'next/link'
// import { ExternalLink, DollarSign, TrendingUp } from 'lucide-react'

// interface MarketsListProps {
//   markets: Market[]
// }

// export default function MarketsList({ markets }: MarketsListProps) {
//   const getStatusColor = (status: string) => {
//     switch (status) {
//       case 'active':
//         return 'bg-green-500/20 text-green-400 border-green-500/30'
//       case 'closed':
//         return 'bg-orange-500/20 text-orange-400 border-orange-500/30'
//       case 'resolved':
//         return 'bg-blue-500/20 text-blue-400 border-blue-500/30'
//       default:
//         return 'bg-slate-500/20 text-slate-400 border-slate-500/30'
//     }
//   }

//   const getCategoryColor = (category: string) => {
//     switch (category) {
//       case 'School':
//         return 'bg-blue-500/20 text-blue-400'
//       case 'Politics':
//         return 'bg-red-500/20 text-red-400'
//       case 'Business':
//         return 'bg-green-500/20 text-green-400'
//       default:
//         return 'bg-purple-500/20 text-purple-400'
//     }
//   }

//   return (
//     <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
//       <div className="p-6 border-b border-slate-800">
//         <h2 className="text-xl font-bold text-white">All Markets</h2>
//         <p className="text-sm text-slate-400 mt-1">
//           Manage and monitor all prediction markets
//         </p>
//       </div>

//       <div className="divide-y divide-slate-800">
//         {markets.length === 0 ? (
//           <div className="p-8 text-center text-slate-500">
//             No markets created yet. Create your first market above!
//           </div>
//         ) : (
//           markets.map((market) => (
//             <div
//               key={market.id}
//               className="p-6 hover:bg-slate-800/50 transition"
//             >
//               <div className="flex items-start justify-between gap-4">
//                 <div className="flex-1 min-w-0">
//                   <div className="flex items-center gap-2 mb-2">
//                     <span
//                       className={`px-2 py-1 rounded text-xs font-semibold ${getCategoryColor(
//                         market.category
//                       )}`}
//                     >
//                       {market.category}
//                     </span>
//                     <span
//                       className={`px-2 py-1 rounded text-xs font-semibold border ${getStatusColor(
//                         market.status
//                       )}`}
//                     >
//                       {market.status.toUpperCase()}
//                     </span>
//                   </div>

//                   <h3 className="text-white font-semibold mb-2 line-clamp-1">
//                     {market.title}
//                   </h3>

//                   {market.description && (
//                     <p className="text-slate-400 text-sm mb-3 line-clamp-2">
//                       {market.description}
//                     </p>
//                   )}

//                   <div className="flex flex-wrap gap-4 text-sm">
//                     <div className="flex items-center gap-2 text-slate-400">
//                       <DollarSign className="w-4 h-4" />
//                       <span>Volume: ${market.total_volume.toLocaleString()}</span>
//                     </div>
//                     <div className="flex items-center gap-2 text-slate-400">
//                       <TrendingUp className="w-4 h-4" />
//                       <span>
//                         Yes: {Math.round(market.yes_price * 100)}% • No:{' '}
//                         {Math.round(market.no_price * 100)}%
//                       </span>
//                     </div>
//                     <div className="text-slate-400">
//                       Ends: {format(new Date(market.end_date), 'MMM dd, yyyy')}
//                     </div>
//                   </div>
//                 </div>

//                 <Link
//                   href={`/market/${market.id}`}
//                   className="flex-shrink-0 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/30 text-purple-400 px-4 py-2 rounded-xl transition flex items-center gap-2 text-sm font-medium"
//                 >
//                   <span>View</span>
//                   <ExternalLink className="w-4 h-4" />
//                 </Link>
//               </div>
//             </div>
//           ))
//         )}
//       </div>
//     </div>
//   )
// }



'use client'

import { Market } from '@/types'
import { format } from 'date-fns'
import Link from 'next/link'
import { ExternalLink, DollarSign, TrendingUp, CheckCircle, XCircle, AlertCircle } from 'lucide-react'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface MarketsListProps {
  markets: Market[]
}

export default function MarketsList({ markets }: MarketsListProps) {
  const [resolving, setResolving] = useState<string | null>(null)
  const [error, setError] = useState('')
  const router = useRouter()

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
    if (!confirm(`Are you sure you want to resolve this market as "${resolution.toUpperCase()}"?\n\nThis will:\n- Close the market\n- Process all payouts\n- Cannot be undone`)) {
      return
    }

    setResolving(marketId)
    setError('')

    try {
      const response = await fetch('/api/admin/resolve-market', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          market_id: marketId,
          resolution,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to resolve market')
      }

      alert(`Market resolved successfully!\n\nResolution: ${resolution.toUpperCase()}\nWinners: ${data.winners}\nTotal Payouts: $${data.total_payouts.toFixed(2)}`)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      alert(`Error: ${err instanceof Error ? err.message : 'An error occurred'}`)
    } finally {
      setResolving(null)
    }
  }

  const isExpired = (endDate: string) => {
    return new Date(endDate) < new Date()
  }

  return (
    <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
      <div className="p-6 border-b border-slate-800">
        <h2 className="text-xl font-bold text-white">All Markets</h2>
        <p className="text-sm text-slate-400 mt-1">
          Manage and monitor all prediction markets
        </p>
      </div>

      <div className="divide-y divide-slate-800">
        {markets.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            No markets created yet. Create your first market above!
          </div>
        ) : (
          markets.map((market) => (
            <div
              key={market.id}
              className="p-6 hover:bg-slate-800/50 transition"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span
                      className={`px-2 py-1 rounded text-xs font-semibold ${getCategoryColor(
                        market.category
                      )}`}
                    >
                      {market.category}
                    </span>
                    <span
                      className={`px-2 py-1 rounded text-xs font-semibold border ${getStatusColor(
                        market.status
                      )}`}
                    >
                      {market.status.toUpperCase()}
                    </span>
                    {market.status === 'resolved' && market.resolution && (
                      <span
                        className={`px-2 py-1 rounded text-xs font-semibold ${market.resolution === 'yes'
                            ? 'bg-green-500/20 text-green-400'
                            : market.resolution === 'no'
                              ? 'bg-red-500/20 text-red-400'
                              : 'bg-slate-500/20 text-slate-400'
                          }`}
                      >
                        Resolved: {market.resolution.toUpperCase()}
                      </span>
                    )}
                    {isExpired(market.end_date) && market.status === 'active' && (
                      <span className="px-2 py-1 rounded text-xs font-semibold bg-orange-500/20 text-orange-400 border border-orange-500/30">
                        EXPIRED - NEEDS RESOLUTION
                      </span>
                    )}
                  </div>

                  <h3 className="text-white font-semibold mb-2 line-clamp-1">
                    {market.title}
                  </h3>

                  {market.description && (
                    <p className="text-slate-400 text-sm mb-3 line-clamp-2">
                      {market.description}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-4 text-sm">
                    <div className="flex items-center gap-2 text-slate-400">
                      <DollarSign className="w-4 h-4" />
                      <span>Volume: ${market.total_volume.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-400">
                      <TrendingUp className="w-4 h-4" />
                      <span>
                        Yes: {Math.round(market.yes_price * 100)}% • No:{' '}
                        {Math.round(market.no_price * 100)}%
                      </span>
                    </div>
                    <div className="text-slate-400">
                      {isExpired(market.end_date) ? 'Ended' : 'Ends'}:{' '}
                      {format(new Date(market.end_date), 'MMM dd, yyyy')}
                    </div>
                  </div>

                  {/* Resolution Controls */}
                  {market.status !== 'resolved' && (isExpired(market.end_date) || market.status === 'closed') && (
                    <div className="mt-4 pt-4 border-t border-slate-700">
                      <div className="text-xs text-slate-400 mb-2">Resolve Market:</div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleResolve(market.id, 'yes')}
                          disabled={resolving === market.id}
                          className="flex-1 bg-green-500/20 hover:bg-green-500/30 border border-green-500/30 text-green-400 px-3 py-2 rounded-lg transition text-sm font-medium flex items-center justify-center gap-1 disabled:opacity-50"
                        >
                          <CheckCircle className="w-4 h-4" />
                          YES
                        </button>
                        <button
                          onClick={() => handleResolve(market.id, 'no')}
                          disabled={resolving === market.id}
                          className="flex-1 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-400 px-3 py-2 rounded-lg transition text-sm font-medium flex items-center justify-center gap-1 disabled:opacity-50"
                        >
                          <XCircle className="w-4 h-4" />
                          NO
                        </button>
                        <button
                          onClick={() => handleResolve(market.id, 'invalid')}
                          disabled={resolving === market.id}
                          className="flex-1 bg-slate-600/20 hover:bg-slate-600/30 border border-slate-600/30 text-slate-400 px-3 py-2 rounded-lg transition text-sm font-medium flex items-center justify-center gap-1 disabled:opacity-50"
                        >
                          <AlertCircle className="w-4 h-4" />
                          INVALID
                        </button>
                      </div>
                      {resolving === market.id && (
                        <div className="text-xs text-purple-400 mt-2 text-center">
                          Processing payouts...
                        </div>
                      )}
                    </div>
                  )}

                  {market.status === 'resolved' && market.resolved_at && (
                    <div className="mt-3 text-xs text-slate-500">
                      Resolved on {format(new Date(market.resolved_at), 'MMM dd, yyyy HH:mm')}
                    </div>
                  )}
                </div>

                <Link
                  href={`/market/${market.id}`}
                  className="flex-shrink-0 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/30 text-purple-400 px-4 py-2 rounded-xl transition flex items-center gap-2 text-sm font-medium"
                >
                  <span>View</span>
                  <ExternalLink className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}