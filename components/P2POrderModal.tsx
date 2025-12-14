'use client'

import { P2PAgentStats } from '@/types/p2p'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { X, AlertCircle, Copy, Check, ArrowRight, Upload } from 'lucide-react'

interface P2POrderModalProps {
    agent: P2PAgentStats
    userId: string
    onClose: () => void
}

export default function P2POrderModal({
    agent,
    userId,
    onClose,
}: P2POrderModalProps) {
    const [step, setStep] = useState<'amount' | 'payment' | 'confirm'>('amount')
    const [amountNgn, setAmountNgn] = useState('')
    const [paymentReference, setPaymentReference] = useState('')
    const [notes, setNotes] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [copied, setCopied] = useState(false)
    const [orderNumber, setOrderNumber] = useState('')
    const router = useRouter()

    const amountUsd = amountNgn
        ? (parseFloat(amountNgn) / agent.rate).toFixed(2)
        : '0.00'

    const handleCopy = (text: string) => {
        navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    const handleCreateOrder = async () => {
        setError('')

        const amount = parseFloat(amountNgn)

        if (!amount || amount < agent.min_amount) {
            setError(`Minimum amount is ₦${agent.min_amount.toLocaleString()}`)
            return
        }

        if (amount > agent.max_amount) {
            setError(`Maximum amount is ₦${agent.max_amount.toLocaleString()}`)
            return
        }

        try {
            setLoading(true)

            const response = await fetch('/api/p2p/create-order', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    agent_id: agent.id,
                    amount_ngn: amount,
                    notes,
                }),
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || 'Failed to create order')
            }

            setOrderNumber(data.order_number)
            setStep('payment')
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An error occurred')
        } finally {
            setLoading(false)
        }
    }

    const handleConfirmPayment = async () => {
        setError('')

        if (!paymentReference.trim()) {
            setError('Please enter payment reference')
            return
        }

        try {
            setLoading(true)

            const response = await fetch('/api/p2p/confirm-payment', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    order_number: orderNumber,
                    payment_reference: paymentReference,
                }),
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || 'Failed to confirm payment')
            }

            setStep('confirm')
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An error occurred')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-slate-900 rounded-2xl border border-slate-800 max-w-lg w-full max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-slate-800 sticky top-0 bg-slate-900">
                    <div>
                        <h2 className="text-xl font-bold text-white">
                            {step === 'amount' && 'Enter Amount'}
                            {step === 'payment' && 'Send Payment'}
                            {step === 'confirm' && 'Order Submitted'}
                        </h2>
                        <p className="text-sm text-slate-400">{agent.agent_name}</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-slate-400 hover:text-white transition"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6">
                    {/* STEP 1: Amount */}
                    {step === 'amount' && (
                        <>
                            <div className="mb-6">
                                <label className="block text-sm font-medium text-slate-300 mb-2">
                                    Amount in Naira
                                </label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <span className="text-slate-400">₦</span>
                                    </div>
                                    <input
                                        type="number"
                                        value={amountNgn}
                                        onChange={(e) => setAmountNgn(e.target.value)}
                                        placeholder="0.00"
                                        min={agent.min_amount}
                                        max={agent.max_amount}
                                        className="w-full bg-slate-800 text-white pl-10 pr-4 py-4 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none transition text-2xl font-semibold"
                                    />
                                </div>
                                <div className="flex items-center justify-between mt-2 text-xs">
                                    <span className="text-slate-500">
                                        Min: ₦{agent.min_amount.toLocaleString()}
                                    </span>
                                    <span className="text-slate-500">
                                        Max: ₦{agent.max_amount.toLocaleString()}
                                    </span>
                                </div>
                            </div>

                            {/* Calculation */}
                            {amountNgn && parseFloat(amountNgn) > 0 && (
                                <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4 mb-6">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-slate-300">You will receive</span>
                                        <span className="text-2xl font-bold text-white">
                                            ${amountUsd}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-sm text-slate-400">
                                        <span>Exchange Rate</span>
                                        <span>₦{agent.rate.toFixed(0)} per $1</span>
                                    </div>
                                </div>
                            )}

                            {/* Notes */}
                            <div className="mb-6">
                                <label className="block text-sm font-medium text-slate-300 mb-2">
                                    Notes (Optional)
                                </label>
                                <textarea
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    placeholder="Any special instructions..."
                                    rows={3}
                                    className="w-full bg-slate-800 text-white px-4 py-3 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none transition resize-none"
                                />
                            </div>

                            {error && (
                                <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-2 text-sm text-red-400">
                                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                                    <span>{error}</span>
                                </div>
                            )}

                            <button
                                onClick={handleCreateOrder}
                                disabled={loading || !amountNgn || parseFloat(amountNgn) < agent.min_amount}
                                className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold py-4 rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {loading ? 'Creating Order...' : 'Continue to Payment'}
                            </button>
                        </>
                    )}

                    {/* STEP 2: Payment */}
                    {step === 'payment' && (
                        <>
                            {/* Order Info */}
                            <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 mb-6">
                                <div className="flex items-center gap-2 text-green-400 mb-2">
                                    <Check className="w-5 h-5" />
                                    <span className="font-semibold">Order Created</span>
                                </div>
                                <div className="text-sm text-slate-300">
                                    Order Number: <span className="font-mono font-bold">{orderNumber}</span>
                                </div>
                            </div>

                            {/* Bank Details */}
                            <div className="bg-slate-800 rounded-xl p-4 mb-4">
                                <h3 className="font-semibold text-white mb-3">
                                    Send Payment To:
                                </h3>

                                <div className="space-y-3">
                                    <div>
                                        <div className="text-xs text-slate-400 mb-1">Bank Name</div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-white font-semibold">
                                                {agent.bank_name}
                                            </span>
                                            <button
                                                onClick={() => handleCopy(agent.bank_name)}
                                                className="text-slate-400 hover:text-white transition"
                                            >
                                                {copied ? (
                                                    <Check className="w-4 h-4 text-green-400" />
                                                ) : (
                                                    <Copy className="w-4 h-4" />
                                                )}
                                            </button>
                                        </div>
                                    </div>

                                    <div>
                                        <div className="text-xs text-slate-400 mb-1">
                                            Account Number
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-white font-mono font-bold text-lg">
                                                {agent.account_number}
                                            </span>
                                            <button
                                                onClick={() => handleCopy(agent.account_number)}
                                                className="text-slate-400 hover:text-white transition"
                                            >
                                                {copied ? (
                                                    <Check className="w-4 h-4 text-green-400" />
                                                ) : (
                                                    <Copy className="w-4 h-4" />
                                                )}
                                            </button>
                                        </div>
                                    </div>

                                    <div>
                                        <div className="text-xs text-slate-400 mb-1">
                                            Account Name
                                        </div>
                                        <div className="text-white font-semibold">
                                            {agent.account_name}
                                        </div>
                                    </div>

                                    <div className="pt-3 border-t border-slate-700">
                                        <div className="text-xs text-slate-400 mb-1">Amount</div>
                                        <div className="text-2xl font-bold text-purple-400">
                                            ₦{parseFloat(amountNgn).toLocaleString()}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Payment Reference */}
                            <div className="mb-6">
                                <label className="block text-sm font-medium text-slate-300 mb-2">
                                    Payment Reference/Transaction ID
                                </label>
                                <input
                                    type="text"
                                    value={paymentReference}
                                    onChange={(e) => setPaymentReference(e.target.value)}
                                    placeholder="Enter your transaction reference"
                                    className="w-full bg-slate-800 text-white px-4 py-3 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none transition"
                                />
                                <p className="text-xs text-slate-500 mt-1">
                                    Enter the reference from your bank transfer
                                </p>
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
                                            <li>• Send exactly ₦{parseFloat(amountNgn).toLocaleString()}</li>
                                            <li>• Transfer only to the account details shown above</li>
                                            <li>• Keep your payment receipt</li>
                                            <li>• Agent will confirm within 10-30 minutes</li>
                                        </ul>
                                    </div>
                                </div>
                            </div>

                            {error && (
                                <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-2 text-sm text-red-400">
                                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                                    <span>{error}</span>
                                </div>
                            )}

                            <div className="flex gap-3">
                                <button
                                    onClick={() => setStep('amount')}
                                    className="flex-1 bg-slate-800 hover:bg-slate-700 text-white font-semibold py-3 rounded-xl transition"
                                >
                                    Back
                                </button>
                                <button
                                    onClick={handleConfirmPayment}
                                    disabled={loading || !paymentReference.trim()}
                                    className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold py-3 rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                >
                                    {loading ? 'Confirming...' : (
                                        <>
                                            I've Sent Payment
                                            <ArrowRight className="w-4 h-4" />
                                        </>
                                    )}
                                </button>
                            </div>
                        </>
                    )}

                    {/* STEP 3: Confirmation */}
                    {step === 'confirm' && (
                        <>
                            <div className="text-center py-6">
                                <div className="w-16 h-16 bg-green-500/20 rounded-full mx-auto mb-4 flex items-center justify-center">
                                    <Check className="w-8 h-8 text-green-400" />
                                </div>

                                <h3 className="text-2xl font-bold text-white mb-2">
                                    Payment Submitted!
                                </h3>
                                <p className="text-slate-400 mb-6">
                                    Your order has been submitted to the agent for confirmation
                                </p>

                                <div className="bg-slate-800 rounded-xl p-4 mb-6">
                                    <div className="text-xs text-slate-400 mb-1">Order Number</div>
                                    <div className="text-xl font-mono font-bold text-purple-400">
                                        {orderNumber}
                                    </div>
                                </div>

                                <div className="text-left bg-blue-500/10 border border-blue-500/30 rounded-xl p-4 mb-6">
                                    <div className="font-semibold text-blue-400 mb-2">
                                        What happens next?
                                    </div>
                                    <ul className="space-y-2 text-sm text-slate-300">
                                        <li className="flex items-start gap-2">
                                            <span className="text-blue-400">1.</span>
                                            <span>Agent receives your payment notification</span>
                                        </li>
                                        <li className="flex items-start gap-2">
                                            <span className="text-blue-400">2.</span>
                                            <span>Agent verifies the bank transfer (10-30 mins)</span>
                                        </li>
                                        <li className="flex items-start gap-2">
                                            <span className="text-blue-400">3.</span>
                                            <span>
                                                Your PolyCap balance is credited with ${amountUsd}
                                            </span>
                                        </li>
                                    </ul>
                                </div>
                            </div>

                            <button
                                onClick={() => {
                                    onClose()
                                    router.push('/p2p/orders')
                                }}
                                className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold py-3 rounded-xl transition"
                            >
                                View My Orders
                            </button>
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}