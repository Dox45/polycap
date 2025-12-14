// 'use client'
// import { useState } from 'react'

// interface Props {
//   balance: number
//   onClose: () => void
//   onWithdraw: (amount: number, wallet: string) => Promise<void>
// }

// export default function WithdrawModal({ balance, onClose, onWithdraw }: Props) {
//   const [amount, setAmount] = useState<number>(0)
//   const [wallet, setWallet] = useState<string>('')
//   const [loading, setLoading] = useState(false)
//   const [error, setError] = useState<string | null>(null)

//   const handleSubmit = async () => {
//     if (amount <= 0) return setError('Enter a valid amount')
//     if (amount > balance) return setError('Insufficient balance')
//     if (!wallet) return setError('Wallet address required')

//     setLoading(true)
//     setError(null)
//     try {
//       await onWithdraw(amount, wallet)
//       onClose()
//     } catch (err: any) {
//       setError(err.message || 'Withdrawal failed')
//     } finally {
//       setLoading(false)
//     }
//   }

//   return (
//     <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
//       <div className="bg-slate-900 p-6 rounded-xl w-96">
//         <h2 className="text-xl font-bold mb-4">Withdraw</h2>
//         {error && <p className="text-red-500 mb-2">{error}</p>}
//         <input
//           type="number"
//           placeholder="Amount"
//           value={amount}
//           onChange={e => setAmount(parseFloat(e.target.value))}
//           className="w-full mb-2 p-2 rounded bg-slate-800 text-white"
//         />
//         <input
//           type="text"
//           placeholder="Wallet address"
//           value={wallet}
//           onChange={e => setWallet(e.target.value)}
//           className="w-full mb-4 p-2 rounded bg-slate-800 text-white"
//         />
//         <div className="flex justify-end gap-2">
//           <button onClick={onClose} className="px-4 py-2 rounded bg-gray-700">Cancel</button>
//           <button
//             onClick={handleSubmit}
//             disabled={loading}
//             className="px-4 py-2 rounded bg-purple-600 disabled:opacity-50"
//           >
//             {loading ? 'Processing...' : 'Withdraw'}
//           </button>
//         </div>
//       </div>
//     </div>
//   )
// }

'use client'

import { useState } from 'react'
import { Plus, X, AlertCircle, Check } from 'lucide-react'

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
        className="w-full bg-gradient-to-r from-blue-500 to-blue-500 hover:from-blue-600 hover:to-blue-600 text-white font-semibold py-3 rounded-xl transition flex items-center justify-center gap-2"
      >
        <Plus className="w-5 h-5" />
        Withdraw Funds
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 rounded-2xl border border-slate-800 max-w-md w-full max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-800">
              <h2 className="text-xl font-bold text-white">
                {step === 'amount' ? 'Withdraw Funds' : 'Withdrawal Submitted'}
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
                    <input
                      type="number"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="0.00"
                      min="0.01"
                      step="0.01"
                      className="w-full bg-slate-800 text-white pl-4 pr-4 py-4 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none transition text-2xl font-semibold"
                      autoFocus
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      Available balance: ${balance.toFixed(2)}
                    </p>
                  </div>

                  <div className="mb-6">
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Wallet Address
                    </label>
                    <input
                      type="text"
                      value={walletAddress}
                      onChange={(e) => setWalletAddress(e.target.value)}
                      placeholder="0x..."
                      className="w-full bg-slate-800 text-white pl-4 pr-4 py-4 rounded-xl border border-slate-700 focus:border-purple-500 focus:outline-none transition"
                    />
                  </div>

                  {error && (
                    <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-2 text-sm text-red-400">
                      <AlertCircle className="w-4 h-4 flex-shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <button
                    onClick={handleCreateWithdrawal}
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold py-4 rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <span className="flex items-center justify-center gap-2">
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Processing...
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
                        Withdrawal Submitted
                      </div>
                      <p className="text-sm text-slate-300">
                        Your withdrawal of ${parseFloat(amount).toFixed(2)} to wallet <br />
                        <span className="font-mono">{walletAddress}</span> is pending.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={resetModal}
                      className="flex-1 bg-slate-800 hover:bg-slate-700 text-white font-semibold py-3 rounded-xl transition"
                    >
                      Done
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
