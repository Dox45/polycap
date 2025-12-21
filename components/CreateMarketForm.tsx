// 'use client'

// import { useState } from 'react'
// import { useRouter } from 'next/navigation'
// import { Plus, AlertCircle } from 'lucide-react'

// interface CreateMarketFormProps {
//   userId: string
// }

// export default function CreateMarketForm({ userId }: CreateMarketFormProps) {
//   const [isOpen, setIsOpen] = useState(false)
//   const [loading, setLoading] = useState(false)
//   const [error, setError] = useState('')
//   const router = useRouter()

//   const [formData, setFormData] = useState({
//     title: '',
//     description: '',
//     category: 'School' as 'School' | 'Politics' | 'Business' | 'Entertainment',
//     end_date: '',
//   })

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault()
//     setError('')

//     if (!formData.title || !formData.end_date) {
//       setError('Please fill in all required fields')
//       return
//     }

//     // Validate end date is in the future
//     if (new Date(formData.end_date) <= new Date()) {
//       setError('End date must be in the future')
//       return
//     }

//     try {
//       setLoading(true)

//       const response = await fetch('/api/admin/create-market', {
//         method: 'POST',
//         headers: {
//           'Content-Type': 'application/json',
//         },
//         body: JSON.stringify(formData),
//       })

//       const data = await response.json()

//       if (!response.ok) {
//         throw new Error(data.error || 'Failed to create market')
//       }

//       // Reset form
//       setFormData({
//         title: '',
//         description: '',
//         category: 'School',
//         end_date: '',
//       })
//       setIsOpen(false)
//       router.refresh()
//       alert('Market created successfully!')
//     } catch (err) {
//       setError(err instanceof Error ? err.message : 'An error occurred')
//     } finally {
//       setLoading(false)
//     }
//   }

//   return (
//     <div className="bg-black rounded-2xl border border-slate-800 overflow-hidden">
//       <button
//         onClick={() => setIsOpen(!isOpen)}
//         className="w-full p-6 flex items-center justify-between hover:bg-slate-800/50 transition"
//       >
//         <div className="flex items-center gap-3">
//           <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center">
//             <Plus className="w-5 h-5 text-white" />
//           </div>
//           <div className="text-left">
//             <h2 className="text-xl font-bold text-white">Create New Market</h2>
//             <p className="text-sm text-slate-400">
//               Add a new prediction market for users to trade on
//             </p>
//           </div>
//         </div>
//         <div
//           className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''
//             }`}
//         >
//           ▼
//         </div>
//       </button>

//       {isOpen && (
//         <form onSubmit={handleSubmit} className="p-6 border-t border-slate-800">
//           <div className="space-y-4">
//             {/* Title */}
//             <div>
//               <label className="block text-sm font-medium text-slate-300 mb-2">
//                 Market Title <span className="text-red-400">*</span>
//               </label>
//               <input
//                 type="text"
//                 value={formData.title}
//                 onChange={(e) =>
//                   setFormData({ ...formData, title: e.target.value })
//                 }
//                 placeholder="e.g., Will UNILAG resume before December 2025?"
//                 className="w-full bg-slate-800 text-white px-4 py-3 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none transition"
//                 required
//               />
//             </div>

//             {/* Category */}
//             <div>
//               <label className="block text-sm font-medium text-slate-300 mb-2">
//                 Category <span className="text-red-400">*</span>
//               </label>
//               <select
//                 value={formData.category}
//                 onChange={(e) =>
//                   setFormData({
//                     ...formData,
//                     category: e.target.value as 'School' | 'Politics' | 'Business',
//                   })
//                 }
//                 className="w-full bg-slate-800 text-white px-4 py-3 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none transition"
//                 required
//               >
//                 <option value="School">School</option>
//                 <option value="Politics">Politics</option>
//                 <option value="Business">Business</option>
//                 <option value="Entertainment">Entertainment</option>
//               </select>
//             </div>

//             {/* Description */}
//             <div>
//               <label className="block text-sm font-medium text-slate-300 mb-2">
//                 Description
//               </label>
//               <textarea
//                 value={formData.description}
//                 onChange={(e) =>
//                   setFormData({ ...formData, description: e.target.value })
//                 }
//                 placeholder="Provide context and resolution criteria for the market..."
//                 rows={4}
//                 className="w-full bg-slate-800 text-white px-4 py-3 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none transition resize-none"
//               />
//               <p className="text-xs text-slate-500 mt-1">
//                 Clearly define what constitutes a "Yes" or "No" outcome
//               </p>
//             </div>

//             {/* End Date */}
//             <div>
//               <label className="block text-sm font-medium text-slate-300 mb-2">
//                 End Date <span className="text-red-400">*</span>
//               </label>
//               <input
//                 type="datetime-local"
//                 value={formData.end_date}
//                 onChange={(e) =>
//                   setFormData({ ...formData, end_date: e.target.value })
//                 }
//                 min={new Date().toISOString().slice(0, 16)}
//                 className="w-full bg-slate-800 text-white px-4 py-3 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none transition"
//                 required
//               />
//               <p className="text-xs text-slate-500 mt-1">
//                 Market will close and stop accepting new trades at this time
//               </p>
//             </div>

//             {/* Error Message */}
//             {error && (
//               <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-2 text-sm text-red-400">
//                 <AlertCircle className="w-4 h-4 flex-shrink-0" />
//                 <span>{error}</span>
//               </div>
//             )}

//             {/* Buttons */}
//             <div className="flex gap-3 pt-4">
//               <button
//                 type="button"
//                 onClick={() => setIsOpen(false)}
//                 className="flex-1 bg-slate-800 hover:bg-slate-700 text-white font-semibold py-3 rounded-xl transition"
//                 disabled={loading}
//               >
//                 Cancel
//               </button>
//               <button
//                 type="submit"
//                 disabled={loading}
//                 className="flex-1 bg-black hover:bg-slate-700 text-white font-semibold py-3 rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed"
//               >
//                 {loading ? (
//                   <span className="flex items-center justify-center gap-2">
//                     <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
//                     Creating...
//                   </span>
//                 ) : (
//                   'Create Market'
//                 )}
//               </button>
//             </div>
//           </div>
//         </form>
//       )}
//     </div>
//   )
// }


'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, AlertCircle } from 'lucide-react'

interface CreateMarketFormProps {
  userId: string
}

export default function CreateMarketForm({ userId }: CreateMarketFormProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'School' as 'School' | 'Politics' | 'Business' | 'Entertainment',
    end_date: '',
    price: 10, // default stake amount
    minParticipants: 2, // minimum participants per side
    maxParticipants: 100, // optional cap per side
    platformFee: 3, // percentage
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!formData.title || !formData.end_date || !formData.price || !formData.minParticipants) {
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

      // Reset form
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
      setIsOpen(false)
      router.refresh()
      alert('Market created successfully!')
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
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Market Title <span className="text-red-400">*</span>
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
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Category <span className="text-red-400">*</span>
            </label>
            <select
              value={formData.category}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  category: e.target.value as 'School' | 'Politics' | 'Business',
                })
              }
              className="w-full bg-slate-800 text-white px-4 py-3 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none transition"
              required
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
              Description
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

          {/* End Date */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              End Date <span className="text-red-400">*</span>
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
    </div>
  )
}
