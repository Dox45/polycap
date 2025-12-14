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
        className="w-full bg-gradient-to-r from-blue-500 to-blue-500 hover:from-blue-600 hover:to-blue-600 text-white font-semibold py-3 rounded-xl transition flex items-center justify-center gap-2"
      >
        <Plus className="w-5 h-5" />
        Deposit Funds
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 rounded-2xl border border-slate-800 max-w-md w-full max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-800">
              <h2 className="text-xl font-bold text-white">
                {step === 'amount' ? 'Deposit Funds' : 'Complete Payment'}
              </h2>
              <button
                onClick={resetModal}
                className="text-slate-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              {step === 'amount' ? (
                <>
                  <div className="mb-6">
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Amount (USD)
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <span className="text-slate-400 text-lg">$</span>
                      </div>
                      <input
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="0.00"
                        min="5"
                        step="0.01"
                        className="w-full bg-slate-800 text-white pl-10 pr-4 py-4 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none transition text-2xl font-semibold"
                        autoFocus
                      />
                    </div>
                    <p className="text-xs text-slate-500 mt-2">
                      Minimum deposit: $0.1
                    </p>
                  </div>

                  <div className="bg-slate-800/50 rounded-xl p-4 mb-6">
                    <div className="text-sm text-slate-300 mb-2">
                      Payment Method
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
                        <span className="text-white font-bold">T</span>
                      </div>
                      <div>
                        <div className="text-white font-semibold">
                          USDT (Polygon Network)
                        </div>
                        <div className="text-xs text-slate-400">
                          Fast & low fees
                        </div>
                      </div>
                    </div>
                  </div>

                  {error && (
                    <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-2 text-sm text-red-400">
                      <AlertCircle className="w-4 h-4 flex-shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <button
                    onClick={handleCreatePayment}
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold py-4 rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <span className="flex items-center justify-center gap-2">
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Creating Payment...
                      </span>
                    ) : (
                      'Continue'
                    )}
                  </button>
                </>
              ) : (
                <>
                  <div className="mb-6">
                    <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 mb-4">
                      <div className="flex items-center gap-2 text-green-400 font-semibold mb-2">
                        <Check className="w-5 h-5" />
                        Payment Created
                      </div>
                      <p className="text-sm text-slate-300">
                        Send exactly the amount below to complete your deposit
                      </p>
                    </div>

                    <div className="space-y-4">
                      {/* Amount to Pay */}
                      <div className="bg-slate-800 rounded-xl p-4">
                        <div className="text-xs text-slate-400 mb-1">
                          Amount to Pay
                        </div>
                        <div className="text-2xl font-bold text-white">
                          {paymentData?.pay_amount.toFixed(8)} {paymentData?.pay_currency}
                        </div>
                        <div className="text-sm text-slate-400 mt-1">
                          ≈ ${paymentData?.price_amount.toFixed(2)} USD
                        </div>
                      </div>

                      {/* Payment Address */}
                      <div className="bg-slate-800 rounded-xl p-4">
                        <div className="text-xs text-slate-400 mb-2">
                          Payment Address (Polygon Network)
                        </div>
                        <div className="bg-slate-900 rounded-lg p-3 mb-2 font-mono text-sm text-white break-all">
                          {paymentData?.pay_address}
                        </div>
                        <button
                          onClick={handleCopyAddress}
                          className="w-full bg-slate-700 hover:bg-slate-600 text-white py-2 rounded-lg transition flex items-center justify-center gap-2"
                        >
                          {copied ? (
                            <>
                              <Check className="w-4 h-4" />
                              Copied!
                            </>
                          ) : (
                            <>
                              <Copy className="w-4 h-4" />
                              Copy Address
                            </>
                          )}
                        </button>
                      </div>

                      {/* Payment ID */}
                      <div className="bg-slate-800 rounded-xl p-4">
                        <div className="text-xs text-slate-400 mb-1">
                          Payment ID
                        </div>
                        <div className="text-sm text-white font-mono">
                          {paymentData?.payment_id}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-4 mb-6">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-5 h-5 text-orange-400 flex-shrink-0 mt-0.5" />
                      <div className="text-sm text-slate-300">
                        <div className="font-semibold text-orange-400 mb-1">
                          Important
                        </div>
                        <ul className="space-y-1 text-xs">
                          <li>• Send only USDT on Polygon Network</li>
                          <li>• Send exactly the amount shown</li>
                          <li>• Funds will appear after 1-2 confirmations</li>
                          <li>• This address is valid for 24 hours</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={resetModal}
                      className="flex-1 bg-slate-800 hover:bg-slate-700 text-white font-semibold py-3 rounded-xl transition"
                    >
                      Done
                    </button>
                    <a
                      href={`https://basescan.org/address/${paymentData?.pay_address}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/30 text-purple-400 font-semibold py-3 rounded-xl transition flex items-center justify-center gap-2"
                    >
                      View on Explorer
                      <ExternalLink className="w-4 h-4" />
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