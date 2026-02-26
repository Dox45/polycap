'use client'

import { useState, useEffect } from 'react'
import { TrendingUp, BarChart3, Info, AlertTriangle, Wallet } from 'lucide-react'
import { toast } from 'sonner'

interface AmmTradePanelProps {
    marketId: string;
    yesPrice: number;
    noPrice: number;
    userBalance?: number;
    onTradeSuccess?: () => void;
}

const NGN_USD_RATE = 1500

export default function AmmTradePanel({ marketId, yesPrice, noPrice, userBalance = 0, onTradeSuccess }: AmmTradePanelProps) {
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

            setAmount('')
            if (onTradeSuccess) onTradeSuccess()
            toast.success(`Order completed! Received ${data.shares.toFixed(2)} units.`)
        } catch (err: any) {
            toast.error(err.message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="bg-[#0a0a0b]/60 backdrop-blur-2xl rounded-[2.5rem] p-5 sm:p-8 border border-white/5 shadow-2xl relative overflow-hidden">
            <h2 className="text-2xl font-black text-white mb-8 tracking-tight">Executive Terminal</h2>

            {/* Side Selection */}
            <div className="grid grid-cols-2 gap-4 mb-8">
                <button
                    onClick={() => setSide('yes')}
                    className={`group relative p-6 rounded-[2rem] border-2 transition-all duration-500 overflow-hidden ${side === 'yes'
                        ? 'bg-purple-600/20 border-purple-500 shadow-[0_0_30px_rgba(168,85,247,0.2)]'
                        : 'bg-white/[0.02] border-white/5 hover:border-white/10'
                        }`}
                >
                    <div className="relative z-10 text-center">
                        <div className={`text-[10px] font-black uppercase tracking-[0.2em] mb-2 transition-colors duration-500 ${side === 'yes' ? 'text-purple-400' : 'text-slate-500'}`}>Target: Yes</div>
                        <div className="text-2xl font-mono font-black text-white tracking-tighter">₦{yesPrice.toFixed(2)}</div>
                    </div>
                    {side === 'yes' && (
                        <div className="absolute inset-x-0 bottom-0 h-1 bg-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.8)]" />
                    )}
                </button>

                <button
                    onClick={() => setSide('no')}
                    className={`group relative p-6 rounded-[2rem] border-2 transition-all duration-500 overflow-hidden ${side === 'no'
                        ? 'bg-red-600/20 border-red-500 shadow-[0_0_30px_rgba(239,68,68,0.2)]'
                        : 'bg-white/[0.02] border-white/5 hover:border-white/10'
                        }`}
                >
                    <div className="relative z-10 text-center">
                        <div className={`text-[10px] font-black uppercase tracking-[0.2em] mb-2 transition-colors duration-500 ${side === 'no' ? 'text-red-400' : 'text-slate-500'}`}>Target: No</div>
                        <div className="text-2xl font-mono font-black text-white tracking-tighter">₦{noPrice.toFixed(2)}</div>
                    </div>
                    {side === 'no' && (
                        <div className="absolute inset-x-0 bottom-0 h-1 bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.8)]" />
                    )}
                </button>
            </div>

            {/* Direction Selection */}
            <div className="flex bg-white/[0.03] p-1.5 rounded-2xl border border-white/5 mb-8">
                <button
                    onClick={() => setDirection('buy')}
                    className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 ${direction === 'buy' ? 'bg-white text-black shadow-lg shadow-white/10' : 'text-slate-500 hover:text-white'
                        }`}
                >
                    Establish Buy
                </button>
                <button
                    onClick={() => setDirection('sell')}
                    className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 ${direction === 'sell' ? 'bg-white text-black shadow-lg shadow-white/10' : 'text-slate-500 hover:text-white'
                        }`}
                >
                    Liquidate Sell
                </button>
            </div>

            {/* Amount Input */}
            <div className="mb-8 space-y-4">
                <div className="flex justify-between items-center px-1">
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">
                        {direction === 'buy' ? 'Liquidity Allocation (₦)' : 'Share Volume to Liquidate'}
                    </label>
                    <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-slate-500">
                        <Wallet className="w-3 h-3 text-purple-500/50" />
                        <span>${userBalance.toLocaleString()}</span>
                        <span className="text-slate-600 ml-1">(₦{(userBalance * NGN_USD_RATE).toLocaleString()})</span>
                    </div>
                </div>
                <div className="relative group">
                    <input
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="0.00"
                        className={`w-full bg-white/[0.03] border rounded-2xl px-6 py-5 text-2xl font-mono font-black text-white focus:outline-none transition-all placeholder:text-white/10 ${direction === 'buy' && Number(amount) > userBalance * NGN_USD_RATE
                            ? 'border-red-500/50 focus:border-red-500'
                            : 'border-white/5 focus:border-purple-500/50'
                            }`}
                    />
                    <div className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-600 font-black text-xs uppercase tracking-widest pointer-events-none">
                        {direction === 'buy' ? 'NGN' : 'Units'}
                    </div>
                </div>
                {direction === 'buy' && Number(amount) > userBalance * NGN_USD_RATE && (
                    <div className="flex items-center gap-2 px-1 text-[9px] font-black text-red-500 uppercase tracking-widest animate-in fade-in slide-in-from-left-2 duration-300">
                        <AlertTriangle className="w-3 h-3" />
                        Insufficient Terminal Credits (NGN Required)
                    </div>
                )}
            </div>

            {/* Live Estimate */}
            {estimate && (
                <div className="mb-8 p-6 rounded-2xl bg-white/[0.02] border border-white/5 space-y-4 animate-in fade-in slide-in-from-top-4 duration-500">
                    <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest">
                        <span className="text-slate-600">Projected Yield</span>
                        <div className="text-right">
                            <div className="text-white">{estimate.shares.toFixed(2)} Units</div>
                            {direction === 'buy' && (
                                <div className="text-blue-500/60 mt-0.5">≈ ${(Number(amount) / NGN_USD_RATE).toFixed(2)} USD</div>
                            )}
                        </div>
                    </div>
                    <div className="h-px bg-white/5" />
                    <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest transition-colors">
                        <span className="text-slate-600">Protocol Side</span>
                        <span className={side === 'yes' ? 'text-purple-400' : 'text-red-400'}>{side === 'yes' ? 'ALPHAVALUE: YES' : 'ALPHAVALUE: NO'}</span>
                    </div>
                </div>
            )}

            {/* Execute Button */}
            <button
                disabled={loading || !amount || (direction === 'buy' && Number(amount) > userBalance * NGN_USD_RATE)}
                onClick={handleTrade}
                className="group relative w-full py-5 rounded-2xl font-black text-white uppercase tracking-[0.2em] transition-all duration-500 disabled:opacity-30 disabled:grayscale disabled:cursor-not-allowed overflow-hidden shadow-2xl"
            >
                <div className={`absolute inset-0 bg-gradient-to-r ${direction === 'buy' ? 'from-purple-600 via-indigo-600 to-purple-600' : 'from-white via-slate-200 to-white'} bg-[length:200%_auto] animate-gradient-slow group-hover:bg-[length:100%_auto]`} />
                <span className={`relative z-10 flex items-center justify-center gap-2 ${direction === 'sell' ? 'text-black' : 'text-white'}`}>
                    {loading ? (
                        <div className={`w-5 h-5 border-2 rounded-full animate-spin ${direction === 'sell' ? 'border-black/30 border-t-black' : 'border-white/30 border-t-white'}`} />
                    ) : (
                        <>
                            <TrendingUp className="w-5 h-5" />
                            {direction === 'buy' ? 'Execute Buy Order' : 'Execute Sell Order'}
                        </>
                    )}
                </span>
            </button>

            {/* Protocol Info & Max Stake Explanation */}
            <div className="mt-8 space-y-4">
                <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 flex items-start gap-4">
                    <div className="p-2 rounded-lg bg-white/5 mt-0.5">
                        <Info className="w-4 h-4 text-slate-500" />
                    </div>
                    <div className="text-[9px] font-black text-slate-600 uppercase tracking-widest leading-relaxed">
                        AMM Protocol: Trades are executed against the liquidity pool. Price impact varies based on Magnitude.
                    </div>
                </div>

                <div className="p-5 rounded-2xl bg-purple-500/5 border border-purple-500/10 flex items-start gap-4">
                    <div className="p-2 rounded-lg bg-purple-500/10 mt-0.5">
                        <AlertTriangle className="w-4 h-4 text-purple-400" />
                    </div>
                    <div className="space-y-2">
                        <div className="text-[10px] font-black text-purple-400 uppercase tracking-widest">Stake Limit: 20% Caps</div>
                        <div className="text-[9px] font-bold text-slate-500 uppercase tracking-widest leading-relaxed">
                            Maximum stake per side is restricted to 20% of the pool. This prevents volatility shocks and ensures protocol stability for all participants.
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
