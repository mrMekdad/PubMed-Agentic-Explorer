import { loadStripe } from '@stripe/stripe-js';

export const STRIPE_LIVE_PUBLISHABLE_KEY = 
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_STRIPE_PUBLISHABLE_KEY) ||
  'pk_live_51ONFCCCDZD98d40VVxIbLTEFEXQ203VB7zipA62vUciGyFrLMZO6sUNHCvoBXESZDF4Z7sVnLDRcPz8hzqQyQFqt00hwMnhh7i';

export interface PlanPricing {
  id: 'starter' | 'pro' | 'enterprise';
  name: string;
  monthlyPrice: number;
  annualMonthlyPrice: number;
  description: string;
  features: string[];
  isPaid: boolean;
}

export const PLANS: Record<'starter' | 'pro' | 'enterprise', PlanPricing> = {
  starter: {
    id: 'starter',
    name: 'Free Starter',
    monthlyPrice: 0,
    annualMonthlyPrice: 0,
    description: 'Essential literature exploration for individual students & researchers.',
    features: [
      '10 PubMed searches per day',
      'Multi-factor Pertinence Index',
      'APA & AMA formatted citations',
      'Evidence level classification',
    ],
    isPaid: false,
  },
  pro: {
    id: 'pro',
    name: 'Pro Researcher',
    monthlyPrice: 29,
    annualMonthlyPrice: 24,
    description: 'Full-power AI synthesis, PICO study appraisal, and unlimited searches.',
    features: [
      'Unlimited PubMed queries',
      'Gemini 3.8 Flash AI Synthesis',
      'PICO Clinical Appraisal',
      'ELink Citation Networks',
      'BibTeX, RIS, CSV & Markdown Exports',
      'Persistent cross-device research library',
    ],
    isPaid: true,
  },
  enterprise: {
    id: 'enterprise',
    name: 'Enterprise Lab',
    monthlyPrice: 99,
    annualMonthlyPrice: 79,
    description: 'Collaborative team research license for biotech, labs, and clinics.',
    features: [
      'Multi-seat clinical laboratory access',
      'Shared collaborative library workspaces',
      'Dedicated NCBI API proxy & rate limits',
      'Full institutional audit of team queries',
      'Priority support & onboarding',
    ],
    isPaid: true,
  },
};

export async function getStripePromise() {
  return loadStripe(STRIPE_LIVE_PUBLISHABLE_KEY);
}

export interface CreateCheckoutParams {
  plan: 'pro' | 'enterprise';
  billingCycle: 'monthly' | 'annual';
  userEmail: string;
  userId: string;
}

export interface CheckoutSessionResponse {
  url?: string;
  sessionId?: string;
  simulated?: boolean;
  message?: string;
}

export async function createStripeCheckoutSession(params: CreateCheckoutParams): Promise<CheckoutSessionResponse> {
  const origin = window.location.origin;
  const response = await fetch('/api/stripe/create-checkout-session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...params,
      origin,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `HTTP ${response.status} failed to initiate checkout`);
  }

  return response.json();
}
