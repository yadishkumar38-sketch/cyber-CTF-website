import React from 'react';
import { Link } from 'react-router-dom';
import { CyberLogo } from '../common/CyberLogo';
import { Shield, Terminal, Globe, Heart, Lock } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-[#050811] border-t border-[#1E293B] font-mono text-slate-400 text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand Info */}
          <div className="md:col-span-2 space-y-4">
            <CyberLogo size="md" />
            <p className="text-slate-400 text-sm max-w-md leading-relaxed">
              CyberNove is a modern cybersecurity Capture The Flag platform engineered for hosting authorized competitions, security research, adversarial simulation, and skills verification.
            </p>
            <div className="flex items-center gap-2 text-xs text-[#00FF88]">
              <span className="h-2 w-2 rounded-full bg-[#00FF88] animate-pulse"></span>
              <span>Grid Node: cn-us-east-cluster-01 // Uptime: 99.98%</span>
            </div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0F172A] border border-[#1E293B] text-[11px] text-slate-400">
              <Lock className="w-3.5 h-3.5 text-[#00F0FF]" />
              <span>Strictly Authorized Security Training & CTF Play Only</span>
            </div>
          </div>

          {/* Quick Nav */}
          <div>
            <h4 className="text-white font-bold text-sm tracking-wider uppercase mb-4 text-[#00F0FF]">
              // Arena Operations
            </h4>
            <ul className="space-y-2.5">
              <li>
                <Link to="/challenges" className="hover:text-[#00FF88] transition-colors">
                  &gt; Challenge Explorer
                </Link>
              </li>
              <li>
                <Link to="/competitions" className="hover:text-[#00FF88] transition-colors">
                  &gt; Active Tournaments
                </Link>
              </li>
              <li>
                <Link to="/leaderboard" className="hover:text-[#00FF88] transition-colors">
                  &gt; Global Scoreboard
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-[#00FF88] transition-colors">
                  &gt; Player Console
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal / Rules */}
          <div>
            <h4 className="text-white font-bold text-sm tracking-wider uppercase mb-4 text-[#00FF88]">
              // Rules of Engagement
            </h4>
            <ul className="space-y-2.5">
              <li>
                <span className="text-slate-400 hover:text-slate-200 cursor-pointer">
                  &gt; Anti-Bruteforce Policy
                </span>
              </li>
              <li>
                <span className="text-slate-400 hover:text-slate-200 cursor-pointer">
                  &gt; Flag Sharing Prohibited
                </span>
              </li>
              <li>
                <span className="text-slate-400 hover:text-slate-200 cursor-pointer">
                  &gt; Ethical Disclosure Rules
                </span>
              </li>
              <li>
                <span className="text-slate-400 hover:text-slate-200 cursor-pointer">
                  &gt; Privacy & Telemetry
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-[#1E293B] flex flex-col sm:flex-row justify-between items-center gap-4 text-[11px]">
          <div>
            &copy; {new Date().getFullYear()} <span className="text-white font-bold">CyberNove CTF</span>. "Think. Exploit. Capture. Conquer."
          </div>
          <div className="flex items-center gap-4">
            <span className="text-slate-400">ENGINEERED BY CYBERNOVE RED TEAM</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
