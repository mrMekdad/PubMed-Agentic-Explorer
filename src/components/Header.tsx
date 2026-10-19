import React, { useState } from 'react';
import { 
  Bookmark, 
  Sparkles, 
  BookOpen, 
  User as UserIcon, 
  LogOut, 
  Users, 
  CreditCard, 
  ChevronDown, 
  ShieldCheck, 
  UserPlus,
  LogIn,
  Share2
} from 'lucide-react';
import type { UserProfileData } from '../firebase';
import { ADMIN_EMAIL } from '../firebase';

interface HeaderProps {
  savedCount: number;
  onOpenSaved: () => void;
  userProfile: UserProfileData | null;
  onOpenAuth: (mode?: 'login' | 'signup') => void;
  onOpenPricing: () => void;
  onOpenAdmin: () => void;
  onSignOut: () => void;
  onOpenShare?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  savedCount,
  onOpenSaved,
  userProfile,
  onOpenAuth,
  onOpenPricing,
  onOpenAdmin,
  onSignOut,
}) => {
  const [showDropdown, setShowDropdown] = useState(false);

  const isAdmin = userProfile?.email === ADMIN_EMAIL || userProfile?.role === 'admin';

  return (
    <header className="border-b border-slate-200 bg-white sticky top-0 z-40 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* App Logo & Title */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-sm">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900 tracking-tight">
                PubMed Pertinence Ranker
              </h1>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                <Sparkles className="w-3 h-3 text-blue-500" /> Commercial Pro
              </span>
            </div>
            <p className="text-xs text-slate-500 hidden sm:block">
              Evidence-based ranking & classification of biomedical literature
            </p>
          </div>
        </div>

        {/* Right Nav: Pricing, Admin, Saved Library, Auth */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Admin shortcut if logged in as admin */}
          {isAdmin && (
            <button
              onClick={onOpenAdmin}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-slate-900 hover:bg-black rounded-lg transition-colors shadow-xs cursor-pointer"
              title="Admin: View all connected users and activity"
            >
              <Users className="w-3.5 h-3.5 text-emerald-400" />
              <span>Who Connected</span>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            </button>
          )}

          {/* Pricing Button */}
          <button
            onClick={onOpenPricing}
            className="hidden sm:flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <CreditCard className="w-3.5 h-3.5 text-indigo-600" />
            <span>Pricing</span>
          </button>

          {/* Formal Access Link Button */}
          {onOpenShare && (
            <button
              onClick={onOpenShare}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors shadow-2xs cursor-pointer"
              title="Get formal access link & custom domain instructions"
            >
              <Share2 className="w-3.5 h-3.5 text-blue-600" />
              <span className="hidden md:inline">Formal Link</span>
            </button>
          )}

          {/* Saved Library Button */}
          <button
            onClick={onOpenSaved}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors shadow-2xs relative cursor-pointer"
            title="Saved reading library"
          >
            <Bookmark className="w-4 h-4 text-slate-600" />
            <span className="hidden md:inline">Saved Library</span>
            {savedCount > 0 && (
              <span className="ml-1 px-1.5 py-0.2 bg-blue-600 text-white text-[10px] font-bold rounded-full">
                {savedCount}
              </span>
            )}
          </button>

          {/* User Account / Auth Trigger */}
          {userProfile ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowDropdown(!showDropdown)}
                className="flex items-center gap-2 p-1 pl-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-full transition-colors cursor-pointer"
              >
                {userProfile.photoURL ? (
                  <img
                    src={userProfile.photoURL}
                    alt={userProfile.displayName}
                    className="w-7 h-7 rounded-full object-cover border border-slate-200"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs">
                    {userProfile.displayName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="text-left hidden lg:block pr-1">
                  <div className="text-xs font-bold text-slate-900 leading-tight">
                    {userProfile.displayName}
                  </div>
                  <span className={`text-[10px] font-bold uppercase ${
                    userProfile.plan === 'enterprise' 
                      ? 'text-purple-600'
                      : userProfile.plan === 'pro'
                      ? 'text-indigo-600'
                      : 'text-slate-500'
                  }`}>
                    {userProfile.plan} Tier
                  </span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 mr-1" />
              </button>

              {/* User Dropdown Menu */}
              {showDropdown && (
                <div
                  className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in zoom-in-95"
                  onMouseLeave={() => setShowDropdown(false)}
                >
                  <div className="px-4 py-2 border-b border-slate-100">
                    <div className="font-bold text-xs text-slate-900">{userProfile.displayName}</div>
                    <div className="text-[11px] text-slate-500 font-mono truncate">{userProfile.email}</div>
                    <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-600">
                      <span className="font-semibold">{userProfile.institution || 'Individual Researcher'}</span>
                    </div>
                  </div>

                  <div className="py-1">
                    <button
                      onClick={() => {
                        setShowDropdown(false);
                        onOpenPricing();
                      }}
                      className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      <CreditCard className="w-4 h-4 text-indigo-600" />
                      <span>Commercial Plan ({userProfile.plan.toUpperCase()})</span>
                    </button>

                    {onOpenShare && (
                      <button
                        onClick={() => {
                          setShowDropdown(false);
                          onOpenShare();
                        }}
                        className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                      >
                        <Share2 className="w-4 h-4 text-blue-600" />
                        <span>Formal Access Link & Domain</span>
                      </button>
                    )}

                    {isAdmin && (
                      <button
                        onClick={() => {
                          setShowDropdown(false);
                          onOpenAdmin();
                        }}
                        className="w-full text-left px-4 py-2 text-xs text-slate-900 font-bold bg-slate-50 hover:bg-slate-100 flex items-center gap-2 cursor-pointer"
                      >
                        <Users className="w-4 h-4 text-emerald-600" />
                        <span>Admin: Who Connected & Leads</span>
                      </button>
                    )}
                  </div>

                  <div className="border-t border-slate-100 pt-1">
                    <button
                      onClick={() => {
                        setShowDropdown(false);
                        onSignOut();
                      }}
                      className="w-full text-left px-4 py-2 text-xs text-red-600 hover:bg-red-50 flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => onOpenAuth('login')}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                Log In
              </button>
              <button
                onClick={() => onOpenAuth('signup')}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer flex items-center gap-1"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Create Account</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
