// 'use client'

// import { Market } from '@/types'
// import { useState } from 'react'
// import { createClient } from '@/lib/supabase/client'
// import { useRouter } from 'next/navigation'
// import { TrendingUp, Wallet, AlertCircle } from 'lucide-react'

// interface TradingPanelProps {
//   market: Market
//   userBalance: number
//   userId: string
// }

// export default function TradingPanel({
//   market,
//   userBalance,
//   userId,
// }: TradingPanelProps) {
//   const [selectedOutcome, setSelectedOutcome] = useState<'yes' | 'no'>('yes')
//   const [amount, setAmount] = useState('')
//   const [loading, setLoading] = useState(false)
//   const [error, setError] = useState('')
//   const router = useRouter()
//   const supabase = createClient()

//   const currentPrice =
//     selectedOutcome === 'yes' ? market.yes_price : market.no_price
//   const shares = amount ? parseFloat(amount) / currentPrice : 0
//   const potentialPayout = shares
//   const potentialProfit = potentialPayout - parseFloat(amount || '0')

//   const handleTrade = async () => {
//     setError('')

//     if (!amount || parseFloat(amount) <= 0) {
//       setError('Please enter a valid amount')
//       return
//     }

//     if (parseFloat(amount) > userBalance) {
//       setError('Insufficient balance')
//       return
//     }

//     if (parseFloat(amount) < 0.1) {
//       setError('Minimum stake is $0.')
//       return
//     }

//     try {
//       setLoading(true)

//       // Call the stake API
//       const response = await fetch('/api/markets/stake', {
//         method: 'POST',
//         headers: {
//           'Content-Type': 'application/json',
//         },
//         body: JSON.stringify({
//           market_id: market.id,
//           outcome: selectedOutcome,
//           amount: parseFloat(amount),
//         }),
//       })

//       const data = await response.json()

//       if (!response.ok) {
//         throw new Error(data.error || 'Failed to place stake')
//       }

//       // Refresh the page to show updated data
//       router.refresh()
//       setAmount('')
//       alert('Stake placed successfully!')
//     } catch (err) {
//       setError(err instanceof Error ? err.message : 'An error occurred')
//     } finally {
//       setLoading(false)
//     }
//   }

//   return (
//     <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
//       <h2 className="text-xl font-bold text-white mb-6">Place Your Bet</h2>

//       {/* Outcome Selection */}
//       <div className="grid grid-cols-2 gap-3 mb-6">
//         <button
//           onClick={() => setSelectedOutcome('yes')}
//           className={`p-4 rounded-xl border-2 transition-all ${selectedOutcome === 'yes'
//             ? 'bg-purple-500/20 border-purple-500 shadow-lg shadow-purple-500/20'
//             : 'bg-slate-800/50 border-slate-700 hover:border-slate-600'
//             }`}
//         >
//           <div className="text-center">
//             <div className="text-sm font-medium text-purple-400 mb-1">Yes</div>
//             <div className="text-2xl font-bold text-white">
//               {Math.round(market.yes_price * 100)}¢
//             </div>
//             <div className="text-xs text-slate-400 mt-1">
//               {Math.round(market.yes_price * 100)}% chance
//             </div>
//           </div>
//         </button>

//         <button
//           onClick={() => setSelectedOutcome('no')}
//           className={`p-4 rounded-xl border-2 transition-all ${selectedOutcome === 'no'
//             ? 'bg-red-500/20 border-red-500 shadow-lg shadow-red-500/20'
//             : 'bg-slate-800/50 border-slate-700 hover:border-slate-600'
//             }`}
//         >
//           <div className="text-center">
//             <div className="text-sm font-medium text-red-400 mb-1">No</div>
//             <div className="text-2xl font-bold text-white">
//               {Math.round(market.no_price * 100)}¢
//             </div>
//             <div className="text-xs text-slate-400 mt-1">
//               {Math.round(market.no_price * 100)}% chance
//             </div>
//           </div>
//         </button>
//       </div>

//       {/* Amount Input */}
//       <div className="mb-6">
//         <label className="block text-sm font-medium text-slate-300 mb-2">
//           Amount (USD)
//         </label>
//         <div className="relative">
//           <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
//             <span className="text-slate-400">$</span>
//           </div>
//           <input
//             type="number"
//             value={amount}
//             onChange={(e) => setAmount(e.target.value)}
//             placeholder="0.00"
//             min="0.1"
//             step="0.01"
//             className="w-full bg-slate-800 text-white pl-8 pr-4 py-3 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none transition"
//           />
//         </div>
//         <div className="flex items-center justify-between mt-2">
//           <div className="text-xs text-slate-400 flex items-center gap-1">
//             <Wallet className="w-3 h-3" />
//             Balance: ${userBalance.toFixed(2)}
//           </div>
//           <button
//             onClick={() => setAmount(userBalance.toString())}
//             className="text-xs text-purple-400 hover:text-purple-300 transition"
//           >
//             Max
//           </button>
//         </div>
//       </div>

//       {/* Calculation Summary */}
//       {amount && parseFloat(amount) > 0 && (
//         <div className="bg-slate-800/50 rounded-xl p-4 mb-6 space-y-2">
//           <div className="flex items-center justify-between text-sm">
//             <span className="text-slate-400">Shares</span>
//             <span className="text-white font-medium">
//               {shares.toFixed(2)}
//             </span>
//           </div>
//           <div className="flex items-center justify-between text-sm">
//             <span className="text-slate-400">Avg Price</span>
//             <span className="text-white font-medium">
//               {Math.round(currentPrice * 100)}¢
//             </span>
//           </div>
//           <div className="border-t border-slate-700 pt-2 mt-2">
//             <div className="flex items-center justify-between text-sm">
//               <span className="text-slate-400">Potential Payout</span>
//               <span className="text-white font-semibold">
//                 ${potentialPayout.toFixed(2)}
//               </span>
//             </div>
//             <div className="flex items-center justify-between text-sm mt-1">
//               <span className="text-slate-400">Potential Profit</span>
//               <span
//                 className={`font-semibold ${potentialProfit > 0 ? 'text-green-400' : 'text-slate-400'
//                   }`}
//               >
//                 +${potentialProfit.toFixed(2)}
//               </span>
//             </div>
//           </div>
//         </div>
//       )}

//       {/* Error Message */}
//       {error && (
//         <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-2 text-sm text-red-400">
//           <AlertCircle className="w-4 h-4" />
//           <span>{error}</span>
//         </div>
//       )}

//       {/* Trade Button */}
//       <button
//         onClick={handleTrade}
//         disabled={loading || !amount || parseFloat(amount) <= 0}
//         className={`w-full py-4 rounded-xl font-semibold transition-all ${selectedOutcome === 'yes'
//           ? 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white shadow-lg shadow-purple-500/30'
//           : 'bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 text-white shadow-lg shadow-red-500/30'
//           } disabled:opacity-50 disabled:cursor-not-allowed`}
//       >
//         {loading ? (
//           <span className="flex items-center justify-center gap-2">
//             <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
//             Processing...
//           </span>
//         ) : (
//           `Buy ${selectedOutcome.toUpperCase()} for $${amount || '0.00'}`
//         )}
//       </button>

//       {/* Info */}
//       <div className="mt-4 p-3 bg-slate-800/30 rounded-xl">
//         <div className="flex items-start gap-2 text-xs text-slate-400">
//           <TrendingUp className="w-4 h-4 mt-0.5 flex-shrink-0" />
//           <p>
//             Prices adjust based on market activity. Your shares will be worth $1
//             each if your prediction is correct.
//           </p>
//         </div>
//       </div>
//     </div>
//   )
// }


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

export default function TradingPanel({
  market,
  userBalance,
  userId,
}: TradingPanelProps) {
  const [selectedOutcome, setSelectedOutcome] = useState<'yes' | 'no'>('yes')
  const [amount, setAmount] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()
  const supabase = createClient()

  const currentPrice =
    selectedOutcome === 'yes' ? market.yes_price : market.no_price
  const shares = amount ? parseFloat(amount) / currentPrice : 0
  const potentialPayout = shares
  const potentialProfit = potentialPayout - parseFloat(amount || '0')

  const isMarketExpired = new Date(market.end_date) < new Date()
  const isMarketResolved = market.status === 'resolved'
  const canTrade = !isMarketExpired && !isMarketResolved && market.status === 'active'

  const handleTrade = async () => {
    setError('')

    if (!amount || parseFloat(amount) <= 0) {
      setError('Please enter a valid amount')
      return
    }

    if (parseFloat(amount) > userBalance) {
      setError('Insufficient balance')
      return
    }

    if (parseFloat(amount) < 1) {
      setError('Minimum stake is $1')
      return
    }

    try {
      setLoading(true)

      // Call the stake API
      const response = await fetch('/api/markets/stake', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          market_id: market.id,
          outcome: selectedOutcome,
          amount: parseFloat(amount),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to place stake')
      }

      // Refresh the page to show updated data
      router.refresh()
      setAmount('')
      alert('Stake placed successfully!')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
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
            <div className="text-2xl font-bold text-white">
              {Math.round(market.yes_price * 100)}¢
            </div>
            <div className="text-xs text-slate-400 mt-1">
              {Math.round(market.yes_price * 100)}% chance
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
            <div className="text-2xl font-bold text-white">
              {Math.round(market.no_price * 100)}¢
            </div>
            <div className="text-xs text-slate-400 mt-1">
              {Math.round(market.no_price * 100)}% chance
            </div>
          </div>
        </button>
      </div>

      {/* Amount Input */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Amount (USD)
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <span className="text-slate-400">$</span>
          </div>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            min="1"
            step="0.01"
            className="w-full bg-slate-800 text-white pl-8 pr-4 py-3 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none transition"
          />
        </div>
        <div className="flex items-center justify-between mt-2">
          <div className="text-xs text-slate-400 flex items-center gap-1">
            <Wallet className="w-3 h-3" />
            Balance: ${userBalance.toFixed(2)}
          </div>
          <button
            onClick={() => setAmount(userBalance.toString())}
            className="text-xs text-purple-400 hover:text-purple-300 transition"
          >
            Max
          </button>
        </div>
      </div>

      {/* Calculation Summary */}
      {amount && parseFloat(amount) > 0 && (
        <div className="bg-slate-800/50 rounded-xl p-4 mb-6 space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-400">Shares</span>
            <span className="text-white font-medium">
              {shares.toFixed(2)}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-400">Avg Price</span>
            <span className="text-white font-medium">
              {Math.round(currentPrice * 100)}¢
            </span>
          </div>
          <div className="border-t border-slate-700 pt-2 mt-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-400">Potential Payout</span>
              <span className="text-white font-semibold">
                ${potentialPayout.toFixed(2)}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm mt-1">
              <span className="text-slate-400">Potential Profit</span>
              <span
                className={`font-semibold ${potentialProfit > 0 ? 'text-green-400' : 'text-slate-400'
                  }`}
              >
                +${potentialProfit.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      )}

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
        disabled={loading || !amount || parseFloat(amount) <= 0 || !canTrade}
        className={`w-full py-4 rounded-xl font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed ${selectedOutcome === 'yes'
          ? 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white shadow-lg shadow-purple-500/30'
          : 'bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 text-white shadow-lg shadow-red-500/30'
          }`}
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            Processing...
          </span>
        ) : (
          `Buy ${selectedOutcome.toUpperCase()} for $${amount || '0.00'}`
        )}
      </button>

      {/* Info */}
      <div className="mt-4 p-3 bg-slate-800/30 rounded-xl">
        <div className="flex items-start gap-2 text-xs text-slate-400">
          <TrendingUp className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <p>
            Prices adjust based on market activity. Your shares will be worth $1
            each if your prediction is correct.
          </p>
        </div>
      </div>
    </div>
  )
}