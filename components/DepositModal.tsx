'use client'

import { useState } from 'react'
import { Plus, X, Copy, Check, AlertCircle, ExternalLink } from 'lucide-react'

interface DepositModalProps {
  userId: string
}

export default function DepositModal({ userId }: DepositModalProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [step, setStep] = useState<'amount' | 'payment'>('amount')
  const [amount, setAmount] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [paymentData, setPaymentData] = useState<any>(null)
  const [copied, setCopied] = useState(false)

  const handleCreatePayment = async () => {
    setError('')

    if (!amount || parseFloat(amount) <= 0) {
      setError('Please enter a valid amount')
      return
    }

    if (parseFloat(amount) < 0.1) {
      setError('Minimum deposit is $0.1')
      return
    }

    try {
      setLoading(true)

      const response = await fetch('/api/payments/create-deposit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: parseFloat(amount),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create payment')
      }

      setPaymentData(data)
      setStep('payment')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const handleCopyAddress = () => {
    if (paymentData?.pay_address) {
      navigator.clipboard.writeText(paymentData.pay_address)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const resetModal = () => {
    setStep('amount')
    setAmount('')
    setPaymentData(null)
    setError('')
    setIsOpen(false)
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="group relative w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black py-4 rounded-2xl transition-all duration-300 shadow-[0_0_20px_-5px_rgba(37,99,235,0.4)] hover:shadow-[0_0_25px_-5px_rgba(37,99,235,0.6)] flex items-center justify-center gap-2 uppercase tracking-widest text-xs overflow-hidden"
      >
        <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
        <Plus className="w-4 h-4 relative z-10" />
        <span className="relative z-10">Initialize Deposit</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-xl z-50 flex items-center justify-center p-4">
          <div className="bg-[#0d0d0f] rounded-[2.5rem] border border-white/10 max-w-md w-full max-h-[90vh] overflow-y-auto shadow-[0_0_100px_-20px_rgba(0,0,0,0.8)] relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/5 blur-[60px] rounded-full -z-10" />

            {/* Header */}
            <div className="flex items-center justify-between p-8 border-b border-white/5">
              <div>
                <h2 className="text-2xl font-black text-white uppercase tracking-tight">
                  {step === 'amount' ? 'Liquidity Inbound' : 'Transaction Protocol'}
                </h2>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">
                  {step === 'amount' ? 'Specify funding volume' : 'Awaiting confirmation'}
                </p>
              </div>
              <button
                onClick={resetModal}
                className="p-2 rounded-xl bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-8">
              {step === 'amount' ? (
                <>
                  <div className="mb-8">
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3">
                      Amount (USDT Equivalent)
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none">
                        <span className="text-blue-500 font-mono text-2xl font-black">$</span>
                      </div>
                      <input
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="0.00"
                        min="5"
                        step="0.01"
                        className="w-full bg-white/[0.02] text-white pl-12 pr-6 py-6 rounded-3xl border border-white/5 focus:border-blue-500/50 focus:bg-white/[0.04] focus:outline-none transition-all text-3xl font-mono font-black"
                        autoFocus
                      />
                    </div>
                    <div className="flex items-center justify-between mt-3 px-1">
                      <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">
                        Min: $0.10
                      </p>
                      <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">
                        Polygon Network
                      </p>
                    </div>
                  </div>

                  <div className="bg-white/[0.03] border border-white/5 rounded-3xl p-6 mb-8 group hover:border-blue-500/20 transition-colors">
                    <div className="text-[10px] font-black text-slate-500 mb-4 uppercase tracking-widest">
                      Settlement Method
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg">
                        <span className="text-white font-black text-xl">₮</span>
                      </div>
                      <div>
                        <div className="text-white font-black uppercase tracking-tight">
                          USDT (PoS)
                        </div>
                        <div className="text-[10px] font-bold text-blue-500/80 uppercase tracking-widest">
                          High Availability • Low Latency
                        </div>
                      </div>
                    </div>
                  </div>

                  {error && (
                    <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3 text-sm text-red-400 font-bold uppercase tracking-tight animate-shake">
                      <AlertCircle className="w-5 h-5 flex-shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <button
                    onClick={handleCreatePayment}
                    disabled={loading}
                    className="w-full relative group bg-white text-black hover:bg-slate-200 font-black py-5 rounded-2xl transition-all disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden shadow-[0_0_30px_rgba(255,255,255,0.1)]"
                  >
                    <div className="absolute inset-0 bg-black/5 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                    {loading ? (
                      <span className="flex items-center justify-center gap-3 relative z-10 text-xs uppercase tracking-widest">
                        <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
                        Generating Protocol...
                      </span>
                    ) : (
                      <span className="relative z-10 text-xs uppercase tracking-[0.2em]">Authorize Liquidity</span>
                    )}
                  </button>
                </>
              ) : (
                <>
                  <div className="space-y-6">
                    <div className="bg-green-500/10 border border-green-500/20 rounded-3xl p-6 mb-2">
                      <div className="flex items-center gap-3 text-green-400 font-black uppercase tracking-widest text-xs mb-2">
                        <Check className="w-5 h-5" />
                        Access Granted
                      </div>
                      <p className="text-[11px] font-bold text-slate-400 leading-relaxed uppercase tracking-wider">
                        Awaiting one-to-one transfer of tokens to the generated vault address.
                      </p>
                    </div>

                    {/* Amount to Pay */}
                    <div className="bg-white/[0.03] border border-white/5 rounded-3xl p-6 relative overflow-hidden group">
                      <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 blur-[40px] rounded-full" />
                      <div className="text-[10px] font-black text-slate-500 mb-2 uppercase tracking-widest">
                        Protocol Amount
                      </div>
                      <div className="text-3xl font-mono font-black text-white tracking-tighter">
                        {paymentData?.pay_amount.toFixed(8)} <span className="text-blue-500 text-xl">{paymentData?.pay_currency}</span>
                      </div>
                      <div className="text-[10px] font-black text-slate-600 mt-2 uppercase tracking-widest">
                        EST. VALUE: ${paymentData?.price_amount.toFixed(2)} USD
                      </div>
                    </div>

                    {/* Payment Address */}
                    <div className="bg-white/[0.03] border border-white/5 rounded-3xl p-6">
                      <div className="text-[10px] font-black text-slate-500 mb-3 uppercase tracking-widest">
                        Network Destination (Polygon)
                      </div>
                      <div className="bg-black/40 rounded-2xl p-4 mb-4 font-mono text-[13px] text-blue-400 break-all border border-white/5 shadow-inner">
                        {paymentData?.pay_address}
                      </div>
                      <button
                        onClick={handleCopyAddress}
                        className="w-full bg-white/5 hover:bg-white/10 text-white font-black py-3 rounded-2xl transition-all flex items-center justify-center gap-2 uppercase tracking-widest text-[10px] border border-white/10"
                      >
                        {copied ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Registry Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Clone Address
                          </>
                        )}
                      </button>
                    </div>

                    {/* Payment ID */}
                    <div className="flex items-center justify-between px-2">
                      <span className="text-[9px] font-black text-slate-600 uppercase tracking-[0.3em]">Protocol-ID</span>
                      <span className="text-[10px] font-mono font-black text-slate-400">
                        {paymentData?.payment_id}
                      </span>
                    </div>
                  </div>

                  <div className="bg-orange-500/5 border border-orange-500/10 rounded-3xl p-6 mt-8">
                    <div className="flex items-start gap-4">
                      <AlertCircle className="w-5 h-5 text-orange-500/60 flex-shrink-0 mt-0.5" />
                      <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider leading-relaxed">
                        <div className="font-black text-orange-500 mb-2 tracking-[0.2em]">Transmission Alert</div>
                        <ul className="space-y-1.5 opacity-80">
                          <li>• USDT on Polygon (PoS) Protocol only</li>
                          <li>• Non-matching amounts delay settlement</li>
                          <li>• Lifecycle: 24 active units (hours)</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3 mt-8">
                    <button
                      onClick={resetModal}
                      className="flex-1 bg-white/5 hover:bg-white/10 text-white font-black py-4 rounded-2xl transition-all uppercase tracking-widest text-[10px] border border-white/10"
                    >
                      Dismiss
                    </button>
                    <a
                      href={`https://polygonscan.com/address/${paymentData?.pay_address}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 bg-blue-600/10 hover:bg-blue-600/20 border border-blue-500/20 text-blue-400 font-black py-4 rounded-2xl transition-all flex items-center justify-center gap-2 uppercase tracking-widest text-[10px]"
                    >
                      Explorer
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}