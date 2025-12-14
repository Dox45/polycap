'use client'

import { useState, useEffect } from 'react'
import { X, Copy, Check, AlertCircle, Loader, ExternalLink } from 'lucide-react'

interface MarketPaymentModalProps {
  amount: number
  userId: string
  onClose: () => void
  onSuccess: () => void
}

export default function MarketPaymentModal({
  amount,
  userId,
  onClose,
  onSuccess,
}: MarketPaymentModalProps) {
  const [step, setStep] = useState<'payment' | 'confirm'>('payment')
  const [paymentData, setPaymentData] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [pollCount, setPollCount] = useState(0)
  const [statusChecking, setStatusChecking] = useState(false)

  // Create payment on mount
  useEffect(() => {
    const createPayment = async () => {
      try {
        setLoading(true)
        const response = await fetch('/api/payments/create-market-payment', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount,
            type: 'market_creation',
          }),
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || 'Failed to create payment')
        }

        setPaymentData(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to create payment')
      } finally {
        setLoading(false)
      }
    }

    createPayment()
  }, [amount])

  // Poll for payment status
  useEffect(() => {
    if (!paymentData?.payment_id || step !== 'confirm') return

    const pollInterval = setInterval(async () => {
      if (pollCount >= 120) {
        // Stop polling after 2 minutes
        clearInterval(pollInterval)
        return
      }

      try {
        setStatusChecking(true)
        const response = await fetch(
          `/api/payments/check-status?payment_id=${paymentData.payment_id}`
        )

        if (response.ok) {
          const data = await response.json()

          if (data.payment_status === 'finished') {
            clearInterval(pollInterval)
            setStep('confirm')
            onSuccess()
          }
        }
      } catch (err) {
        console.error('Error checking payment status:', err)
      } finally {
        setStatusChecking(false)
        setPollCount((prev) => prev + 1)
      }
    }, 3000) // Check every 3 seconds

    return () => clearInterval(pollInterval)
  }, [paymentData?.payment_id, step, pollCount, onSuccess])

  const handleCopyAddress = () => {
    if (paymentData?.pay_address) {
      navigator.clipboard.writeText(paymentData.pay_address)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleCopyAmount = () => {
    if (paymentData?.pay_amount) {
      navigator.clipboard.writeText(paymentData.pay_amount.toString())
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleConfirmPayment = () => {
    setStep('confirm')
  }

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-slate-900 rounded-2xl border border-slate-800 max-w-md w-full p-8 text-center">
          <Loader className="w-12 h-12 animate-spin mx-auto mb-4 text-purple-400" />
          <p className="text-white font-semibold mb-2">
            Creating Payment Invoice
          </p>
          <p className="text-slate-400 text-sm">Please wait...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-slate-900 rounded-2xl border border-slate-800 max-w-md w-full p-6">
          <div className="flex items-center gap-3 mb-4 text-red-400">
            <AlertCircle className="w-6 h-6" />
            <h3 className="text-lg font-bold">Payment Error</h3>
          </div>
          <p className="text-slate-300 mb-6">{error}</p>
          <button
            onClick={onClose}
            className="w-full bg-slate-800 hover:bg-slate-700 text-white font-semibold py-3 rounded-xl transition"
          >
            Close
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 rounded-2xl border border-slate-800 max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-800 sticky top-0 bg-slate-900">
          <h2 className="text-xl font-bold text-white">
            {step === 'payment' ? 'Send Payment' : 'Waiting for Payment'}
          </h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {step === 'payment' && (
            <>
              {/* Amount to Pay */}
              <div className="bg-slate-800 rounded-xl p-4 mb-4">
                <div className="text-sm text-slate-400 mb-1">Amount Due</div>
                <div className="text-3xl font-bold text-white mb-2">
                  ${amount.toFixed(2)}
                </div>
                <div className="text-xs text-slate-500">
                  Market Creation Fee
                </div>
              </div>

              {/* Payment Details */}
              <div className="space-y-4 mb-6">
                {/* Crypto Amount */}
                <div className="bg-slate-800 rounded-xl p-4">
                  <div className="text-xs text-slate-400 mb-2">
                    Send Amount (USDC)
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="font-mono font-bold text-white text-lg">
                      {paymentData?.pay_amount?.toFixed(8) || '0'}{' '}
                      {paymentData?.pay_currency || 'USDC'}
                    </div>
                    <button
                      onClick={handleCopyAmount}
                      className="text-slate-400 hover:text-white transition"
                    >
                      {copied ? (
                        <Check className="w-4 h-4 text-green-400" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    On Base Network
                  </div>
                </div>

                {/* Address */}
                <div className="bg-slate-800 rounded-xl p-4">
                  <div className="text-xs text-slate-400 mb-2">Send To</div>
                  <div className="bg-slate-900 rounded-lg p-3 mb-2 font-mono text-xs text-slate-200 break-all">
                    {paymentData?.pay_address}
                  </div>
                  <button
                    onClick={handleCopyAddress}
                    className="w-full bg-slate-700 hover:bg-slate-600 text-white py-2 rounded-lg transition flex items-center justify-center gap-2 text-sm"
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
                  <div className="text-xs text-slate-400 mb-1">Payment ID</div>
                  <div className="text-sm font-mono text-slate-300">
                    {paymentData?.payment_id}
                  </div>
                </div>
              </div>

              {/* Warning */}
              <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-4 mb-6">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-5 h-5 text-orange-400 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-slate-300">
                    <div className="font-semibold text-orange-400 mb-1">
                      Important
                    </div>
                    <ul className="space-y-1 text-xs">
                      <li>• Send ONLY USDC on Base Network</li>
                      <li>• Send exactly the amount shown</li>
                      <li>• Funds appear after 1-2 blockchain confirmations</li>
                      <li>• Address valid for 24 hours</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={onClose}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-white font-semibold py-3 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmPayment}
                  className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold py-3 rounded-xl transition"
                >
                  I've Sent Payment
                </button>
              </div>
            </>
          )}

          {/* Confirmation Step */}
          {step === 'confirm' && (
            <>
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-slate-800 rounded-full mx-auto mb-4 flex items-center justify-center">
                  {statusChecking ? (
                    <Loader className="w-8 h-8 animate-spin text-purple-400" />
                  ) : (
                    <Check className="w-8 h-8 text-green-400" />
                  )}
                </div>

                <h3 className="text-xl font-bold text-white mb-2">
                  {statusChecking ? 'Verifying Payment...' : 'Payment Received!'}
                </h3>
                <p className="text-slate-400 text-sm">
                  {statusChecking
                    ? `Checking for your ${paymentData?.pay_amount} ${paymentData?.pay_currency} transaction...`
                    : 'Your payment has been confirmed'}
                </p>
              </div>

              {statusChecking && (
                <div className="bg-slate-800 rounded-xl p-4 mb-6">
                  <div className="text-xs text-slate-400 mb-2">
                    Auto-checking in 3 second intervals
                  </div>
                  <div className="w-full bg-slate-700 rounded-full h-1">
                    <div className="bg-purple-500 h-1 rounded-full animate-pulse"></div>
                  </div>
                  <div className="text-xs text-slate-500 mt-2">
                    Checked {pollCount} times
                  </div>
                </div>
              )}

              {/* Transaction Details */}
              <div className="bg-slate-800 rounded-xl p-4 mb-6 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">Amount</span>
                  <span className="text-white font-semibold">
                    ${amount.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">Type</span>
                  <span className="text-white font-semibold">
                    Market Creation
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">Network</span>
                  <span className="text-white font-semibold">Base</span>
                </div>
              </div>

              {/* Info Box */}
              <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4 mb-6">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-slate-300">
                    You'll be able to create your market once payment is confirmed.
                    This usually takes 1-2 minutes.
                  </p>
                </div>
              </div>

              {/* View on Explorer */}
              <a
                href={`https://basescan.org/address/${paymentData?.pay_address}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full bg-slate-800 hover:bg-slate-700 text-white font-semibold py-3 rounded-xl transition flex items-center justify-center gap-2 mb-3"
              >
                View on Block Explorer
                <ExternalLink className="w-4 h-4" />
              </a>

              {statusChecking ? (
                <button
                  disabled
                  className="w-full bg-slate-800 text-white font-semibold py-3 rounded-xl cursor-not-allowed opacity-50"
                >
                  Checking...
                </button>
              ) : (
                <button
                  onClick={onClose}
                  className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold py-3 rounded-xl transition"
                >
                  Close
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}