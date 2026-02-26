'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, X, AlertCircle, Check, Loader, Sparkles, Clock, ArrowRight, Signal, Shield, Info } from 'lucide-react'
import Tooltip from './Tooltip'

interface UserCreateMarketModalProps {
  userBalance: number
  userId: string
}

const NGN_USD_RATE = 1500

export default function UserCreateMarketModal({
  userBalance,
  userId,
}: UserCreateMarketModalProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [step, setStep] = useState<'info' | 'timing' | 'side' | 'payment' | 'review'>('info')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showSuccess, setShowSuccess] = useState(false)
  const [paymentCompleted, setPaymentCompleted] = useState(false)
  const router = useRouter()

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    school: '',
    category: 'School' as 'School' | 'Politics' | 'Business' | 'Entertainment' | 'Sports',
    open_time: '',
    close_time: '',
    resolution_time: '',
    resolution_criteria: '',
    base_unit: 1000,
    creator_stake: 5000,
    min_pool: 10000,
    platformFee: 10,
    creator_side: 'yes' as 'yes' | 'no'
  })

  // Success Modal Component
  const UserCreateMarketSuccessModal = ({ title, onClose }: { title: string; onClose: () => void }) => {
    return (
      <div className="fixed inset-0 z-[110] flex items-center justify-center p-0 md:p-4">
        <div className="absolute inset-0 bg-black/95 animate-in fade-in duration-500" />

        <div className="relative w-full max-w-xl h-full md:h-auto bg-[#0a0a0b] md:rounded-[2.5rem] border-y md:border border-white/10 shadow-[0_0_100px_-20px_rgba(0,0,0,0.8)] overflow-hidden animate-in zoom-in-95 duration-300">
          <div className="p-8 md:p-12 flex flex-col items-center text-center h-full justify-center">
            <div className="relative mb-10 group">
              <div className="relative w-24 h-24 bg-purple-600/10 border border-purple-500/20 rounded-3xl flex items-center justify-center shadow-inner">
                <Sparkles className="w-12 h-12 text-purple-400" />
              </div>
              <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-green-500 rounded-2xl flex items-center justify-center border-4 border-[#0a0a0b] shadow-lg">
                <Check className="w-4 h-4 text-white" />
              </div>
            </div>

            <h3 className="text-4xl font-black text-white mb-4 uppercase tracking-tighter">Order Success</h3>
            <p className="text-slate-500 mb-10 px-4 text-sm font-bold uppercase tracking-wider leading-relaxed">
              Domain Link Established. Final market review has been triggered for the following registry entry.
            </p>

            <div className="w-full bg-[#111114] border border-white/5 rounded-3xl p-8 text-left relative overflow-hidden group mb-10">
              <div className="absolute top-0 right-0 p-6">
                <div className="flex items-center gap-2 px-3 py-1 bg-orange-500/10 border border-orange-500/20 rounded-full">
                  <div className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
                  <span className="text-[10px] font-black text-orange-400 uppercase tracking-widest">Awaiting Signal</span>
                </div>
              </div>

              <div className="text-purple-400 text-[10px] font-black uppercase tracking-[0.3em] mb-3">
                {formData.category} // Registry 0xAF4
              </div>
              <h4 className="text-2xl font-black text-white mb-1 leading-tight tracking-tight pr-24 line-clamp-2">
                {title}
              </h4>
            </div>

            <button
              onClick={onClose}
              className="w-full py-5 bg-white text-black hover:bg-slate-100 font-black uppercase tracking-[0.2em] rounded-2xl transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] shadow-[0_0_40px_-10px_rgba(255,255,255,0.2)] flex items-center justify-center gap-3"
            >
              Confirm Entry
              <ArrowRight className="w-5 h-5" />
            </button>

            <div className="mt-8 text-[9px] font-black text-slate-700 uppercase tracking-[0.3em]">
              PolyCap Deployment Protocol Alpha 1.0
            </div>
          </div>
        </div>
      </div>
    )
  }

  const usdStakeRequired = formData.creator_stake / NGN_USD_RATE
  const hasEnoughBalance = userBalance >= usdStakeRequired

  const handleNext = () => {
    setError('')
    if (step === 'info') {
      if (!formData.title.trim() || formData.title.length < 10) { setError('Title must be ≥ 10 chars'); return; }
      if (!formData.description.trim() || formData.description.length < 20) { setError('Description must be ≥ 20 chars'); return; }
      if (formData.school.length > 10) { setError('Campus ID too long'); return; }
      setStep('timing')
    } else if (step === 'timing') {
      const now = new Date()
      const open = new Date(formData.open_time)
      const close = new Date(formData.close_time)
      const res = new Date(formData.resolution_time)
      if (!formData.open_time || open < now) { setError('Open time must be future'); return; }
      if (!formData.close_time || close <= open) { setError('Close must be after open'); return; }
      if (!formData.resolution_time || res <= close) { setError('Resolution must be after close'); return; }
      setStep('side')
    } else if (step === 'side') {
      if (formData.base_unit < 100) { setError('Min base unit ₦100'); return; }
      if (formData.creator_stake < 2000) { setError('Min buy amount ₦2,000'); return; }
      if (formData.creator_stake % formData.base_unit !== 0) { setError('Amount must be multiple of base unit'); return; }
      if (formData.min_pool < formData.creator_stake) { setError('Min pool ≥ Buy Amount'); return; }
      setStep('payment')
    }
  }

  const handleCreateMarket = async () => {
    setError('')
    if (!paymentCompleted) { setError('Please confirm payment first'); return; }
    try {
      setLoading(true)

      // Convert datetime-local values to ISO strings with timezone
      // datetime-local gives us "2026-01-07T15:00" without timezone
      // We need to convert this to proper ISO with timezone: "2026-01-07T15:00:00+01:00"
      const convertToISO = (datetimeLocal: string) => {
        if (!datetimeLocal) return datetimeLocal
        // Create a Date object from the local datetime string
        const date = new Date(datetimeLocal)
        // Return ISO string which includes timezone offset
        return date.toISOString()
      }

      const payload = {
        ...formData,
        open_time: convertToISO(formData.open_time),
        close_time: convertToISO(formData.close_time),
        resolution_time: convertToISO(formData.resolution_time),
      }

      console.log('[UserCreateMarket] Sending payload:', {
        original_times: {
          open: formData.open_time,
          close: formData.close_time,
          resolution: formData.resolution_time
        },
        converted_times: {
          open: payload.open_time,
          close: payload.close_time,
          resolution: payload.resolution_time
        }
      })

      const response = await fetch('/api/user/create-market', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Failed to create market')
      setShowSuccess(true)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const resetModal = () => {
    setStep('info')
    setPaymentCompleted(false)
    setFormData({
      title: '',
      description: '',
      school: '',
      category: 'School',
      open_time: '',
      close_time: '',
      resolution_time: '',
      resolution_criteria: '',
      base_unit: 1000,
      creator_stake: 5000,
      min_pool: 10000,
      platformFee: 10,
      creator_side: 'yes'
    })
    setError('')
    setIsOpen(false)
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="w-full group relative inline-flex items-center justify-center gap-3 bg-white text-black font-black uppercase tracking-widest px-8 py-5 rounded-2xl transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] shadow-[0_0_40px_-10px_rgba(255,255,255,0.3)] overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-600 opacity-0 group-hover:opacity-10 transition-opacity" />
        <Plus className="w-5 h-5" />
        <span>Deploy Market</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-0 md:p-4">
          <div
            className="absolute inset-0 bg-black/95 animate-in fade-in duration-500"
            onClick={resetModal}
          />

          <div className="relative w-full max-w-2xl h-full md:h-auto max-h-screen md:max-h-[90vh] bg-[#0a0a0b] md:rounded-[2.5rem] border-y md:border border-white/10 shadow-2xl animate-in zoom-in-95 duration-300 flex flex-col overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-8 border-b border-white/5 relative z-10 shrink-0">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-purple-500/10 border border-purple-500/20 rounded-2xl flex items-center justify-center shadow-inner">
                  <Signal className="w-6 h-6 text-purple-400" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-white uppercase tracking-tight">
                    {step === 'info' && '1. Registry Parameters'}
                    {step === 'timing' && '2. Temporal Constraints'}
                    {step === 'side' && '3. Market Positioning'}
                    {step === 'payment' && '4. Protocol Initialization'}
                    {step === 'review' && 'Final Verification'}
                  </h2>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                      PolyCap Registry • v1.0.4
                    </div>
                    {step === 'payment' && (
                      <div className="flex items-center gap-2">
                        <div className="w-1 h-1 rounded-full bg-slate-700" />
                        <div className="text-[10px] font-black text-blue-500 uppercase tracking-widest">
                          CREATION: FREE
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <button
                onClick={resetModal}
                className="p-2 rounded-xl bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 transition-all font-black text-xs uppercase"
              >
                ESC
              </button>
            </div>

            {/* Content Area */}
            <div className="p-8 overflow-y-auto custom-scrollbar relative z-10 flex-1">
              {step === 'info' && (
                <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
                  <div className="space-y-6">
                    <div>
                      <label className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-2 px-1 flex items-center gap-2">
                        Registry Title <span className="text-purple-500">*</span>
                        <Tooltip content="The main question for the prediction market. Should be a clear Yes/No question.">
                          <Info className="w-3 h-3 text-slate-500 hover:text-slate-300 cursor-help" />
                        </Tooltip>
                      </label>
                      <input
                        type="text"
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        placeholder="e.g., WILL SOLANA EXCEED $500 BY Q4?"
                        maxLength={100}
                        className="w-full bg-[#111114] text-white px-6 py-4 rounded-2xl border border-white/5 focus:border-purple-500/50 focus:bg-[#1a1a1e] focus:outline-none transition-all font-bold placeholder:text-slate-700"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-2 px-1 flex items-center gap-2">
                          Classification <span className="text-purple-500">*</span>
                          <Tooltip content="Select the category that best fits your market to help users find it.">
                            <Info className="w-3 h-3 text-slate-500 hover:text-slate-300 cursor-help" />
                          </Tooltip>
                        </label>
                        <select
                          value={formData.category}
                          onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                          className="w-full bg-[#111114] text-white px-6 py-4 rounded-2xl border border-white/5 focus:border-purple-500/50 focus:bg-[#1a1a1e] focus:outline-none transition-all font-black uppercase tracking-wider appearance-none cursor-pointer"
                        >
                          <option value="School">School</option>
                          <option value="Politics">Politics</option>
                          <option value="Business">Business</option>
                          <option value="Entertainment">Entertainment</option>
                          <option value="Sports">Sports</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-2 px-1 flex items-center gap-2">
                          Domain ID <span className="text-purple-500">*</span>
                          <Tooltip content="The initials or short name of the school/org this market relates to.">
                            <Info className="w-3 h-3 text-slate-500 hover:text-slate-300 cursor-help" />
                          </Tooltip>
                        </label>
                        <input
                          type="text"
                          value={formData.school}
                          onChange={(e) => setFormData({ ...formData, school: e.target.value })}
                          placeholder="UNILAG, UI, etc."
                          maxLength={10}
                          className="w-full bg-[#111114] text-white px-6 py-4 rounded-2xl border border-white/5 focus:border-purple-500/50 focus:bg-[#1a1a1e] focus:outline-none transition-all font-mono font-black placeholder:text-slate-700"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-2 px-1 flex items-center gap-2">
                        Deployment Brief <span className="text-purple-500">*</span>
                        <Tooltip content="Provide detailed context, resolution source, and specific criteria.">
                          <Info className="w-3 h-3 text-slate-500 hover:text-slate-300 cursor-help" />
                        </Tooltip>
                      </label>
                      <textarea
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder="DEFINE THE CORE PREDICTION PARAMETERS..."
                        rows={3}
                        className="w-full bg-[#111114] text-white px-6 py-4 rounded-2xl border border-white/5 focus:border-purple-500/50 focus:bg-[#1a1a1e] focus:outline-none transition-all font-bold placeholder:text-slate-700 resize-none leading-relaxed"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-2 px-1 flex items-center gap-2">
                        Resolution Protocol <span className="text-purple-500">*</span>
                        <Tooltip content="Explain exactly how the market will be finalized and what data points will be used.">
                          <Info className="w-3 h-3 text-slate-500 hover:text-slate-300 cursor-help" />
                        </Tooltip>
                      </label>
                      <textarea
                        value={formData.resolution_criteria}
                        onChange={(e) => setFormData({ ...formData, resolution_criteria: e.target.value })}
                        placeholder="HOW WILL THIS MARKET FINALIZE? SOURCES? DATA POINTS?"
                        rows={3}
                        className="w-full bg-[#111114] text-white px-6 py-4 rounded-2xl border border-white/5 focus:border-purple-500/50 focus:bg-[#1a1a1e] focus:outline-none transition-all font-bold placeholder:text-slate-700 resize-none leading-relaxed"
                      />
                    </div>

                  </div>
                </div>
              )}

              {step === 'timing' && (
                <div className="space-y-8 animate-in slide-in-from-right-4 duration-500">
                  <div className="space-y-6">
                    <div>
                      <label className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-2 px-1 flex items-center gap-2">
                        Betting Window Opens <span className="text-purple-500">*</span>
                        <Tooltip content="When users can start placing bets.">
                          <Info className="w-3 h-3 text-slate-500 hover:text-slate-300 cursor-help" />
                        </Tooltip>
                      </label>
                      <input
                        type="datetime-local"
                        value={formData.open_time}
                        onChange={(e) => setFormData({ ...formData, open_time: e.target.value })}
                        className="w-full bg-[#111114] text-white px-6 py-4 rounded-2xl border border-white/5 focus:border-purple-500/50 focus:bg-[#1a1a1e] focus:outline-none transition-all font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-2 px-1 flex items-center gap-2">
                        Betting Window Closes <span className="text-purple-500">*</span>
                        <Tooltip content="When trading stops. No new bets accepted after this time.">
                          <Info className="w-3 h-3 text-slate-500 hover:text-slate-300 cursor-help" />
                        </Tooltip>
                      </label>
                      <input
                        type="datetime-local"
                        value={formData.close_time}
                        onChange={(e) => setFormData({ ...formData, close_time: e.target.value })}
                        className="w-full bg-[#111114] text-white px-6 py-4 rounded-2xl border border-white/5 focus:border-purple-500/50 focus:bg-[#1a1a1e] focus:outline-none transition-all font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-2 px-1 flex items-center gap-2">
                        Event Resolution Target <span className="text-purple-500">*</span>
                        <Tooltip content="The expected date when the outcome will be known and the market resolved.">
                          <Info className="w-3 h-3 text-slate-500 hover:text-slate-300 cursor-help" />
                        </Tooltip>
                      </label>
                      <input
                        type="datetime-local"
                        value={formData.resolution_time}
                        onChange={(e) => setFormData({ ...formData, resolution_time: e.target.value })}
                        className="w-full bg-[#111114] text-white px-6 py-4 rounded-2xl border border-white/5 focus:border-purple-500/50 focus:bg-[#1a1a1e] focus:outline-none transition-all font-mono font-bold"
                      />
                    </div>
                  </div>
                  <div className="bg-[#0a1120] border border-blue-500/10 rounded-[1.5rem] p-6">
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider leading-relaxed">
                      <span className="text-white font-black block mb-1">Temporal Lock Protocol</span>
                      Markets must follow the linear timeline: Open → Close → Resolve. Overlapping windows will trigger a protocol rejection.
                    </p>
                  </div>
                </div>
              )}

              {step === 'side' && (
                <div>
                  <div className="space-y-8 animate-in slide-in-from-right-4 duration-500">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-2 px-1 flex items-center gap-2">
                          Base Unit (₦) <span className="text-purple-500">*</span>
                          <Tooltip content="The price of a single share/unit in the market.">
                            <Info className="w-3 h-3 text-slate-500 hover:text-slate-300 cursor-help" />
                          </Tooltip>
                        </label>
                        <input
                          type="number"
                          value={formData.base_unit}
                          onChange={(e) => setFormData({ ...formData, base_unit: Number(e.target.value) })}
                          className="w-full bg-[#111114] text-white px-6 py-4 rounded-2xl border border-white/5 focus:border-purple-500/50 transition-all font-mono font-black"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-2 px-1 flex items-center gap-2">
                          Min Pool Requirement (₦)
                          <Tooltip content="The minimum total liquidity required for the market to go live.">
                            <Info className="w-3 h-3 text-slate-500 hover:text-slate-300 cursor-help" />
                          </Tooltip>
                        </label>
                        <input
                          type="number"
                          value={formData.min_pool}
                          onChange={(e) => setFormData({ ...formData, min_pool: Number(e.target.value) })}
                          className="w-full bg-[#111114] text-white px-6 py-4 rounded-2xl border border-white/5 focus:border-purple-500/50 transition-all font-mono font-black"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-4 px-1">
                        Choose Your Position <span className="text-purple-500">*</span>
                      </label>
                      <div className="grid grid-cols-2 gap-4">
                        <button
                          onClick={() => setFormData({ ...formData, creator_side: 'yes' })}
                          className={`py-6 rounded-2xl border-2 transition-all font-black uppercase tracking-widest ${formData.creator_side === 'yes'
                            ? 'bg-green-500/10 border-green-500 text-green-400'
                            : 'bg-[#111114] border-white/5 text-slate-500 hover:border-white/10'
                            }`}
                        >
                          YES SIDE
                        </button>
                        <button
                          onClick={() => setFormData({ ...formData, creator_side: 'no' })}
                          className={`py-6 rounded-2xl border-2 transition-all font-black uppercase tracking-widest ${formData.creator_side === 'no'
                            ? 'bg-red-500/10 border-red-500 text-red-400'
                            : 'bg-[#111114] border-white/5 text-slate-500 hover:border-white/10'
                            }`}
                        >
                          NO SIDE
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-2 px-1 flex items-center gap-2">
                        Initial Buy Amount (₦) <span className="text-purple-500">*</span>
                        <Tooltip content="Your initial investment in the market outcome you chose.">
                          <Info className="w-3 h-3 text-slate-500 hover:text-slate-300 cursor-help" />
                        </Tooltip>
                      </label>
                      <input
                        type="number"
                        step={formData.base_unit}
                        value={formData.creator_stake}
                        onChange={(e) => setFormData({ ...formData, creator_stake: Number(e.target.value) })}
                        className="w-full bg-[#111114] text-white px-6 py-4 rounded-2xl border border-white/5 focus:border-purple-500/50 transition-all font-mono font-black"
                      />
                      <div className="text-[9px] font-bold text-slate-600 mt-2 uppercase tracking-widest text-right">
                        Yield: {formData.creator_stake / formData.base_unit} Units
                      </div>
                    </div>
                  </div>

                  <div className="bg-[#0a1120] border border-blue-500/10 rounded-[1.5rem] p-6">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 bg-blue-500/10 border border-blue-500/20 rounded-xl flex items-center justify-center shrink-0">
                        <AlertCircle className="w-5 h-5 text-blue-400" />
                      </div>
                      <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider leading-relaxed">
                        <span className="text-white font-black block mb-1">Standard Validation Guidelines</span>
                        Universes must be verifiable, non-ambiguous, and active for a minimum of 7 cycles (168h).
                      </div>
                    </div>
                  </div>

                  {error && (
                    <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3 text-xs font-bold text-red-400 animate-shake">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span className="uppercase tracking-widest">{error}</span>
                    </div>
                  )}
                </div>
              )}

              {step === 'payment' && (
                <div className="space-y-8 animate-in slide-in-from-right-4 duration-500">
                  <div className="bg-[#111114] border border-white/5 rounded-3xl p-8 relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Initial Order Value (converted)</span>
                        <span className="text-3xl font-mono font-black text-white tracking-tighter">
                          ${usdStakeRequired.toFixed(2)}
                        </span>
                      </div>
                      <div className="text-[10px] font-bold text-slate-600 uppercase tracking-widest mt-1">
                        Equivalent to ₦{formData.creator_stake.toLocaleString()} • Rate: 1500:1
                      </div>
                      <div className="h-px bg-white/5" />
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Available Balance</span>
                        <div className="text-right">
                          <div className={`text-xl font-mono font-bold ${hasEnoughBalance ? 'text-green-400' : 'text-red-400'}`}>
                            ${userBalance.toFixed(2)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {!hasEnoughBalance && (
                    <div className="bg-red-500/5 border border-red-500/10 rounded-2xl p-6">
                      <p className="text-[10px] text-red-400/80 font-bold uppercase tracking-wider leading-relaxed">
                        <span className="text-red-500 font-black block mb-1">Liquidity Fault</span>
                        You require an additional ${(usdStakeRequired - userBalance).toFixed(2)} USD to initialize this protocol link.
                      </p>
                    </div>
                  )}

                  <div className="bg-[#0a0a0b] rounded-2xl p-6 border border-white/5">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center shrink-0">
                        <Shield className="w-5 h-5 text-slate-400" />
                      </div>
                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider leading-relaxed">
                        Fees facilitate network security and high-signal market curation. Final settlement occurs upon deployment.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {step === 'review' && (
                <div className="space-y-8 animate-in slide-in-from-right-4 duration-500">
                  <div className="bg-[#081a0f] border border-green-500/10 rounded-[1.5rem] p-6">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-green-500 border border-green-400/30 rounded-xl flex items-center justify-center shrink-0">
                        <Check className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <div className="text-sm font-black text-green-400 uppercase tracking-tight">Settlement Authorized</div>
                        <div className="text-[9px] font-black text-green-500/60 uppercase tracking-[0.2em]">
                          LOCKED: ${usdStakeRequired.toFixed(2)} USD
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    <div className="bg-[#111114] border border-white/5 rounded-2xl p-6">
                      <div className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-2">Protocol Header</div>
                      <div className="text-white font-bold leading-tight">{formData.title}</div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-[#111114] border border-white/5 rounded-2xl p-6">
                        <div className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-2">Namespace / Side</div>
                        <div className="text-white font-black uppercase tracking-wider">{formData.category} / {formData.creator_side}</div>
                      </div>
                      <div className="bg-[#111114] border border-white/5 rounded-2xl p-6">
                        <div className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-2">Resolution Cycle</div>
                        <div className="text-white font-mono font-bold">
                          {new Date(formData.resolution_time).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                        </div>
                      </div>
                    </div>
                    <div className="bg-[#111114] border border-white/5 rounded-2xl p-6">
                      <div className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-2">Unit Positioning</div>
                      <div className="text-white font-mono font-bold italic">
                        ₦{formData.creator_stake.toLocaleString()} (@ {formData.base_unit} per unit)
                      </div>
                    </div>
                  </div>

                  <div className="bg-[#0a1120] border border-blue-500/10 rounded-2xl p-6">
                    <div className="flex items-start gap-4">
                      <AlertCircle className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider leading-relaxed">
                        Submission will trigger manual archival review. Markets typically become active within 60-120 minutes of deployment.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Fixed Footer */}
            <div className="p-8 border-t border-white/5 bg-[#0a0a0b] shrink-0 relative z-20">
              {step === 'info' && (
                <div className="flex gap-4 animate-in fade-in duration-300">
                  <button
                    onClick={resetModal}
                    className="flex-1 px-8 py-4 rounded-2xl bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 transition-all font-black text-xs uppercase tracking-widest"
                  >
                    Abort
                  </button>
                  <button
                    onClick={handleNext}
                    className="flex-2 bg-white text-black font-black uppercase tracking-widest px-8 py-4 rounded-2xl transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] shadow-[0_0_20px_rgba(255,255,255,0.1)] flex items-center justify-center gap-2"
                  >
                    Initialize Link
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {step === 'timing' && (
                <div className="flex gap-4 animate-in fade-in duration-300">
                  <button
                    onClick={() => setStep('info')}
                    className="flex-1 px-8 py-4 rounded-2xl bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 transition-all font-black text-xs uppercase tracking-widest"
                  >
                    Previous
                  </button>
                  <button
                    onClick={handleNext}
                    className="flex-2 bg-white text-black font-black uppercase tracking-widest px-8 py-4 rounded-2xl transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] shadow-[0_0_20px_rgba(255,255,255,0.1)] flex items-center justify-center gap-2"
                  >
                    Set Timeline
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {step === 'side' && (
                <div className="flex gap-4 animate-in fade-in duration-300">
                  <button
                    onClick={() => setStep('timing')}
                    className="flex-1 px-8 py-4 rounded-2xl bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 transition-all font-black text-xs uppercase tracking-widest"
                  >
                    Previous
                  </button>
                  <button
                    onClick={handleNext}
                    className="flex-2 bg-white text-black font-black uppercase tracking-widest px-8 py-4 rounded-2xl transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] shadow-[0_0_20px_rgba(255,255,255,0.1)] flex items-center justify-center gap-2"
                  >
                    Confirm Order
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {step === 'payment' && (
                <div className="flex gap-4 animate-in fade-in duration-300">
                  <button
                    onClick={() => setStep('side')}
                    className="flex-1 px-8 py-4 rounded-2xl bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 transition-all font-black text-xs uppercase tracking-widest"
                  >
                    Step Back
                  </button>
                  <button
                    onClick={() => {
                      if (hasEnoughBalance) {
                        setPaymentCompleted(true)
                        setStep('review')
                      }
                    }}
                    disabled={!hasEnoughBalance}
                    className="flex-2 bg-white text-black font-black uppercase tracking-widest px-8 py-4 rounded-2xl transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-20 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    Verify Settlement
                  </button>
                </div>
              )}

              {step === 'review' && (
                <div className="flex gap-4 animate-in fade-in duration-300">
                  <button
                    onClick={() => setStep('info')}
                    className="flex-1 px-8 py-4 rounded-2xl bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 transition-all font-black text-xs uppercase tracking-widest"
                    disabled={loading}
                  >
                    Edit
                  </button>
                  <button
                    onClick={handleCreateMarket}
                    disabled={loading}
                    className="flex-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-black uppercase tracking-widest px-8 py-4 rounded-2xl transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 shadow-[0_0_30px_rgba(147,51,234,0.3)]"
                  >
                    {loading ? (
                      <>
                        <Loader className="w-5 h-5 animate-spin" />
                        ARCHIVING...
                      </>
                    ) : (
                      <>
                        <Check className="w-5 h-5" />
                        Deploy Protocol
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showSuccess && (
        <UserCreateMarketSuccessModal
          title={formData.title}
          onClose={() => {
            setShowSuccess(false)
            resetModal()
          }}
        />
      )}
    </>
  )
}
