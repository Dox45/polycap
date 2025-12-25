'use client'

import { useState } from 'react'
import { Plus, X, ArrowLeft, AlertCircle, Check } from 'lucide-react'

interface WithdrawModalProps {
  balance: number
  userId: string
}

export default function WithdrawModal({ balance, userId }: WithdrawModalProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [step, setStep] = useState<'amount' | 'confirm'>('amount')
  const [amount, setAmount] = useState('')
  const [walletAddress, setWalletAddress] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [successData, setSuccessData] = useState<any>(null)

  const handleCreateWithdrawal = async () => {
    setError('')

    if (!amount || parseFloat(amount) <= 0) {
      setError('Please enter a valid amount')
      return
    }

    if (parseFloat(amount) > balance) {
      setError('Insufficient balance')
      return
    }

    if (!walletAddress) {
      setError('Please enter your wallet address')
      return
    }

    try {
      setLoading(true)

      const response = await fetch('/api/payments/withdraw-funds', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: parseFloat(amount),
          wallet_address: walletAddress,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to process withdrawal')
      }

      setSuccessData(data)
      setStep('confirm')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const resetModal = () => {
    setStep('amount')
    setAmount('')
    setWalletAddress('')
    setError('')
    setSuccessData(null)
    setIsOpen(false)
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="group relative w-full bg-white text-black hover:bg-slate-200 font-black py-4 rounded-2xl transition-all duration-300 shadow-[0_0_20px_rgba(255,255,255,0.05)] hover:shadow-[0_0_25px_rgba(255,255,255,0.1)] flex items-center justify-center gap-2 uppercase tracking-widest text-xs overflow-hidden"
      >
        <div className="absolute inset-0 bg-black/5 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
        <ArrowLeft className="w-4 h-4 relative z-10 rotate-180" />
        <span className="relative z-10">Authorize Withdrawal</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-xl z-50 flex items-center justify-center p-4">
          <div className="bg-[#0d0d0f] rounded-[2.5rem] border border-white/10 max-w-md w-full max-h-[90vh] overflow-y-auto shadow-[0_0_100px_-20px_rgba(0,0,0,0.8)] relative">
            <div className="absolute top-0 left-0 w-32 h-32 bg-purple-600/5 blur-[60px] rounded-full -z-10" />

            {/* Header */}
            <div className="flex items-center justify-between p-8 border-b border-white/5">
              <div>
                <h2 className="text-2xl font-black text-white uppercase tracking-tight">
                  {step === 'amount' ? 'Liquidity Outbound' : 'Request Processed'}
                </h2>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">
                  {step === 'amount' ? 'Configure withdrawal volume' : 'Protocol in flight'}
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
                      Amount (USD)
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none">
                        <span className="text-purple-500 font-mono text-2xl font-black">$</span>
                      </div>
                      <input
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="0.00"
                        min="0.01"
                        step="0.01"
                        className="w-full bg-white/[0.02] text-white pl-12 pr-6 py-6 rounded-3xl border border-white/5 focus:border-purple-500/50 focus:bg-white/[0.04] focus:outline-none transition-all text-3xl font-mono font-black placeholder:text-slate-800"
                        autoFocus
                      />
                    </div>
                    <div className="flex items-center justify-between mt-3 px-1">
                      <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">
                        Balance: <span className="text-slate-400 font-mono">${balance.toFixed(2)}</span>
                      </p>
                    </div>
                  </div>

                  <div className="mb-8">
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3">
                      Destination Address
                    </label>
                    <input
                      type="text"
                      value={walletAddress}
                      onChange={(e) => setWalletAddress(e.target.value)}
                      placeholder="0x..."
                      className="w-full bg-white/[0.02] text-white px-6 py-5 rounded-2xl border border-white/5 focus:border-purple-500/50 focus:bg-white/[0.04] focus:outline-none transition-all font-mono text-sm placeholder:text-slate-800"
                    />
                  </div>

                  {error && (
                    <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3 text-sm text-red-400 font-bold uppercase tracking-tight">
                      <AlertCircle className="w-5 h-5 flex-shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <button
                    onClick={handleCreateWithdrawal}
                    disabled={loading}
                    className="w-full relative group bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black py-5 rounded-2xl transition-all disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden shadow-[0_0_30px_rgba(168,85,247,0.2)]"
                  >
                    <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                    {loading ? (
                      <span className="flex items-center justify-center gap-3 relative z-10 text-xs uppercase tracking-widest">
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Verifying Request...
                      </span>
                    ) : (
                      <span className="relative z-10 text-xs uppercase tracking-[0.2em]">Execute Withdrawal</span>
                    )}
                  </button>
                </>
              ) : (
                <>
                  <div className="space-y-6">
                    <div className="bg-green-500/10 border border-green-500/20 rounded-[2rem] p-8 mb-2 text-center">
                      <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-green-500/30">
                        <Check className="w-10 h-10 text-green-400" />
                      </div>
                      <h3 className="text-xl font-black text-white uppercase tracking-tight mb-2">Protocol Initiated</h3>
                      <p className="text-[11px] font-bold text-slate-500 uppercase tracking-[0.2em] leading-relaxed">
                        Your outbound stream is queued for network validation.
                      </p>
                    </div>

                    <div className="bg-white/[0.03] border border-white/5 rounded-3xl p-6">
                      <div className="flex justify-between items-center mb-4">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Value</span>
                        <span className="text-xl font-mono font-black text-white">${parseFloat(amount).toFixed(2)}</span>
                      </div>
                      <div className="pt-4 border-t border-white/5">
                        <div className="text-[10px] font-black text-slate-500 mb-2 uppercase tracking-widest text-center">Destination Node</div>
                        <div className="bg-black/40 rounded-xl p-3 font-mono text-[11px] text-purple-400 break-all border border-white/5 text-center shadow-inner">
                          {walletAddress}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={resetModal}
                      className="w-full bg-white/5 hover:bg-white/10 text-white font-black py-4 rounded-2xl transition-all uppercase tracking-widest text-[10px] border border-white/10"
                    >
                      Dismiss Console
                    </button>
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
