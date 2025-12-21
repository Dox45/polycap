'use client'

import { createClient } from '@/lib/supabase/client'
import { Profile } from '@/types'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { User, LogOut, Menu, X, Wallet, Trophy } from 'lucide-react'

interface NavbarProps {
  profile: Profile | null
}

export default function Navbar({ profile: initialProfile }: NavbarProps) {
  const [profile, setProfile] = useState<Profile | null>(initialProfile)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  const router = useRouter()
  const pathname = usePathname()
  const supabase = createClient()

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 20)
    }

    window.addEventListener('scroll', onScroll)
    onScroll()

    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const fetchProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single()

        if (data) setProfile(data)
      }
    }

    fetchProfile()

    const channel = supabase
      .channel('profile-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${initialProfile?.id}`,
        },
        (payload) => {
          setProfile(payload.new as Profile)
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase, initialProfile?.id])

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  const isActive = (path: string) => pathname === path

  return (
    // <nav className="bg-[rgba(20,23,25,0.4)] backdrop-blur-lg/95 border-b border-slate-800 sticky top-0 z-50">
    <nav
      className={`sticky top-0 z-50 transition-all duration-300
    ${scrolled
          ? 'bg-slate-900/70 backdrop-blur-md border-b border-slate-800'
          : 'bg-transparent backdrop-blur-none border-b border-transparent'
        }
  `}
    >

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/markets" className="flex items-center gap-2">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-gray[300] rounded-xl flex items-center justify-center">
              <span className="text-xl font-bold text-white">P</span>
            </div>
            <span className="text-xl font-bold bg-white bg-clip-text text-transparent">
              PolyCap
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-6">
            <Link
              href="/markets"
              className={`text-sm font-medium transition ${isActive('/markets')
                ? 'text-blue-400'
                : 'text-slate-300 hover:text-white'
                }`}
            >
              Markets
            </Link>
            <Link
              href="/p2p"
              className={`text-sm font-medium transition ${isActive('/p2p')
                ? 'text-purple-400'
                : 'text-slate-300 hover:text-white'
                }`}
            >
              P2P
            </Link>
            <Link
              href="/create-market"
              className={`text-sm font-medium transition ${isActive('/create-market')
                ? 'text-blue-400'
                : 'text-slate-300 hover:text-white'
                }`}
            >
              Create Market
            </Link>
            <Link
              href="/leaderboard"
              className={`flex items-center gap-2 text-sm font-medium transition ${isActive('/leaderboard')
                ? 'text-blue-400'
                : 'text-slate-300 hover:text-white'
                }`}
            >
              Leaderboard
            </Link>
            {profile?.is_admin && (
              <Link
                href="/admin"
                className={`text-sm font-medium transition ${isActive('/admin')
                  ? 'text-purple-400'
                  : 'text-slate-300 hover:text-white'
                  }`}
              >
                Admin
              </Link>
            )}
          </div>

          {/* Desktop User Menu */}
          <div className="hidden md:flex items-center gap-4">
            {/* Balance Display */}
            <Link
              href="/profile"
              className="bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-lg transition flex items-center gap-2"
            >
              <Wallet className="w-4 h-4 text-blue-400" />
              <div className="text-sm">
                <div className="text-slate-400 text-xs">Balance</div>
                <div className="font-semibold text-white">
                  ${profile?.balance?.toFixed(2) || '0.00'}
                </div>
              </div>
            </Link>

            {/* User Dropdown */}
            <div className="relative group">
              <button className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 px-3 py-2 rounded-lg transition">
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.full_name || 'User'}
                    className="w-8 h-8 rounded-full"
                  />
                ) : (
                  <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center">
                    <User className="w-5 h-5 text-white" />
                  </div>
                )}
                <span className="text-sm font-medium text-white max-w-[100px] truncate">
                  {profile?.full_name || profile?.email?.split('@')[0] || 'User'}
                </span>
              </button>

              {/* Dropdown Menu */}
              <div className="absolute right-0 mt-2 w-48 bg-slate-800 border border-slate-700 rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                <Link
                  href="/profile"
                  className="block px-4 py-3 text-sm text-slate-300 hover:bg-slate-700 hover:text-white transition"
                >
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Profile
                  </div>
                </Link>
                <button
                  onClick={handleSignOut}
                  className="w-full text-left px-4 py-3 text-sm text-red-400 hover:bg-slate-700 transition flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-slate-300 hover:text-white transition"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-black border-t border-slate-700">
          <div className="px-4 py-4 space-y-3">
            <Link
              href="/markets"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-4 py-2 rounded-lg text-sm font-medium transition ${isActive('/markets')
                ? 'text-blue-400'
                : 'text-slate-300 hover:bg-slate-700 text-white'
                }`}
            >
              Markets
            </Link>
            <Link
              href="/p2p"
              className={`block px-4 py-2 rounded-lg text-sm font-medium transition  ${isActive('/p2p')
                ? 'text-blue-400'
                : 'text-slate-300 hover:bg-slate-700 text-white'
                }`}
            >
              P2P
            </Link>
            <Link
              href="/create-market"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-4 py-2 rounded-lg text-sm font-medium transition ${isActive('/create-market')
                ? 'text-blue-400'
                : 'text-slate-300 hover:bg-slate-700 text-white'
                }`}
            >
              Create Market
            </Link>
            <Link
              href="/leaderboard"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 ${isActive('/leaderboard')
                ? 'text-blue-400'
                : 'text-slate-300 hover:bg-slate-700 text-white'
                }`}
            >
              Leaderboard
            </Link>
            {profile?.is_admin && (
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-4 py-2 rounded-lg text-sm font-medium transition ${isActive('/admin')
                  ? 'text-blue-400'
                  : 'text-slate-300 hover:bg-slate-700 text-white'
                  }`}
              >
                Admin
              </Link>
            )}
            <Link
              href="/profile"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-4 py-2 rounded-lg text-sm font-medium transition ${isActive('/profile')
                ? 'text-blue-400'
                : 'text-slate-300 hover:bg-slate-700 text-white'
                }`}
            >
              Profile
            </Link>
            <div className="px-4 py-2 bg-[rgba(20,23,25,0.4)] backdrop-blur-lg rounded-lg">
              <div className="text-xs text-slate-400 mb-1">Balance</div>
              <div className="text-lg font-semibold text-white">
                ${profile?.balance?.toFixed(2) || '0.00'}
              </div>
            </div>
            <button
              onClick={() => {
                setMobileMenuOpen(false)
                handleSignOut()
              }}
              className="w-full text-left px-4 py-2 rounded-lg text-sm font-medium text-red-400 hover:bg-slate-700 transition flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      )}
    </nav>
  )
}