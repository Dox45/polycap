'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, AlertCircle, Sparkles, Calendar, Tag, ArrowRight, Info } from 'lucide-react'
import Link from 'next/link'
import Tooltip from './Tooltip'

interface CreateMarketFormProps {
  userId: string
}

export default function CreateMarketForm({ userId }: CreateMarketFormProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [createdMarketId, setCreatedMarketId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const router = useRouter()

  // Success Modal Component
  const CreateMarketSuccessModal = ({ marketId, title, onClose }: { marketId: string; title: string; onClose: () => void }) => {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-300">
        <div className="bg-slate-900/90 border border-emerald-500/30 rounded-3xl p-8 max-w-md w-full shadow-[0_0_50px_-12px_rgba(16,185,129,0.3)] animate-in zoom-in-95 duration-300">
          <div className="flex flex-col items-center text-center">
            <div className="relative mb-6">
              <div className="absolute inset-0 bg-emerald-500 blur-2xl opacity-20 rounded-full animate-pulse"></div>
              <div className="relative bg-emerald-500/20 p-4 rounded-2xl border border-emerald-500/30">
                <Sparkles className="w-12 h-12 text-emerald-400" />
              </div>
            </div>

            <h3 className="text-3xl font-bold text-white mb-2">Market Created!</h3>
            <p className="text-slate-400 mb-8 px-4">
              Your prediction market is now live and ready for traders.
            </p>

            <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-5 w-full mb-8 text-left">
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-widest mb-2">
                <Tag className="w-3 h-3" />
                <span>{formData.category}</span>
              </div>
              <h4 className="text-lg font-bold text-white mb-3 line-clamp-2">{title}</h4>
              <div className="flex items-center gap-2 text-slate-400 text-sm">
                <Calendar className="w-4 h-4" />
                <span>Ends {new Date(formData.end_date).toLocaleDateString()}</span>
              </div>
            </div>

            <div className="flex flex-col gap-3 w-full">
              <Link
                href={`/market/${marketId}`}
                className="w-full py-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-2xl shadow-lg shadow-emerald-500/20 transition-all transform hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2"
              >
                View Market
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                onClick={onClose}
                className="w-full py-3 text-slate-400 hover:text-white transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    school: '',
    category: 'School' as 'School' | 'Politics' | 'Business' | 'Entertainment' | 'Sports',

    end_date: '',
    price: 10, // default stake amount
    minParticipants: 2, // minimum participants per side
    maxParticipants: 100, // optional cap per side
    platformFee: 3, // percentage
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!formData.title || !formData.end_date || !formData.price || !formData.minParticipants || formData.school) {
      setError('Please fill in all required fields')
      return
    }

    // Validate end date is in the future
    if (new Date(formData.end_date) <= new Date()) {
      setError('End date must be in the future')
      return
    }

    if (formData.price <= 0) {
      setError('Stake amount must be greater than 0')
      return
    }

    if (formData.minParticipants < 1) {
      setError('Minimum participants per side must be at least 1')
      return
    }

    try {
      setLoading(true)

      const response = await fetch('/api/admin/create-market', {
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

      setCreatedMarketId(data.id)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-black rounded-2xl border border-slate-800 overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full p-6 flex items-center justify-between hover:bg-slate-800/50 transition"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center">
            <Plus className="w-5 h-5 text-white" />
          </div>
          <div className="text-left">
            <h2 className="text-xl font-bold text-white">Create New Market</h2>
            <p className="text-sm text-slate-400">
              Add a new prediction market for users to trade on
            </p>
          </div>
        </div>
        <div className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}>
          ▼
        </div>
      </button>

      {isOpen && (
        <form onSubmit={handleSubmit} className="p-6 border-t border-slate-800 space-y-4">
          {/* Title, Category, Description, End Date – keep your existing fields */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
              Market Title <span className="text-red-400">*</span>
              <Tooltip content="The main question for the prediction market. Should be a clear Yes/No question.">
                <Info className="w-4 h-4 text-slate-500 hover:text-slate-300 cursor-help" />
              </Tooltip>
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              placeholder="e.g., Will UNILAG resume before December 2025?"
              className="w-full bg-slate-800 text-white px-4 py-3 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none transition"
              required
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
              Category <span className="text-red-400">*</span>
              <Tooltip content="Select the category that best fits your market to help users find it.">
                <Info className="w-4 h-4 text-slate-500 hover:text-slate-300 cursor-help" />
              </Tooltip>
            </label>
            <select
              value={formData.category}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  category: e.target.value as 'School' | 'Politics' | 'Business' | 'Entertainment' | 'Sports',
                })
              }
              className="w-full bg-slate-800 text-white px-4 py-3 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none transition"
              required
            >
              <option value="School">School</option>
              <option value="Politics">Politics</option>
              <option value="Business">Business</option>
              <option value="Entertainment">Entertainment</option>
              <option value="Sports">Sports</option>
            </select>

          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
              Description
              <Tooltip content="Provide detailed context, resolution source, and specific criteria for how the market will be resolved.">
                <Info className="w-4 h-4 text-slate-500 hover:text-slate-300 cursor-help" />
              </Tooltip>
            </label>
            <textarea
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              placeholder="Provide context and resolution criteria for the market..."
              rows={4}
              className="w-full bg-slate-800 text-white px-4 py-3 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none transition resize-none"
            />
            <p className="text-xs text-slate-500 mt-1">
              Clearly define what constitutes a "Yes" or "No" outcome
            </p>
          </div>
          {/* label */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
              School
              <Tooltip content="The initials or short name of the school this market relates to (e.g., UNILAG, LASU).">
                <Info className="w-4 h-4 text-slate-500 hover:text-slate-300 cursor-help" />
              </Tooltip>
            </label>
            <textarea
              value={formData.school}
              onChange={(e) =>
                setFormData({ ...formData, school: e.target.value })
              }
              placeholder="Initial of the school this Wager belongs to"
              rows={2}
              className="w-full bg-slate-800 text-white px-4 py-3 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none transition resize-none"
            />
            <p className="text-xs text-slate-500 mt-1">
              Write the Initial of your campus
            </p>
          </div>

          {/* End Date */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
              End Date <span className="text-red-400">*</span>
              <Tooltip content="The date and time when trading stops and the market is resolvable.">
                <Info className="w-4 h-4 text-slate-500 hover:text-slate-300 cursor-help" />
              </Tooltip>
            </label>
            <input
              type="datetime-local"
              value={formData.end_date}
              onChange={(e) =>
                setFormData({ ...formData, end_date: e.target.value })
              }
              min={new Date().toISOString().slice(0, 16)}
              className="w-full bg-slate-800 text-white px-4 py-3 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none transition"
              required
            />
            <p className="text-xs text-slate-500 mt-1">
              Market will close and stop accepting new trades at this time
            </p>
          </div>
          {/* Price / Trade Amount */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
              Trade Amount (Price) <span className="text-red-400">*</span>
              <Tooltip content="The amount each user must pay to enter the market.">
                <Info className="w-4 h-4 text-slate-500 hover:text-slate-300 cursor-help" />
              </Tooltip>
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
              All participants pay this fixed amount to enter
            </p>
          </div>

          {/* Minimum traders */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
              Minimum Traders per Side <span className="text-red-400">*</span>
              <Tooltip content="The minimum number of 'Yes' and 'No' traders required for the market to be valid.">
                <Info className="w-4 h-4 text-slate-500 hover:text-slate-300 cursor-help" />
              </Tooltip>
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

          {/* Maximum traders (optional) */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
              Maximum Traders per Side (Optional)
              <Tooltip content="A maximum limit on the number of traders allowed per side. Leave empty for no limit.">
                <Info className="w-4 h-4 text-slate-500 hover:text-slate-300 cursor-help" />
              </Tooltip>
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
            <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
              Platform Fee (%) <span className="text-red-400">*</span>
              <Tooltip content="The percentage of the total pool taken by the platform as a fee.">
                <Info className="w-4 h-4 text-slate-500 hover:text-slate-300 cursor-help" />
              </Tooltip>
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

          {/* Error Message */}
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-2 text-sm text-red-400">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Buttons */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="flex-1 bg-slate-800 hover:bg-slate-700 text-white font-semibold py-3 rounded-xl transition"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-black hover:bg-slate-700 text-white font-semibold py-3 rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Creating...
                </span>
              ) : (
                'Create Market'
              )}
            </button>
          </div>
        </form>
      )}

      {createdMarketId && (
        <CreateMarketSuccessModal
          marketId={createdMarketId}
          title={formData.title}
          onClose={() => {
            setCreatedMarketId(null)
            setIsOpen(false)
            setFormData({
              title: '',
              description: '',
              category: 'School',
              end_date: '',
              price: 10,
              minParticipants: 2,
              maxParticipants: 100,
              platformFee: 3,
            })
          }}
        />
      )}
    </div>
  )
}
