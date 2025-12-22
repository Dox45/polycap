'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, X, AlertCircle, Check, Loader, Sparkles, Clock, ArrowRight } from 'lucide-react'
import DepositModal from './DepositModal'

interface UserCreateMarketModalProps {
  userBalance: number
  userId: string
}

const MARKET_CREATION_FEE = 1 // $1 fee to create a market

export default function UserCreateMarketModal({
  userBalance,
  userId,
}: UserCreateMarketModalProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [step, setStep] = useState<'info' | 'payment' | 'review'>('info')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showSuccess, setShowSuccess] = useState(false)
  const [paymentCompleted, setPaymentCompleted] = useState(false)
  const router = useRouter()

  // Success Modal Component
  const UserCreateMarketSuccessModal = ({ title, onClose }: { title: string; onClose: () => void }) => {
    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-300">
        <div className="bg-slate-900/90 border border-purple-500/30 rounded-3xl p-8 max-w-md w-full shadow-[0_0_50px_-12px_rgba(168,85,247,0.4)] animate-in zoom-in-95 duration-300">
          <div className="flex flex-col items-center text-center">
            <div className="relative mb-6">
              <div className="absolute inset-0 bg-purple-500 blur-2xl opacity-20 rounded-full animate-pulse"></div>
              <div className="relative bg-gradient-to-br from-purple-500/20 to-pink-500/20 p-4 rounded-2xl border border-purple-500/30">
                <Sparkles className="w-12 h-12 text-purple-400" />
              </div>
            </div>

            <h3 className="text-3xl font-bold text-white mb-2">Market Submitted!</h3>
            <p className="text-slate-400 mb-6 px-4 text-sm">
              Your market has been submitted successfully and is currently under review.
            </p>

            <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-5 w-full mb-8 text-left relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-3">
                <div className="flex items-center gap-1.5 px-2.5 py-1 bg-orange-500/10 border border-orange-500/30 rounded-full">
                  <Clock className="w-3 h-3 text-orange-400" />
                  <span className="text-[10px] font-bold text-orange-400 uppercase tracking-tighter">Pending Approval</span>
                </div>
              </div>

              <div className="text-purple-400 text-xs font-bold uppercase tracking-widest mb-1.5">
                {formData.category}
              </div>
              <h4 className="text-lg font-bold text-white mb-0 line-clamp-2 pr-24">{title}</h4>
            </div>

            <button
              onClick={onClose}
              className="w-full py-4 bg-white text-black hover:bg-slate-200 font-bold rounded-2xl transition-all transform hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2"
            >
              Got it
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    )
  }

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'School' as 'School' | 'Politics' | 'Business' | 'Entertainment',
    end_date: '',
    resolution_criteria: '',
    price: 10, // default stake amount
    minParticipants: 2, // minimum participants per side
    maxParticipants: 100, // optional cap per side
    platformFee: 3, // percentage
  })

  const hasEnoughBalance = userBalance >= MARKET_CREATION_FEE

  const handleNext = () => {
    setError('')

    if (!formData.title.trim()) {
      setError('Market title is required')
      return
    }

    if (formData.title.length < 10) {
      setError('Market title must be at least 10 characters')
      return
    }

    if (!formData.description.trim()) {
      setError('Description is required')
      return
    }

    if (formData.description.length < 20) {
      setError('Description must be at least 20 characters')
      return
    }

    if (!formData.end_date) {
      setError('End date is required')
      return
    }

    if (new Date(formData.end_date) <= new Date()) {
      setError('End date must be in the future')
      return
    }

    if (!formData.resolution_criteria.trim()) {
      setError('Resolution criteria is required')
      return
    }

    if (!formData.price || formData.price <= 0) {
      setError('Stake amount must be greater than 0')
      return
    }

    if (!formData.minParticipants || formData.minParticipants < 1) {
      setError('Minimum participants per side must be at least 1')
      return
    }

    if (formData.maxParticipants && formData.maxParticipants < formData.minParticipants) {
      setError('Maximum participants must be greater than or equal to minimum participants')
      return
    }

    setStep('payment')
  }

  const handleCreateMarket = async () => {
    setError('')

    // Ensure user confirmed payment
    if (!paymentCompleted) {
      setError('Please confirm payment first')
      return
    }

    try {
      setLoading(true)

      const response = await fetch('/api/user/create-market', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create market')
      }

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
      category: 'School',
      end_date: '',
      resolution_criteria: '',
      price: 10,
      minParticipants: 2,
      maxParticipants: 100,
      platformFee: 3,
    })
    setError('')
    setIsOpen(false)
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 bg-black hover:from-purple-600 hover:to-pink-600 text-white font-semibold px-6 py-3 rounded-xl transition shadow-lg shadow-purple-500/30"
      >
        <Plus className="w-5 h-5" />
        Create Market
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 rounded-2xl border border-slate-800 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-800 sticky top-0 bg-slate-900">
              <div>
                <h2 className="text-2xl font-bold text-white">
                  {step === 'info' && 'Create Prediction Market'}
                  {step === 'payment' && 'Confirm Payment'}
                  {step === 'review' && 'Review Market'}
                </h2>
                {step === 'payment' && (
                  <p className="text-sm text-slate-400 mt-1">
                    Fee: ${MARKET_CREATION_FEE.toFixed(2)}
                  </p>
                )}
              </div>
              <button
                onClick={resetModal}
                className="text-slate-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              {/* STEP 1: Market Info */}
              {step === 'info' && (
                <>
                  <div className="space-y-4 mb-6">
                    {/* Title */}
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Market Title <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="text"
                        value={formData.title}
                        onChange={(e) =>
                          setFormData({ ...formData, title: e.target.value })
                        }
                        placeholder="e.g., Will Bitcoin reach $100k by end of 2025?"
                        maxLength={100}
                        className="w-full bg-slate-800 text-white px-4 py-3 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none transition"
                      />
                      <p className="text-xs text-slate-500 mt-1">
                        {formData.title.length}/100 characters
                      </p>
                    </div>

                    {/* Category */}
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Category <span className="text-red-400">*</span>
                      </label>
                      <select
                        value={formData.category}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            category: e.target.value as
                              | 'School'
                              | 'Politics'
                              | 'Business',

                          })
                        }
                        className="w-full bg-slate-800 text-white px-4 py-3 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none transition"
                      >
                        <option value="School">School</option>
                        <option value="Politics">Politics</option>
                        <option value="Business">Business</option>
                        <option value="Entertainment">Entertainment</option>
                      </select>
                    </div>

                    {/* Description */}
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Description <span className="text-red-400">*</span>
                      </label>
                      <textarea
                        value={formData.description}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            description: e.target.value,
                          })
                        }
                        placeholder="Provide context about this prediction market. What does YES and NO mean?"
                        rows={4}
                        maxLength={500}
                        className="w-full bg-slate-800 text-white px-4 py-3 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none transition resize-none"
                      />
                      <p className="text-xs text-slate-500 mt-1">
                        {formData.description.length}/500 characters
                      </p>
                    </div>

                    {/* Resolution Criteria */}
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Resolution Criteria
                        <span className="text-red-400">*</span>
                      </label>
                      <textarea
                        value={formData.resolution_criteria}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            resolution_criteria: e.target.value,
                          })
                        }
                        placeholder="How will this market be resolved? What sources or criteria will be used to determine YES or NO?"
                        rows={4}
                        maxLength={500}
                        className="w-full bg-slate-800 text-white px-4 py-3 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none transition resize-none"
                      />
                      <p className="text-xs text-slate-500 mt-1">
                        {formData.resolution_criteria.length}/500 characters
                      </p>
                    </div>

                    {/* End Date */}
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Market Close Date
                        <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="datetime-local"
                        value={formData.end_date}
                        onChange={(e) =>
                          setFormData({ ...formData, end_date: e.target.value })
                        }
                        min={new Date().toISOString().slice(0, 16)}
                        className="w-full bg-slate-800 text-white px-4 py-3 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none transition"
                      />
                      <p className="text-xs text-slate-500 mt-1">
                        When should this market stop accepting trades?
                      </p>
                    </div>

                    {/* Price / Stake */}
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Stake Amount (Price) <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="number"
                        value={formData.price}
                        min={0.1}
                        onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                        className="w-full bg-slate-800 text-white px-4 py-3 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none transition"
                        required
                      />
                      <p className="text-xs text-slate-500 mt-1">
                        All participants pay this fixed stake to enter
                      </p>
                    </div>

                    {/* Minimum participants */}
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Minimum Participants per Side <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="number"
                        value={formData.minParticipants}
                        min={1}
                        onChange={(e) =>
                          setFormData({ ...formData, minParticipants: Number(e.target.value) })
                        }
                        className="w-full bg-slate-800 text-white px-4 py-3 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none transition"
                        required
                      />
                      <p className="text-xs text-slate-500 mt-1">
                        Market will not resolve if this minimum is not met
                      </p>
                    </div>

                    {/* Maximum participants (optional) */}
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Maximum Participants per Side (Optional)
                      </label>
                      <input
                        type="number"
                        value={formData.maxParticipants}
                        min={formData.minParticipants}
                        onChange={(e) =>
                          setFormData({ ...formData, maxParticipants: Number(e.target.value) })
                        }
                        className="w-full bg-slate-800 text-white px-4 py-3 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none transition"
                      />
                      <p className="text-xs text-slate-500 mt-1">
                        Optional cap to prevent extremely thin markets
                      </p>
                    </div>

                    {/* Platform fee */}
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Platform Fee (%) <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="number"
                        value={formData.platformFee}
                        min={0}
                        max={10}
                        onChange={(e) =>
                          setFormData({ ...formData, platformFee: Number(e.target.value) })
                        }
                        className="w-full bg-slate-800 text-white px-4 py-3 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none transition"
                        required
                      />
                      <p className="text-xs text-slate-500 mt-1">
                        Percentage cut taken by the platform from the total pool
                      </p>
                    </div>

                  </div>

                  {/* Info Box */}
                  <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4 mb-6">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
                      <div className="text-sm text-slate-300">
                        <div className="font-semibold text-blue-400 mb-2">
                          Market Quality Standards
                        </div>
                        <ul className="space-y-1 text-xs">
                          <li>• Be specific and unambiguous</li>
                          <li>• Avoid markets that are too similar to existing ones</li>
                          <li>• Include clear resolution criteria</li>
                          <li>• Allow at least 7 days for trading</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* Error */}
                  {error && (
                    <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-2 text-sm text-red-400">
                      <AlertCircle className="w-4 h-4 flex-shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  {/* Buttons */}
                  <div className="flex gap-3">
                    <button
                      onClick={resetModal}
                      className="flex-1 bg-slate-800 hover:bg-slate-700 text-white font-semibold py-3 rounded-xl transition"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleNext}
                      className="flex-1 bg-gradient-to-r from-blue-500 to-blue-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold py-3 rounded-xl transition"
                    >
                      Continue to Payment
                    </button>
                  </div>
                </>
              )}

              {/* STEP 2: Payment */}
              {step === 'payment' && (
                <>
                  {/* Payment Summary */}
                  <div className="bg-slate-800 rounded-xl p-6 mb-6">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Market Creation Fee</span>
                        <span className="text-2xl font-bold text-white">
                          ${MARKET_CREATION_FEE.toFixed(2)}
                        </span>
                      </div>

                      <div className="border-t border-slate-700 pt-4">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">Current Balance</span>
                          <span
                            className={`font-semibold ${hasEnoughBalance
                              ? 'text-green-400'
                              : 'text-red-400'
                              }`}
                          >
                            ${userBalance.toFixed(2)}
                          </span>
                        </div>
                      </div>

                      {hasEnoughBalance ? (
                        <div className="border-t border-slate-700 pt-4">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400">
                              Balance After
                            </span>
                            <span className="text-white font-bold">
                              ${(userBalance - MARKET_CREATION_FEE).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                          <p className="text-sm text-red-400">
                            You need ${(MARKET_CREATION_FEE - userBalance).toFixed(2)} more
                            to create a market
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Info */}
                  <div className="bg-slate-800/50 rounded-xl p-4 mb-6">
                    <div className="flex items-start gap-2 text-sm">
                      <AlertCircle className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
                      <p className="text-slate-400">
                        Market creation fee helps maintain market quality and
                        prevents spam. The fee will be deducted from your balance when you create the market.
                      </p>
                    </div>
                  </div>

                  {/* Buttons */}
                  <div className="flex gap-3">
                    <button
                      onClick={() => setStep('info')}
                      className="flex-1 bg-slate-800 hover:bg-slate-700 text-white font-semibold py-3 rounded-xl transition"
                    >
                      Back
                    </button>
                    <button
                      onClick={() => {
                        // Just validate and mark as ready to proceed
                        // Actual payment happens when market is created
                        if (hasEnoughBalance) {
                          setPaymentCompleted(true)
                          setStep('review')
                        }
                      }}
                      disabled={!hasEnoughBalance}
                      className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold py-3 rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Confirm Payment
                    </button>
                  </div>
                </>
              )}

              {/* STEP 3: Review */}
              {step === 'review' && (
                <>
                  {/* Payment Confirmed */}
                  <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 mb-6">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
                        <Check className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <div className="font-semibold text-green-400">
                          Payment Confirmed
                        </div>
                        <div className="text-sm text-slate-300">
                          ${MARKET_CREATION_FEE.toFixed(2)} charged to your account
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Market Summary */}
                  <div className="space-y-4 mb-6">
                    <div className="bg-slate-800 rounded-xl p-4">
                      <div className="text-xs text-slate-400 mb-1">Market Title</div>
                      <div className="text-white font-semibold">
                        {formData.title}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-slate-800 rounded-xl p-4">
                        <div className="text-xs text-slate-400 mb-1">Category</div>
                        <div className="text-white font-semibold">
                          {formData.category}
                        </div>
                      </div>
                      <div className="bg-slate-800 rounded-xl p-4">
                        <div className="text-xs text-slate-400 mb-1">Closes</div>
                        <div className="text-white font-semibold">
                          {new Date(formData.end_date).toLocaleDateString()}
                        </div>
                      </div>
                    </div>

                    <div className="bg-slate-800 rounded-xl p-4">
                      <div className="text-xs text-slate-400 mb-1">Description</div>
                      <div className="text-white text-sm">
                        {formData.description}
                      </div>
                    </div>

                    <div className="bg-slate-800 rounded-xl p-4">
                      <div className="text-xs text-slate-400 mb-1">
                        Resolution Criteria
                      </div>
                      <div className="text-white text-sm">
                        {formData.resolution_criteria}
                      </div>
                    </div>
                  </div>

                  {/* Final Info */}
                  <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4 mb-6">
                    <div className="flex items-start gap-2 text-sm">
                      <AlertCircle className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
                      <div className="text-slate-300">
                        <p className="mb-2">
                          Your market will be live and available for traders in a
                          few moments.
                        </p>
                        <p className="text-xs text-slate-400">
                          Admin will manage and resolve this market for you
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Buttons */}
                  <div className="flex gap-3">
                    <button
                      onClick={() => setStep('info')}
                      className="flex-1 bg-slate-800 hover:bg-slate-700 text-white font-semibold py-3 rounded-xl transition disabled:opacity-50"
                      disabled={loading}
                    >
                      Back
                    </button>
                    <button
                      onClick={handleCreateMarket}
                      disabled={loading}
                      className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold py-3 rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {loading ? (
                        <>
                          <Loader className="w-5 h-5 animate-spin" />
                          Creating...
                        </>
                      ) : (
                        <>
                          <Check className="w-5 h-5" />
                          Create Market Now
                        </>
                      )}
                    </button>
                  </div>
                </>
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

