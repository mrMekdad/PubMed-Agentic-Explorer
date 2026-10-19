import React, { useState } from 'react';
import { 
  X, 
  Sparkles, 
  ShieldCheck, 
  BookOpen, 
  Building2, 
  Stethoscope, 
  Check, 
  ArrowRight,
  UserPlus,
  LogIn
} from 'lucide-react';
import { loginWithGoogle, syncUserProfile, recordUserConnection, type UserProfileData } from '../firebase';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (profile: UserProfileData) => void;
  defaultMode?: 'login' | 'signup';
  onRequestCheckout?: (plan: 'pro' | 'enterprise', billingCycle: 'monthly' | 'annual') => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onAuthSuccess,
  defaultMode = 'signup',
  onRequestCheckout,
}) => {
  const [mode, setMode] = useState<'login' | 'signup'>(defaultMode);
  const [institution, setInstitution] = useState('');
  const [specialty, setSpecialty] = useState('Biomedical Research');
  const [selectedPlan, setSelectedPlan] = useState<'starter' | 'pro' | 'enterprise'>('pro');
  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleGoogleAuth = async () => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const user = await loginWithGoogle();
      
      // If paid tier is selected on sign up, set initial as starter until Stripe checkout completes
      const isPaid = mode === 'signup' && (selectedPlan === 'pro' || selectedPlan === 'enterprise');
      const initialPlan = isPaid ? 'starter' : (mode === 'signup' ? selectedPlan : undefined);

      // Sync profile with entered institution / specialty / plan
      const profile = await syncUserProfile(user, {
        institution: institution.trim() || undefined,
        specialty: specialty.trim() || undefined,
        plan: initialPlan,
      });

      // Record connection log so admin can track who connected!
      await recordUserConnection(user, profile.plan);

      onAuthSuccess(profile);
      onClose();

      // If user selected a paid account on signup, redirect them to Stripe checkout!
      if (isPaid && onRequestCheckout) {
        onRequestCheckout(selectedPlan as 'pro' | 'enterprise', 'monthly');
      }
    } catch (err: any) {
      console.error('Authentication error:', err);
      if (err.code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in popup was closed before completion. Please try again.');
      } else {
        setAuthError(err.message || 'Authentication failed. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl overflow-hidden flex flex-col">
        {/* Header Banner */}
        <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-900 p-6 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-white/70 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2 mb-2">
            <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-xs font-semibold tracking-wider uppercase text-blue-200">
                Commercial SaaS Literature Suite
              </span>
              <h2 className="text-lg sm:text-xl font-bold leading-tight">
                {mode === 'signup' ? 'Create Your Researcher Account' : 'Welcome Back to PubMed Ranker'}
              </h2>
            </div>
          </div>
          <p className="text-xs text-blue-100/90 max-w-md">
            Unlock AI evidence synthesis, clinical pertinence classification, full citation networks, and saved literature workspaces.
          </p>

          {/* Mode switch tabs */}
          <div className="flex items-center gap-2 mt-4 pt-3 border-t border-white/15">
            <button
              onClick={() => setMode('signup')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                mode === 'signup'
                  ? 'bg-white text-blue-900 shadow-xs'
                  : 'text-blue-100 hover:bg-white/10'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Create Account</span>
            </button>
            <button
              onClick={() => setMode('login')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-blue-900 shadow-xs'
                  : 'text-blue-100 hover:bg-white/10'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          </div>
        </div>

        {/* Form Body */}
        <div className="p-5 sm:p-6 space-y-4">
          {authError && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs">
              {authError}
            </div>
          )}

          {mode === 'signup' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 text-blue-600" />
                  Institution, Hospital or Organization (Optional)
                </label>
                <input
                  type="text"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="e.g. Stanford Medicine, Mayo Clinic, Harvard..."
                  className="w-full text-xs sm:text-sm px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                  <Stethoscope className="w-3.5 h-3.5 text-teal-600" />
                  Primary Clinical / Research Domain
                </label>
                <select
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  className="w-full text-xs sm:text-sm px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Cardiology & Vascular Medicine">Cardiology & Vascular Medicine</option>
                  <option value="Oncology & Hematology">Oncology & Hematology</option>
                  <option value="Immunology & Infectious Disease">Immunology & Infectious Disease</option>
                  <option value="Neurology & Neurobiology">Neurology & Neurobiology</option>
                  <option value="Genomics & Precision Medicine">Genomics & Precision Medicine</option>
                  <option value="Pharmacology & Drug Discovery">Pharmacology & Drug Discovery</option>
                  <option value="General Internal Medicine">General Internal Medicine</option>
                  <option value="Biomedical Research">Biomedical Research (General)</option>
                </select>
              </div>

              {/* Tier Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    Select Starting Commercial Tier
                  </span>
                  <span className="text-[10px] text-indigo-700 font-semibold bg-indigo-50 px-2 py-0.5 rounded">
                    Stripe Live Connected
                  </span>
                </label>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setSelectedPlan('starter')}
                    className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all ${
                      selectedPlan === 'starter'
                        ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-500'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="font-bold text-slate-900 text-xs">Starter</div>
                    <div className="text-[10px] text-slate-500">10 searches / day</div>
                    <div className="mt-1 font-mono font-bold text-slate-700">$0 / mo</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedPlan('pro')}
                    className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all relative ${
                      selectedPlan === 'pro'
                        ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-500'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <span className="absolute top-1 right-1 text-[8px] font-bold px-1 py-0.1 rounded bg-indigo-600 text-white uppercase">
                      Popular
                    </span>
                    <div className="font-bold text-indigo-900 text-xs">Pro</div>
                    <div className="text-[10px] text-indigo-700">Unlimited + AI</div>
                    <div className="mt-1 font-mono font-bold text-indigo-900">$29 / mo</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedPlan('enterprise')}
                    className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all ${
                      selectedPlan === 'enterprise'
                        ? 'border-purple-600 bg-purple-50/70 ring-1 ring-purple-500'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="font-bold text-purple-900 text-xs">Enterprise</div>
                    <div className="text-[10px] text-purple-700">Multi-seat lab</div>
                    <div className="mt-1 font-mono font-bold text-purple-900">$99 / mo</div>
                  </button>
                </div>
                {selectedPlan !== 'starter' && (
                  <p className="text-[11px] text-indigo-700 mt-2 bg-indigo-50/70 border border-indigo-100 rounded-md p-1.5 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span>Paid accounts automatically redirect to Stripe checkout to activate your subscription.</span>
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Feature Highlights */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1.5">
            <div className="font-bold text-slate-800 text-[11px] uppercase tracking-wider mb-1">
              Included with Your Account:
            </div>
            <div className="flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Live NCBI PubMed E-utilities search with multi-tier pertinence scoring</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Gemini 3.8 Flash AI Synthesis & PICO extraction</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Full citation exports in BibTeX, APA, AMA, and CSV formats</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Persistent cloud saved library synced across all devices</span>
            </div>
          </div>

          {/* Primary Action Button */}
          <button
            type="button"
            disabled={isLoading}
            onClick={handleGoogleAuth}
            className="w-full flex items-center justify-center gap-3 px-5 py-3 rounded-xl bg-slate-900 hover:bg-black text-white font-semibold text-sm shadow-md transition-all cursor-pointer disabled:opacity-60"
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
            )}
            <span>
              {isLoading
                ? 'Connecting to Google & Firebase...'
                : mode === 'signup'
                ? 'Sign Up with Google Account'
                : 'Sign In with Google Account'}
            </span>
          </button>

          {/* Safe Privacy Assurance */}
          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Secure Firebase Authentication. Your email is never shared.</span>
          </div>
        </div>
      </div>
    </div>
  );
};
