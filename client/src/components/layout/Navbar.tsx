import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { CyberLogo } from '../common/CyberLogo';
import { 
  Shield, 
  Flag, 
  Trophy, 
  Flame, 
  Terminal, 
  LogOut, 
  LayoutDashboard, 
  User, 
  Menu, 
  X,
  Zap,
  Lock
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
    setUserDropdownOpen(false);
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
      isActive
        ? 'text-[#00FF88] bg-[#00FF88]/10 border border-[#00FF88]/30 shadow-[0_0_12px_rgba(0,255,136,0.15)]'
        : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
    }`;

  return (
    <header className="sticky top-0 z-50 w-full backdrop-blur-xl bg-[#060913]/90 border-b border-[#1E293B]">
      {/* Top micro alert ticker */}
      <div className="bg-[#090F1D] border-b border-[#1E293B]/60 text-[11px] py-1 px-4 flex justify-between items-center text-slate-400 font-mono">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00FF88] opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#00FF88]"></span>
          </span>
          <span className="text-slate-300">DEFCON 5</span>
          <span className="text-slate-600">|</span>
          <span className="text-[#00FF88]">CYBERNOVE PRODUCTION GRID ACTIVE</span>
        </div>
        <div className="hidden sm:flex items-center gap-4 text-slate-400">
          <span>PORT: 5000/TCP</span>
          <span>FLAGS: SHA-256 SALT VERIFIED</span>
          <span className="text-[#00F0FF]">FIRST BLOOD BONUSES LIVE</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <CyberLogo size="md" />

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-1.5 font-mono">
            <NavLink to="/challenges" className={navLinkClass}>
              <Flag className="w-4 h-4 text-[#00F0FF]" />
              <span>Challenges</span>
            </NavLink>
            <NavLink to="/competitions" className={navLinkClass}>
              <Flame className="w-4 h-4 text-[#F59E0B]" />
              <span>Competitions</span>
            </NavLink>
            <NavLink to="/leaderboard" className={navLinkClass}>
              <Trophy className="w-4 h-4 text-[#00FF88]" />
              <span>Leaderboard</span>
            </NavLink>
            {user && (
              <NavLink to="/dashboard" className={navLinkClass}>
                <LayoutDashboard className="w-4 h-4 text-[#8B5CF6]" />
                <span>Dashboard</span>
              </NavLink>
            )}
            {user?.role === 'ADMIN' && (
              <NavLink to="/admin" className={navLinkClass}>
                <Shield className="w-4 h-4 text-[#EF4444]" />
                <span className="text-[#EF4444]">Admin Ops</span>
              </NavLink>
            )}
          </nav>

          {/* Right Action Section */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-2.5 p-1.5 pr-3 rounded-xl bg-[#0D1527] border border-[#1E293B] hover:border-[#00FF88]/50 transition-colors"
                >
                  <img
                    src={user.avatar || '/avatars/cyber-1.svg'}
                    alt={user.username}
                    className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700"
                  />
                  <div className="flex flex-col text-left">
                    <span className="text-xs font-bold text-white font-mono flex items-center gap-1.5">
                      {user.username}
                      {user.role === 'ADMIN' && (
                        <span className="px-1 py-0.2 text-[9px] rounded bg-red-950/80 text-red-400 border border-red-700/60 font-mono">
                          ADMIN
                        </span>
                      )}
                    </span>
                    <span className="text-[10px] text-[#00FF88] font-mono">
                      {user.totalPoints ?? 0} PTS // #{user.rank ?? 1}
                    </span>
                  </div>
                </button>

                {/* Dropdown Menu */}
                {userDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-xl bg-[#0B1120] border border-[#1E293B] shadow-2xl py-2 z-50 font-mono text-xs">
                    <div className="px-4 py-2 border-b border-[#1E293B]/70 mb-1">
                      <div className="text-slate-400 text-[11px]">Logged in as</div>
                      <div className="font-bold text-white truncate">{user.email}</div>
                    </div>

                    <Link
                      to="/dashboard"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-slate-300 hover:text-white hover:bg-slate-800/60"
                    >
                      <LayoutDashboard className="w-4 h-4 text-[#8B5CF6]" />
                      Player Dashboard
                    </Link>

                    <Link
                      to={`/profile/${user.username}`}
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-slate-300 hover:text-white hover:bg-slate-800/60"
                    >
                      <User className="w-4 h-4 text-[#00F0FF]" />
                      Agent Profile
                    </Link>

                    {user.role === 'ADMIN' && (
                      <Link
                        to="/admin"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 text-red-400 hover:text-red-300 hover:bg-red-950/30"
                      >
                        <Shield className="w-4 h-4 text-red-500" />
                        Admin Command Center
                      </Link>
                    )}

                    <div className="border-t border-[#1E293B]/70 my-1"></div>

                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-4 py-2 text-red-400 hover:text-red-300 hover:bg-red-950/30 text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      Disconnect Session
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2.5 font-mono text-sm">
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#00FF88] text-black font-semibold hover:bg-[#00FF88]/90 transition-all shadow-[0_0_15px_rgba(0,255,136,0.3)]"
                >
                  <Zap className="w-4 h-4" />
                  <span>Join Arena</span>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile hamburger */}
          <div className="flex md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#1E293B] bg-[#0A0F1D] px-4 pt-3 pb-6 font-mono space-y-2">
          <Link
            to="/challenges"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-slate-200 rounded-lg hover:bg-slate-800"
          >
            <Flag className="w-4 h-4 text-[#00F0FF]" /> Challenges
          </Link>
          <Link
            to="/competitions"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-slate-200 rounded-lg hover:bg-slate-800"
          >
            <Flame className="w-4 h-4 text-[#F59E0B]" /> Competitions
          </Link>
          <Link
            to="/leaderboard"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-slate-200 rounded-lg hover:bg-slate-800"
          >
            <Trophy className="w-4 h-4 text-[#00FF88]" /> Leaderboard
          </Link>

          {user ? (
            <>
              <Link
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-slate-200 rounded-lg hover:bg-slate-800"
              >
                <LayoutDashboard className="w-4 h-4 text-[#8B5CF6]" /> Dashboard
              </Link>
              <Link
                to={`/profile/${user.username}`}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-slate-200 rounded-lg hover:bg-slate-800"
              >
                <User className="w-4 h-4 text-[#00F0FF]" /> Profile ({user.username})
              </Link>
              {user.role === 'ADMIN' && (
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-red-400 rounded-lg hover:bg-red-950/30"
                >
                  <Shield className="w-4 h-4 text-red-500" /> Admin Command Center
                </Link>
              )}
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 text-red-400 rounded-lg hover:bg-red-950/30 text-left"
              >
                <LogOut className="w-4 h-4" /> Disconnect
              </button>
            </>
          ) : (
            <div className="pt-2 flex flex-col gap-2">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="text-center py-2.5 rounded-lg border border-slate-700 text-slate-300"
              >
                Login
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="text-center py-2.5 rounded-lg bg-[#00FF88] text-black font-semibold"
              >
                Join Arena
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
