import React, { useState } from 'react';
import { 
  X, 
  Check, 
  Sparkles, 
  ShieldCheck, 
  Zap, 
  Layers, 
  ArrowRight,
  CreditCard,
  Lock
} from 'lucide-react';
import { updateUserPlan, type UserProfileData } from '../firebase';

interface PricingModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfileData | null;
  onPlanUpdated: (newPlan: 'starter' | 'pro' | 'enterprise') => void;
  onPromptAuth: () => void;
  onRequestCheckout: (plan: 'pro' | 'enterprise', billingCycle: 'monthly' | 'annual') => void;
}

export const PricingModal: React.FC<PricingModalProps> = ({
  isOpen,
  onClose,
  userProfile,
  onPlanUpdated,
  onPromptAuth,
  onRequestCheckout,
}) => {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [upgradingPlan, setUpgradingPlan] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const currentPlan = userProfile?.plan || 'starter';

  const handleSelectPlan = async (plan: 'starter' | 'pro' | 'enterprise') => {
    if (!userProfile) {
      onClose();
      onPromptAuth();
      return;
    }

    if (plan === currentPlan) return;

    if (plan === 'pro' || plan === 'enterprise') {
      onClose();
      onRequestCheckout(plan, billingCycle);
      return;
    }

    setUpgradingPlan(plan);
    try {
      await updateUserPlan(userProfile.id, plan);
      onPlanUpdated(plan);
      setSuccessMessage(`Successfully updated your commercial license to the ${plan.toUpperCase()} plan!`);
      setTimeout(() => {
        setSuccessMessage(null);
        onClose();
      }, 2000);
    } catch (err: any) {
      console.error('Plan update failed:', err);
      alert('Could not update subscription plan: ' + err.message);
    } finally {
      setUpgradingPlan(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 text-center relative bg-gradient-to-b from-blue-50/60 to-white">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700 bg-blue-100/70 px-3 py-1 rounded-full inline-block mb-2">
            Commercial Researcher Licensing
          </span>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Plans Designed for Biomedical Investigators & Clinicians
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-xl mx-auto mt-1">
            Choose the right tier to access live PubMed E-utilities ranking, Gemini 3.8 Flash evidence synthesis, and institutional citation export.
          </p>

          {/* Monthly / Annual toggle */}
          <div className="flex items-center justify-center gap-2 mt-4">
            <button
              onClick={() => setBillingCycle('monthly')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                billingCycle === 'monthly'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Monthly Billing
            </button>
            <button
              onClick={() => setBillingCycle('annual')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-1 ${
                billingCycle === 'annual'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <span>Annual Billing</span>
              <span className="px-1.5 py-0.2 rounded text-[10px] bg-emerald-100 text-emerald-800 font-bold">
                Save 20%
              </span>
            </button>
          </div>
        </div>

        {/* Success toast */}
        {successMessage && (
          <div className="mx-6 mt-4 p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Pricing Cards Grid */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4 overflow-y-auto flex-1">
          {/* Plan 1: Free Starter */}
          <div className={`p-5 rounded-xl border flex flex-col justify-between transition-all ${
            currentPlan === 'starter'
              ? 'border-blue-500 bg-blue-50/30 ring-1 ring-blue-500'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}>
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-bold text-slate-900 text-base">Free Starter</h3>
                {currentPlan === 'starter' && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800 uppercase">
                    Current
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mb-4">
                Essential literature exploration for individual students & fellows.
              </p>

              <div className="font-mono text-2xl font-bold text-slate-900 mb-4">
                $0 <span className="text-xs font-normal text-slate-500 font-sans">/ month</span>
              </div>

              <div className="space-y-2 text-xs text-slate-700 mb-6">
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>10 searches per day</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>PubMed Pertinence Index</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>APA & AMA Citation copies</span>
                </div>
                <div className="flex items-center gap-2 text-slate-400">
                  <span className="w-4 text-center">—</span>
                  <span>AI Evidence Synthesis (Limited)</span>
                </div>
              </div>
            </div>

            <button
              disabled={currentPlan === 'starter' || upgradingPlan !== null}
              onClick={() => handleSelectPlan('starter')}
              className="w-full py-2.5 px-4 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {currentPlan === 'starter' ? 'Active Tier' : 'Downgrade to Starter'}
            </button>
          </div>

          {/* Plan 2: Pro Researcher */}
          <div className={`p-5 rounded-xl border flex flex-col justify-between transition-all relative shadow-sm ${
            currentPlan === 'pro'
              ? 'border-indigo-600 bg-indigo-50/30 ring-2 ring-indigo-500'
              : 'border-indigo-300 bg-white hover:border-indigo-500'
          }`}>
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-indigo-600 text-white text-[10px] uppercase font-bold tracking-wider px-3 py-0.5 rounded-full shadow-2xs">
              Recommended for Researchers
            </span>

            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-bold text-indigo-950 text-base">Pro Researcher</h3>
                {currentPlan === 'pro' && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 uppercase">
                    Current
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mb-4">
                Full-power AI synthesis, PICO breakdown, and unlimited queries.
              </p>

              <div className="font-mono text-2xl font-bold text-slate-900 mb-4">
                {billingCycle === 'monthly' ? '$29' : '$24'}
                <span className="text-xs font-normal text-slate-500 font-sans"> / month</span>
              </div>

              <div className="space-y-2 text-xs text-slate-700 mb-6">
                <div className="flex items-center gap-2 font-medium">
                  <Check className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>Unlimited PubMed searches</span>
                </div>
                <div className="flex items-center gap-2 font-medium">
                  <Check className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>Gemini 3.8 Flash AI Synthesis</span>
                </div>
                <div className="flex items-center gap-2 font-medium">
                  <Check className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>PICO clinical study appraisal</span>
                </div>
                <div className="flex items-center gap-2 font-medium">
                  <Check className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>NCBI ELink citation networks</span>
                </div>
                <div className="flex items-center gap-2 font-medium">
                  <Check className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>BibTeX, RIS, CSV & Markdown export</span>
                </div>
              </div>
            </div>

            <button
              disabled={currentPlan === 'pro' || upgradingPlan !== null}
              onClick={() => handleSelectPlan('pro')}
              className="w-full py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
            >
              {upgradingPlan === 'pro' ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : currentPlan === 'pro' ? (
                'Current Active Plan'
              ) : (
                <>
                  <span>Upgrade to Pro ($29/mo)</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>

          {/* Plan 3: Clinical Enterprise */}
          <div className={`p-5 rounded-xl border flex flex-col justify-between transition-all ${
            currentPlan === 'enterprise'
              ? 'border-purple-600 bg-purple-50/30 ring-1 ring-purple-500'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}>
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-bold text-slate-900 text-base">Enterprise Lab</h3>
                {currentPlan === 'enterprise' && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-100 text-purple-800 uppercase">
                    Current
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mb-4">
                For research laboratories, clinics, hospitals, and biotech teams.
              </p>

              <div className="font-mono text-2xl font-bold text-slate-900 mb-4">
                {billingCycle === 'monthly' ? '$99' : '$79'}
                <span className="text-xs font-normal text-slate-500 font-sans"> / month</span>
              </div>

              <div className="space-y-2 text-xs text-slate-700 mb-6">
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-purple-600 shrink-0" />
                  <span>Multi-seat research team license</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-purple-600 shrink-0" />
                  <span>Shared collaborative saved libraries</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-purple-600 shrink-0" />
                  <span>Dedicated high-rate NCBI API proxy</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-purple-600 shrink-0" />
                  <span>Full admin audit of team queries</span>
                </div>
              </div>
            </div>

            <button
              disabled={currentPlan === 'enterprise' || upgradingPlan !== null}
              onClick={() => handleSelectPlan('enterprise')}
              className="w-full py-2.5 px-4 rounded-lg bg-slate-900 hover:bg-black text-white text-xs font-semibold shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
            >
              {currentPlan === 'enterprise' ? 'Active Enterprise' : 'Switch to Enterprise'}
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-slate-400" />
            <span>Instant activation. Cancel or adjust anytime from your profile.</span>
          </div>
          <button
            onClick={onClose}
            className="text-slate-600 hover:text-slate-900 font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
