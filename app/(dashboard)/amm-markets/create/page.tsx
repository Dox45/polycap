'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, PlusCircle, Info, Calculator, Target } from 'lucide-react'
import Link from 'next/link'

export default function AmmCreateMarketPage() {
    const router = useRouter()
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        category: 'sports',
        resolution_source: '',
        closes_at: '',
        minimum_pool: '50000',
        initial_stake_amount: '5000',
        initial_stake_side: 'yes' as 'yes' | 'no'
    })

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        try {
            const res = await fetch('/api/amm/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...formData,
                    minimum_pool: Number(formData.minimum_pool),
                    initial_stake_amount: Number(formData.initial_stake_amount)
                })
            })

            const data = await res.json()
            if (!res.ok) throw new Error(data.error || 'Failed to create market')

            alert('Market created successfully!')
            router.push(`/amm-markets/${data.market.id}`)
        } catch (err: any) {
            alert(err.message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-[#0a0a0b] text-white p-6 md:p-10">
            <div className="max-w-4xl mx-auto space-y-10">

                {/* Header */}
                <div className="space-y-4">
                    <Link href="/amm-markets" className="group flex items-center gap-2 text-white/40 hover:text-white transition-colors">
                        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                        <span className="text-[10px] font-black uppercase tracking-widest">Dashboard</span>
                    </Link>
                    <div className="space-y-2">
                        <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tighter">
                            Create <span className="text-purple-500">AMM Market</span>
                        </h1>
                        <p className="text-white/40 font-medium max-w-xl">
                            Launch a tradeable prediction market. Unlike standard markets, AMM markets allow users to trade shares and exit anytime.
                        </p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">

                    {/* Left Column: Basic Info */}
                    <div className="bg-slate-900/40 backdrop-blur-3xl border border-white/10 rounded-[2.5rem] p-8 space-y-6">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 ml-1">Market Question</label>
                            <input
                                required
                                type="text"
                                placeholder="e.g. Will Bitcoin cross $100k by 2026?"
                                value={formData.title}
                                onChange={e => setFormData({ ...formData, title: e.target.value })}
                                className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 ml-1">Description</label>
                            <textarea
                                placeholder="Details about the market..."
                                value={formData.description}
                                onChange={e => setFormData({ ...formData, description: e.target.value })}
                                rows={4}
                                className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all resize-none"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 ml-1">Category</label>
                                <select
                                    value={formData.category}
                                    onChange={e => setFormData({ ...formData, category: e.target.value })}
                                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all appearance-none"
                                >
                                    <option value="sports">Sports</option>
                                    <option value="entertainment">Entertainment</option>
                                    <option value="crypto">Crypto</option>
                                    <option value="politics">Politics</option>
                                </select>
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 ml-1">Closes At</label>
                                <input
                                    required
                                    type="datetime-local"
                                    value={formData.closes_at}
                                    onChange={e => setFormData({ ...formData, closes_at: e.target.value })}
                                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 ml-1">Resolution Source (URL)</label>
                            <input
                                required
                                type="url"
                                placeholder="Official link for verification"
                                value={formData.resolution_source}
                                onChange={e => setFormData({ ...formData, resolution_source: e.target.value })}
                                className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
                            />
                        </div>
                    </div>

                    {/* Right Column: AMM Config */}
                    <div className="space-y-8">
                        <div className="bg-slate-900/40 backdrop-blur-3xl border border-white/10 rounded-[2.5rem] p-8 space-y-6">
                            <div className="flex items-center gap-3 text-purple-400">
                                <Calculator className="w-5 h-5" />
                                <h3 className="text-xs font-black uppercase tracking-[0.2em]">AMM Configuration</h3>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 ml-1">Minimum Pool Threshold (₦)</label>
                                <input
                                    type="number"
                                    value={formData.minimum_pool}
                                    onChange={e => setFormData({ ...formData, minimum_pool: e.target.value })}
                                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-xl font-black text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
                                />
                                <p className="text-[10px] text-white/20 font-medium ml-1">The market stays 'pending' until this goal is reached.</p>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 ml-1">Your Initial Stake (₦)</label>
                                <div className="grid grid-cols-2 gap-4">
                                    <input
                                        type="number"
                                        value={formData.initial_stake_amount}
                                        onChange={e => setFormData({ ...formData, initial_stake_amount: e.target.value })}
                                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-xl font-black text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
                                    />
                                    <div className="flex bg-slate-800/50 p-1 rounded-2xl h-[58px]">
                                        <button
                                            type="button"
                                            onClick={() => setFormData({ ...formData, initial_stake_side: 'yes' })}
                                            className={`flex-1 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${formData.initial_stake_side === 'yes' ? 'bg-green-500 text-white' : 'text-white/40'
                                                }`}
                                        >
                                            YES
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setFormData({ ...formData, initial_stake_side: 'no' })}
                                            className={`flex-1 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${formData.initial_stake_side === 'no' ? 'bg-red-500 text-white' : 'text-white/40'
                                                }`}
                                        >
                                            NO
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white/5 p-4 rounded-2xl flex items-start gap-3">
                                <Info className="w-4 h-4 text-white/20 mt-0.5" />
                                <p className="text-[10px] text-white/30 font-medium leading-relaxed">
                                    As the creator, you must seed the market with at least 5% of the minimum pool (₦{(Number(formData.minimum_pool) * 0.05).toLocaleString()}).
                                </p>
                            </div>
                        </div>

                        <button
                            disabled={loading}
                            className="w-full py-6 bg-gradient-to-r from-purple-600 to-blue-600 rounded-[2rem] text-sm font-black uppercase tracking-[0.3em] text-white shadow-2xl shadow-purple-500/20 transition-all hover:-translate-y-1 active:scale-95 disabled:opacity-50"
                        >
                            {loading ? 'Launching Market...' : 'Launch Tradeable Market'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
