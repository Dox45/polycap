'use client'

import { createClient } from '@/lib/supabase/client'
import { Profile } from '@/types'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { User, LogOut, Menu, X, Wallet, Trophy, TrendingUp } from 'lucide-react'
import WalletModal from './WalletModal'

interface NavbarProps {
  profile: Profile | null
}

export default function Navbar({ profile: initialProfile }: NavbarProps) {
  const [profile, setProfile] = useState<Profile | null>(initialProfile)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false)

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
      className={`sticky top-0 z-50 transition-all duration-500
    ${scrolled
          ? 'bg-[#0a0a0b]/40 backdrop-blur-xl border-b border-white/5 shadow-[0_4px_30px_rgba(0,0,0,0.1)]'
          : 'bg-transparent backdrop-blur-none border-b border-transparent'
        }
  `}
    >

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <Link href="/markets" className="flex items-center gap-3 group">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-blue-600 rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(147,51,234,0.3)] group-hover:scale-110 transition-transform duration-500">
              <span className="text-xl font-black text-white italic">P</span>
            </div>
            <span className="text-2xl font-black tracking-tighter bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent group-hover:to-white transition-all duration-500">
              PolyCap
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-1">
            {[
              { name: 'Markets', path: '/markets' },
              { name: 'P2P', path: '/p2p' },
              { name: 'Create', path: '/create-market' },
              { name: 'Leaderboard', path: '/leaderboard', icon: Trophy },
              ...(profile?.is_admin ? [{ name: 'Admin', path: '/admin' }] : [])
            ].map((link) => (
              <Link
                key={link.path}
                href={link.path}
                className={`relative px-4 py-2 text-sm font-bold transition-all duration-300 group ${isActive(link.path)
                  ? 'text-white'
                  : 'text-slate-400 hover:text-white'
                  }`}
              >
                <div className="flex items-center gap-2">
                  {link.icon && <link.icon className={`w-4 h-4 ${isActive(link.path) ? 'text-purple-400' : ''}`} />}
                  <span>{link.name}</span>
                </div>
                {isActive(link.path) && (
                  <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-[2px] bg-purple-500 rounded-full shadow-[0_0_8px_rgba(168,85,247,0.8)]" />
                )}
                {!isActive(link.path) && (
                  <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0 h-[2px] bg-white group-hover:w-4 transition-all duration-300 rounded-full opacity-50" />
                )}
              </Link>
            ))}
          </div>

          {/* Desktop User Menu */}
          <div className="hidden md:flex items-center gap-4">
            {profile ? (
              <>
                {/* Balance Display -> Wallet Trigger */}
                <button
                  onClick={() => setIsWalletModalOpen(true)}
                  className="group relative px-4 py-2 rounded-2xl bg-white/[0.03] border border-white/10 hover:bg-white/[0.06] hover:border-white/20 transition-all duration-300 overflow-hidden"
                >
                  <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="flex items-center gap-3">
                    <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400">
                      <Wallet className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 font-black uppercase tracking-widest leading-none mb-0.5">Vault</div>
                      <div className="font-mono text-sm font-bold text-white leading-none">
                        ${profile?.balance?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </div>
                  </div>
                </button>

                <WalletModal
                  profile={profile}
                  isOpen={isWalletModalOpen}
                  onClose={() => setIsWalletModalOpen(false)}
                />

                {/* User Dropdown */}
                <div className="relative group">
                  <button className="flex items-center gap-3 px-2 py-2 pr-4 rounded-2xl bg-white/[0.03] border border-white/10 hover:bg-white/[0.06] hover:border-white/20 transition-all duration-300">
                    <div className="relative">
                      {profile?.avatar_url ? (
                        <img
                          src={profile.avatar_url}
                          alt={profile.full_name || 'User'}
                          className="w-9 h-9 rounded-xl object-cover ring-1 ring-white/10 group-hover:ring-purple-500/50 transition-all"
                        />
                      ) : (
                        <div className="w-9 h-9 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                          <User className="w-5 h-5 text-white" />
                        </div>
                      )}
                      <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-[#0a0a0b] rounded-full shadow-lg" />
                    </div>
                    <div className="flex flex-col items-start">
                      <span className="text-xs font-black text-white max-w-[80px] truncate leading-tight">
                        {(profile?.full_name || profile?.email?.split('@')[0] || 'Explorer').toUpperCase()}
                      </span>
                      <span className="text-[9px] text-slate-500 font-bold uppercase tracking-tighter leading-tight">PREDICTOR</span>
                    </div>
                  </button>

                  {/* Dropdown Menu */}
                  <div className="absolute right-0 mt-3 w-56 bg-[#121214]/95 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 z-50 overflow-hidden">
                    <div className="p-2 space-y-1">
                      <Link
                        href="/profile"
                        className="flex items-center gap-3 px-4 py-3 text-sm font-bold text-slate-300 hover:text-white hover:bg-white/5 rounded-xl transition"
                      >
                        <User className="w-4 h-4 text-purple-400" />
                        My Account
                      </Link>
                      <div className="h-px bg-white/5 mx-2" />
                      <button
                        onClick={handleSignOut}
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-red-400/80 hover:text-red-400 hover:bg-red-400/5 rounded-xl transition"
                      >
                        <LogOut className="w-4 h-4" />
                        Disconnect
                      </button>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <Link
                href="/login"
                className="group relative px-8 py-3 rounded-2xl font-black text-white uppercase tracking-[0.2em] transition-all duration-500 overflow-hidden shadow-[0_0_30px_rgba(168,85,247,0.2)]"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-blue-600" />
                <span className="relative z-10">Get Started</span>
              </Link>
            )}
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
        <div className="md:hidden bg-[#0a0a0b]/95 backdrop-blur-xl border-t border-white/5 animate-in slide-in-from-top duration-300">
          <div className="px-4 py-6 space-y-3">
            <Link
              href="/markets"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-4 py-3 rounded-xl text-sm font-bold transition flex items-center gap-3 ${isActive('/markets')
                ? 'text-white bg-white/5'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
            >
              <Trophy className={`w-4 h-4 ${isActive('/markets') ? 'text-purple-400' : ''}`} />
              Markets
            </Link>
            {profile ? (
              <>
                <Link
                  href="/p2p"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-4 py-3 rounded-xl text-sm font-bold transition flex items-center gap-3 ${isActive('/p2p')
                    ? 'text-white bg-white/5'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                    }`}
                >
                  <TrendingUp className={`w-4 h-4 ${isActive('/p2p') ? 'text-blue-400' : ''}`} />
                  P2P Exchange
                </Link>
                <Link
                  href="/create-market"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-4 py-3 rounded-xl text-sm font-bold transition flex items-center gap-3 ${isActive('/create-market')
                    ? 'text-white bg-white/5'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                    }`}
                >
                  <User className={`w-4 h-4 ${isActive('/create-market') ? 'text-green-400' : ''}`} />
                  Create Market
                </Link>
                <Link
                  href="/leaderboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-4 py-3 rounded-xl text-sm font-bold transition flex items-center gap-3 ${isActive('/leaderboard')
                    ? 'text-white bg-white/5'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                    }`}
                >
                  <Trophy className={`w-4 h-4 ${isActive('/leaderboard') ? 'text-yellow-400' : ''}`} />
                  Leaderboard
                </Link>
                {profile?.is_admin && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`block px-4 py-3 rounded-xl text-sm font-bold transition ${isActive('/admin')
                      ? 'text-white bg-white/5'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                      }`}
                  >
                    Admin Console
                  </Link>
                )}
                <div className="h-px bg-white/5 mx-2 my-2" />
                <Link
                  href="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-4 py-3 rounded-xl text-sm font-bold transition flex items-center gap-3 ${isActive('/profile')
                    ? 'text-white bg-white/5'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                    }`}
                >
                  <User className="w-4 h-4 text-purple-400" />
                  My Profile
                </Link>
                <div className="px-4 py-4 bg-white/[0.03] border border-white/5 rounded-2xl">
                  <div className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1">Balance</div>
                  <div className="text-xl font-mono font-bold text-white">
                    ${profile?.balance?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
                  </div>
                </div>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false)
                    handleSignOut()
                  }}
                  className="w-full text-left px-4 py-3 rounded-xl text-sm font-bold text-red-400 hover:bg-red-400/5 transition flex items-center gap-3"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </>
            ) : (
              <div className="pt-4">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block w-full py-4 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-black uppercase tracking-[0.2em] text-center shadow-lg"
                >
                  Sign In
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  )
}