'use client'

import { createClient } from '@/lib/supabase/client'
import { useRouter, useSearchParams } from 'next/navigation'
import { useState, Suspense } from 'react'
import Link from 'next/link'
import { Eye, EyeOff } from 'lucide-react'

function LoginContent() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isSignUp, setIsSignUp] = useState(false)
  const [isForgotPassword, setIsForgotPassword] = useState(false)
  const [email, setEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const router = useRouter()
  const searchParams = useSearchParams()
  const next = searchParams.get('next')
  const supabase = createClient()

  const handleEmailAuth = async () => {
    try {
      setLoading(true)
      setError(null)
      setSuccess(null)

      if (isForgotPassword) {
        if (!email) {
          setError('Please enter your email address')
          return
        }

        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth/callback?next=/update-password`,
        })

        if (error) {
          setError(error.message)
        } else {
          setSuccess('Check your email for the password reset link!')
        }
        return
      }

      if (!email || !password) {
        setError('Please fill in all fields')
        return
      }

      if (isSignUp && !fullName) {
        setError('Please enter your full name')
        return
      }

      if (isSignUp && fullName.length < 2) {
        setError('Full name must be at least 2 characters')
        return
      }

      if (isSignUp && password !== confirmPassword) {
        setError('Passwords do not match')
        return
      }

      if (password.length < 6) {
        setError('Password must be at least 6 characters')
        return
      }

      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            data: { full_name: fullName },
          },
        })

        if (error) {
          setError(error.message)
        } else {
          if (data.user) {
            const { error: profileError } = await supabase.from('profiles').insert({
              id: data.user.id,
              full_name: fullName,
              email,
              is_admin: false,
              balance: 0,
              total_trades: 0,
              total_winnings: 0,
              avatar_url: null,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })

            if (profileError) console.error('Profile creation error:', profileError)
          }
          setSuccess('Check your email for the confirmation link!')
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) {
          setError('Invalid email or password')
        } else {
          router.push(next || '/markets')
        }
      }
    } catch (error) {
      console.error(error)
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleEmailAuth()
  }

  const toggleMode = () => {
    setIsSignUp(!isSignUp)
    setIsForgotPassword(false)
    setError(null)
    setSuccess(null)
    setFullName('')
    setPassword('')
    setConfirmPassword('')
  }

  const toggleForgotPassword = () => {
    setIsForgotPassword(!isForgotPassword)
    setIsSignUp(false)
    setError(null)
    setSuccess(null)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Glass Background Shapes */}
      <div className="absolute bg-black rounded-full blur-3xl animate-blob"></div>
      <div className="absolute bg-black rounded-full blur-3xl animate-blob animation-delay-2000"></div>

      {/* Glassmorphic Form */}
      <div className="relative w-full max-w-md p-8 rounded-3xl bg-white/10 border border-white/20 backdrop-blur-md shadow-lg text-white">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-white/20 rounded-2xl mx-auto flex items-center justify-center mb-4">
            <span className="text-3xl font-bold text-white">P</span>
          </div>
          <h1 className="text-4xl font-bold mb-1 bg-white bg-clip-text text-transparent">
            PolyCap
          </h1>
          <p className="text-slate-300 text-sm">Nigerian Prediction Markets</p>
          <p className="text-slate-400 text-xs mt-1">
            Trade on outcomes in school, politics & business
          </p>
        </div>

        <div className="space-y-4">
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 text-red-400 text-sm">
              {error}
            </div>
          )}
          {success && (
            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3 text-green-400 text-sm">
              {success}
            </div>
          )}

          {/* Inputs */}
          <div className="space-y-4">
            <InputField
              id="email"
              label="Email Address"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={setEmail}
              onKeyPress={handleKeyPress}
            />
            {isSignUp && (
              <InputField
                id="fullName"
                label="Full Name"
                type="text"
                placeholder="John Doe"
                value={fullName}
                onChange={setFullName}
                onKeyPress={handleKeyPress}
              />
            )}
            {!isForgotPassword && (
              <InputField
                id="password"
                label="Password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={setPassword}
                onKeyPress={handleKeyPress}
              />
            )}
            {!isForgotPassword && !isSignUp && (
              <div className="flex justify-end">
                <button
                  onClick={toggleForgotPassword}
                  className="text-xs text-blue-300 hover:text-blue-400 transition"
                >
                  Forgot password?
                </button>
              </div>
            )}
            {isSignUp && (
              <InputField
                id="confirmPassword"
                label="Confirm Password"
                type="password"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={setConfirmPassword}
                onKeyPress={handleKeyPress}
              />
            )}
          </div>

          <button
            onClick={handleEmailAuth}
            disabled={loading}
            className="w-full py-4 rounded-xl bg-black hover:to-blue-500 font-semibold shadow-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Processing...' : isForgotPassword ? 'Send Reset Link' : isSignUp ? 'Create Account' : 'Sign In'}
          </button>

          <div className="text-center space-y-2">
            <button
              onClick={toggleMode}
              className="text-sm text-blue-300 hover:text-blue-400 transition block w-full"
            >
              {isSignUp ? 'Already have an account? Sign in' : "Don't have an account? Sign up"}
            </button>
            {isForgotPassword && (
              <button
                onClick={toggleForgotPassword}
                className="text-sm text-blue-300 hover:text-blue-400 transition block w-full"
              >
                Back to Sign In
              </button>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 text-center text-xs text-slate-400">
          <p>
            By continuing, you agree to our <Link href='/tos' className="underline">Terms of Service</Link> and <Link href='/privacy' className="underline">Privacy Policy</Link>
          </p>
        </div>
      </div>
    </div>
  )
}

function InputField({
  id,
  label,
  type,
  placeholder,
  value,
  onChange,
  onKeyPress,
}: {
  id: string
  label: string
  type: string
  placeholder: string
  value: string
  onChange: (val: string) => void
  onKeyPress: (e: React.KeyboardEvent) => void
}) {
  const [showPassword, setShowPassword] = useState(false)
  const isPassword = type === 'password'
  const inputType = isPassword ? (showPassword ? 'text' : 'password') : type

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-300 mb-2">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={inputType}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyPress={onKeyPress}
          placeholder={placeholder}
          className={`w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent backdrop-blur-sm transition ${isPassword ? 'pr-12' : ''
            }`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-white transition"
          >
            {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        )}
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin" />
      </div>
    }>
      <LoginContent />
    </Suspense>
  )
}
