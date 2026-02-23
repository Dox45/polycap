'use client'

import { useState, useEffect } from 'react'
import { TrendingUp, BarChart3, Info, AlertTriangle } from 'lucide-react'
import { sonner } from 'sonner' // Assuming sonner is available based on package.json

interface AmmTradePanelProps {
    marketId: string;
    yesPrice: number;
    noPrice: number;
    onTradeSuccess?: () => void;
}

export default function AmmTradePanel({ marketId, yesPrice, noPrice, onTradeSuccess }: AmmTradePanelProps) {
    const [side, setSide] = useState<'yes' | 'no'>('yes')
    const [direction, setDirection] = useState<'buy' | 'sell'>('buy')
    const [amount, setAmount] = useState<string>('')
    const [loading, setLoading] = useState(false)
    const [estimate, setEstimate] = useState<{ shares: number; priceImpact: number } | null>(null)

    // Simulation logic for trade estimate
    useEffect(() => {
        if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
            setEstimate(null)
            return
        }

        // In a real app, we might call an API for a quote. 
        // For now, we'll just show the user's input as an estimate.
        // Real calculation happens on the server.
        const numAmount = Number(amount)
        const currentPrice = side === 'yes' ? yesPrice : noPrice
        const estimatedShares = direction === 'buy' ? numAmount / currentPrice : numAmount

        setEstimate({
            shares: estimatedShares,
            priceImpact: 0 // Will be calculated by server
        })
    }, [amount, side, direction, yesPrice, noPrice])

    const handleTrade = async () => {
        if (!amount || isNaN(Number(amount))) return

        setLoading(true)
        try {
            const res = await fetch(`/api/amm/${marketId}/trade`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    side,
                    direction,
                    amount_naira: direction === 'buy' ? Number(amount) : undefined,
                    shares: direction === 'sell' ? Number(amount) : undefined
                })
            })

            const data = await res.json()
            if (!res.ok) throw new Error(data.error || 'Trade failed')

            // success!
            setAmount('')
            if (onTradeSuccess) onTradeSuccess()
            alert(`Trade successful! Received ${data.shares.toFixed(2)} shares.`)
        } catch (err: any) {
            alert(err.message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="bg-slate-900/50 backdrop-blur-xl border border-white/10 rounded-3xl p-6 flex flex-col gap-6">
            <div className="flex bg-slate-800/50 p-1 rounded-2xl">
                <button
                    onClick={() => setSide('yes')}
                    className={`flex-1 py-3 rounded-xl font-bold uppercase tracking-wider transition-all ${side === 'yes' ? 'bg-green-500 text-white shadow-lg' : 'text-slate-400 hover:text-white'
                        }`}
                >
                    YES ₦{yesPrice.toFixed(1)}
                </button>
                <button
                    onClick={() => setSide('no')}
                    className={`flex-1 py-3 rounded-xl font-bold uppercase tracking-wider transition-all ${side === 'no' ? 'bg-red-500 text-white shadow-lg' : 'text-slate-400 hover:text-white'
                        }`}
                >
                    NO ₦{noPrice.toFixed(1)}
                </button>
            </div>

            <div className="flex gap-2">
                <button
                    onClick={() => setDirection('buy')}
                    className={`flex-1 py-2 rounded-xl text-xs font-black uppercase tracking-widest border transition-all ${direction === 'buy' ? 'bg-white text-black border-white' : 'text-white/40 border-white/10 hover:border-white/20'
                        }`}
                >
                    Buy
                </button>
                <button
                    onClick={() => setDirection('sell')}
                    className={`flex-1 py-2 rounded-xl text-xs font-black uppercase tracking-widest border transition-all ${direction === 'sell' ? 'bg-white text-black border-white' : 'text-white/40 border-white/10 hover:border-white/20'
                        }`}
                >
                    Sell
                </button>
            </div>

            <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 ml-1">
                    {direction === 'buy' ? 'Amount (₦)' : 'Shares to Sell'}
                </label>
                <div className="relative">
                    <input
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="0.00"
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-xl font-bold text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
                    />
                    <div className="absolute right-5 top-1/2 -translate-y-1/2 text-white/20 font-black">
                        {direction === 'buy' ? '₦' : 'SHARES'}
                    </div>
                </div>
            </div>

            {estimate && (
                <div className="bg-white/5 rounded-2xl p-4 space-y-3 animate-in fade-in slide-in-from-top-4 duration-300">
                    <div className="flex justify-between items-center text-sm">
                        <span className="text-white/40">You receive</span>
                        <span className="font-bold text-white">{estimate.shares.toFixed(2)} shares</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                        <span className="text-white/40">Potential return</span>
                        <span className="font-bold text-green-400">₦{(estimate.shares * 100).toFixed(0)}</span>
                    </div>
                    {estimate.priceImpact > 5 && (
                        <div className="flex items-center gap-2 text-yellow-400 text-[10px] font-bold uppercase">
                            <AlertTriangle className="w-3 h-3" />
                            High Price Impact: {estimate.priceImpact.toFixed(1)}%
                        </div>
                    )}
                </div>
            )}

            <button
                disabled={loading || !amount}
                onClick={handleTrade}
                className={`w-full py-5 rounded-2xl font-black uppercase tracking-[0.2em] transition-all shadow-xl hover:-translate-y-0.5 active:translate-y-0 ${direction === 'buy'
                        ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white'
                        : 'bg-white text-black'
                    } disabled:opacity-50 disabled:translate-y-0`}
            >
                {loading ? 'Processing...' : `${direction} ${side} shares`}
            </button>

            <div className="flex items-center gap-2 text-[10px] text-white/30 font-medium">
                <Info className="w-3 h-3" />
                Liquidity is provided by the AMM pool.
            </div>
        </div>
    )
}
