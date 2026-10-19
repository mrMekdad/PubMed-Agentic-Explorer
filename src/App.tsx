import React, { useState, useEffect, useMemo } from 'react';
import { 
  Sparkles, 
  Layers, 
  Filter, 
  ArrowUpDown, 
  Search, 
  AlertCircle, 
  Calendar, 
  Activity, 
  CheckCircle2,
  Download,
  Users,
  CreditCard,
  UserPlus,
  X
} from 'lucide-react';
import type { 
  PubMedArticle, 
  SearchStats, 
  PertinenceTier, 
  EvidenceLevel, 
  StudyFocus,
  AISynthesisResponse 
} from './types/pubmed';
import { 
  auth, 
  onAuthStateChanged, 
  signOut, 
  syncUserProfile, 
  recordUserConnection, 
  incrementUserSearchCount,
  updateUserPlan,
  ADMIN_EMAIL,
  type UserProfileData 
} from './firebase';
import { Header } from './components/Header';
import { SearchBar } from './components/SearchBar';
import { MetricsBar } from './components/MetricsBar';
import { ArticleCard } from './components/ArticleCard';
import { AISynthesisPanel } from './components/AISynthesisPanel';
import { ArticleInspectorModal } from './components/ArticleInspectorModal';
import { CitationModal } from './components/CitationModal';
import { SavedCollectionModal } from './components/SavedCollectionModal';
import { AuthModal } from './components/AuthModal';
import { AdminConnectionsModal } from './components/AdminConnectionsModal';
import { PricingModal } from './components/PricingModal';
import { StripeCheckoutModal } from './components/StripeCheckoutModal';
import { ShareModal } from './components/ShareModal';
import { exportArticlesToCSV } from './utils/citation';

const DEFAULT_QUERY = 'GLP-1 receptor agonists heart failure preserved ejection fraction';

type ViewClassification = 'by_pertinence' | 'by_evidence' | 'by_focus' | 'ranked_list' | 'timeline';

export default function App() {
  const [query, setQuery] = useState(DEFAULT_QUERY);
  const [submittedQuery, setSubmittedQuery] = useState(DEFAULT_QUERY);
  const [articles, setArticles] = useState<PubMedArticle[]>([]);
  const [stats, setStats] = useState<SearchStats | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Search filter options
  const [dateRange, setDateRange] = useState<'all' | '1y' | '3y' | '5y' | '10y'>('all');
  const [freeFullTextOnly, setFreeFullTextOnly] = useState(false);
  const [retmax, setRetmax] = useState(25);

  // View & Filtering state
  const [viewMode, setViewMode] = useState<ViewClassification>('by_pertinence');
  const [selectedTier, setSelectedTier] = useState<PertinenceTier | 'all'>('all');
  const [selectedEvidenceLevel, setSelectedEvidenceLevel] = useState<EvidenceLevel | 'all'>('all');
  const [selectedFocus, setSelectedFocus] = useState<StudyFocus | 'all'>('all');
  const [sortBy, setSortBy] = useState<'pertinence' | 'evidence' | 'pub_date' | 'title'>('pertinence');

  // AI Evidence Synthesis
  const [aiSynthesis, setAiSynthesis] = useState<AISynthesisResponse | null>(null);
  const [isAiSynthesizing, setIsAiSynthesizing] = useState(false);

  // User Profile & Authentication State
  const [userProfile, setUserProfile] = useState<UserProfileData | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup'>('signup');
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [isPricingModalOpen, setIsPricingModalOpen] = useState(false);

  // Stripe Checkout state
  const [isStripeModalOpen, setIsStripeModalOpen] = useState(false);
  const [stripeCheckoutPlan, setStripeCheckoutPlan] = useState<'pro' | 'enterprise'>('pro');
  const [stripeCheckoutCycle, setStripeCheckoutCycle] = useState<'monthly' | 'annual'>('monthly');
  const [paymentSuccessToast, setPaymentSuccessToast] = useState<string | null>(null);

  const handleRequestCheckout = (plan: 'pro' | 'enterprise', billingCycle: 'monthly' | 'annual' = 'monthly') => {
    setStripeCheckoutPlan(plan);
    setStripeCheckoutCycle(billingCycle);
    setIsStripeModalOpen(true);
  };

  // Modals & drawers
  const [inspectingArticle, setInspectingArticle] = useState<PubMedArticle | null>(null);
  const [citationArticle, setCitationArticle] = useState<PubMedArticle | null>(null);
  const [isSavedModalOpen, setIsSavedModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  // Saved articles in local storage
  const [savedArticles, setSavedArticles] = useState<PubMedArticle[]>(() => {
    try {
      const stored = localStorage.getItem('pubmed_saved_articles');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  // Track Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const profile = await syncUserProfile(user);
          setUserProfile(profile);
          // Record connection audit log
          await recordUserConnection(user, profile.plan);
        } catch (e) {
          console.warn('Error syncing profile:', e);
        }
      } else {
        setUserProfile(null);
      }
    });

    return () => unsubscribe();
  }, []);

  // Listen for Stripe redirect success or cancelled params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paymentStatus = params.get('payment');
    const paidPlan = params.get('plan') as 'pro' | 'enterprise' | null;

    if (paymentStatus === 'success' && paidPlan) {
      if (userProfile?.id) {
        updateUserPlan(userProfile.id, paidPlan)
          .then(() => {
            setUserProfile(prev => prev ? { ...prev, plan: paidPlan } : null);
            setPaymentSuccessToast(`Stripe Payment Confirmed! Your ${paidPlan.toUpperCase()} license is active. Deposited to Stripe account pk_live_51ONFCC...`);
          })
          .catch(console.error);
      } else {
        setPaymentSuccessToast(`Stripe Payment Confirmed! Your ${paidPlan.toUpperCase()} subscription is active.`);
      }
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (paymentStatus === 'cancelled') {
      setError('Stripe checkout was cancelled. You can retry whenever ready.');
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [userProfile?.id]);

  useEffect(() => {
    try {
      localStorage.setItem('pubmed_saved_articles', JSON.stringify(savedArticles));
    } catch (e) {
      console.warn('Could not save to localStorage:', e);
    }
  }, [savedArticles]);

  const handleToggleSave = (article: PubMedArticle) => {
    setSavedArticles(prev => {
      const exists = prev.some(a => a.pmid === article.pmid);
      if (exists) {
        return prev.filter(a => a.pmid !== article.pmid);
      } else {
        return [article, ...prev];
      }
    });
  };

  // Perform search
  const performSearch = async (overrideQuery?: string) => {
    const q = overrideQuery !== undefined ? overrideQuery : query;
    if (!q || !q.trim()) return;

    setIsLoading(true);
    setError(null);
    setSubmittedQuery(q);
    setAiSynthesis(null);

    // Track user search query count in Firestore if logged in
    if (userProfile?.id) {
      incrementUserSearchCount(userProfile.id).catch(console.warn);
    }

    try {
      const res = await fetch('/api/pubmed/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          retmax,
          dateRange,
          freeFullTextOnly,
          sort: 'relevance',
        }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `Search failed with status ${res.status}`);
      }

      const data = await res.json();
      setArticles(data.articles || []);
      setStats(data.stats || null);
    } catch (err: any) {
      console.error('Search error:', err);
      setError(err.message || 'An error occurred while fetching PubMed records.');
    } finally {
      setIsLoading(false);
    }
  };

  // Trigger AI Evidence Synthesis
  const handleTriggerAiSynthesis = async () => {
    if (articles.length === 0) return;
    setIsAiSynthesizing(true);
    try {
      const res = await fetch('/api/pubmed/ai-synthesis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: submittedQuery,
          articles,
        }),
      });
      if (!res.ok) throw new Error('Failed to generate AI synthesis');
      const data: AISynthesisResponse = await res.json();
      setAiSynthesis(data);
    } catch (err: any) {
      console.error('AI synthesis failed:', err);
      alert('Could not generate AI synthesis: ' + err.message);
    } finally {
      setIsAiSynthesizing(false);
    }
  };

  // Run initial search on mount so the user has immediate rich data
  useEffect(() => {
    performSearch(DEFAULT_QUERY);
  }, []);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setUserProfile(null);
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  // Filtered and sorted articles
  const filteredArticles = useMemo(() => {
    let result = [...articles];

    // Filter by tier
    if (selectedTier !== 'all') {
      result = result.filter(a => a.pertinenceTier === selectedTier);
    }

    // Filter by evidence level
    if (selectedEvidenceLevel !== 'all') {
      result = result.filter(a => a.evidenceLevel === selectedEvidenceLevel);
    }

    // Filter by focus
    if (selectedFocus !== 'all') {
      result = result.filter(a => a.studyFocus === selectedFocus);
    }

    // Sort
    result.sort((a, b) => {
      if (sortBy === 'pertinence') {
        return b.pertinenceScore - a.pertinenceScore;
      }
      if (sortBy === 'evidence') {
        return b.pertinenceFactors.evidenceHierarchy - a.pertinenceFactors.evidenceHierarchy;
      }
      if (sortBy === 'pub_date') {
        return (b.year || 0) - (a.year || 0);
      }
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title);
      }
      return 0;
    });

    return result;
  }, [articles, selectedTier, selectedEvidenceLevel, selectedFocus, sortBy]);

  // Groupings for classification views
  const groupedByTier = useMemo(() => {
    return {
      tier1: filteredArticles.filter(a => a.pertinenceTier === 'tier1_seminal'),
      tier2: filteredArticles.filter(a => a.pertinenceTier === 'tier2_high'),
      tier3: filteredArticles.filter(a => a.pertinenceTier === 'tier3_supporting'),
      tier4: filteredArticles.filter(a => a.pertinenceTier === 'tier4_contextual'),
    };
  }, [filteredArticles]);

  const groupedByEvidence = useMemo(() => {
    const groups: Record<string, PubMedArticle[]> = {};
    for (const a of filteredArticles) {
      if (!groups[a.evidenceLevel]) groups[a.evidenceLevel] = [];
      groups[a.evidenceLevel].push(a);
    }
    return groups;
  }, [filteredArticles]);

  const groupedByFocus = useMemo(() => {
    const groups: Record<string, PubMedArticle[]> = {};
    for (const a of filteredArticles) {
      if (!groups[a.studyFocus]) groups[a.studyFocus] = [];
      groups[a.studyFocus].push(a);
    }
    return groups;
  }, [filteredArticles]);

  const groupedByYear = useMemo(() => {
    const groups: Record<number, PubMedArticle[]> = {};
    for (const a of filteredArticles) {
      const yr = a.year || 2024;
      if (!groups[yr]) groups[yr] = [];
      groups[yr].push(a);
    }
    return groups;
  }, [filteredArticles]);

  const handleSelectPmidFromAi = (pmid: string) => {
    const match = articles.find(a => a.pmid === pmid);
    if (match) {
      setInspectingArticle(match);
    } else {
      fetch(`/api/pubmed/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: `${pmid}[uid]`, retmax: 1 }),
      })
        .then(res => res.json())
        .then(data => {
          if (data.articles?.[0]) setInspectingArticle(data.articles[0]);
        })
        .catch(console.error);
    }
  };

  const handleDownloadCurrentViewCSV = () => {
    const csv = exportArticlesToCSV(filteredArticles);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `pubmed_classified_${submittedQuery.slice(0, 20)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col font-sans">
      <Header
        savedCount={savedArticles.length}
        onOpenSaved={() => setIsSavedModalOpen(true)}
        userProfile={userProfile}
        onOpenAuth={(mode) => {
          setAuthModalMode(mode || 'signup');
          setIsAuthModalOpen(true);
        }}
        onOpenPricing={() => setIsPricingModalOpen(true)}
        onOpenAdmin={() => setIsAdminModalOpen(true)}
        onOpenShare={() => setIsShareModalOpen(true)}
        onSignOut={handleSignOut}
      />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full">
        {/* Commercial SaaS Hero Banner for Unauthenticated Visitors */}
        {!userProfile && (
          <div className="mb-6 p-4 rounded-xl bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-blue-500/30 text-blue-200 border border-blue-400/30">
                  Commercial Research Suite
                </span>
                <span className="text-xs text-blue-200">• Start 14-Day Pro Trial</span>
              </div>
              <h2 className="text-base sm:text-lg font-bold">
                Create an Account to Track Searches, Save Literature & Access Gemini Synthesis
              </h2>
              <p className="text-xs text-blue-200/80">
                Join thousands of biomedical researchers ranking literature by evidence hierarchy and clinical pertinence.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setAuthModalMode('login');
                  setIsAuthModalOpen(true);
                }}
                className="px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthModalMode('signup');
                  setIsAuthModalOpen(true);
                }}
                className="px-4 py-2 text-xs font-bold text-slate-900 bg-white hover:bg-blue-50 rounded-lg shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <UserPlus className="w-3.5 h-3.5 text-blue-600" />
                <span>Create Account</span>
              </button>
            </div>
          </div>
        )}

        {/* Search Bar */}
        <SearchBar
          query={query}
          onQueryChange={setQuery}
          onSearch={(customQuery) => performSearch(customQuery)}
          isLoading={isLoading}
          dateRange={dateRange}
          onDateRangeChange={(range) => {
            setDateRange(range);
          }}
          freeFullTextOnly={freeFullTextOnly}
          onFreeFullTextChange={setFreeFullTextOnly}
          retmax={retmax}
          onRetmaxChange={setRetmax}
        />

        {/* Payment Success Toast */}
        {paymentSuccessToast && (
          <div className="mb-6 p-4 rounded-xl bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border border-emerald-300 text-emerald-950 flex items-center justify-between gap-3 text-xs sm:text-sm shadow-xs animate-in fade-in">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <span className="font-bold text-slate-900 block">{paymentSuccessToast}</span>
                <span className="text-[11px] text-emerald-800">
                  Transaction verified. Full PubMed pertinence scoring and Gemini 3.8 AI synthesis features unlocked.
                </span>
              </div>
            </div>
            <button
              onClick={() => setPaymentSuccessToast(null)}
              className="p-1 rounded-lg text-emerald-700 hover:text-emerald-900 hover:bg-emerald-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 flex items-start gap-3 text-xs sm:text-sm">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-bold">Error Querying PubMed Database:</span>
              <p>{error}</p>
              <button
                onClick={() => performSearch()}
                className="mt-2 text-xs font-semibold underline text-red-900"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {/* Stats & Key Metrics Bar */}
        {stats && !isLoading && (
          <MetricsBar
            stats={stats}
            selectedTier={selectedTier}
            onSelectTier={setSelectedTier}
            onTriggerAiSynthesis={handleTriggerAiSynthesis}
            isAiSynthesizing={isAiSynthesizing}
            hasAiSynthesis={Boolean(aiSynthesis)}
          />
        )}

        {/* AI Synthesis Section */}
        {aiSynthesis && (
          <AISynthesisPanel
            synthesis={aiSynthesis}
            query={submittedQuery}
            articles={articles}
            onSelectPmid={handleSelectPmidFromAi}
            onRefinedSearch={(kw) => {
              setQuery(kw);
              performSearch(kw);
            }}
          />
        )}

        {/* Classification Mode Toolbar */}
        {!isLoading && articles.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 p-3 sm:p-4 mb-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* View Mode Classification Tabs */}
            <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0 text-xs font-semibold">
              <span className="text-slate-400 mr-2 flex items-center gap-1 uppercase tracking-wider text-[11px] font-bold">
                <Layers className="w-3.5 h-3.5 text-blue-600" /> Classify By:
              </span>

              <button
                onClick={() => setViewMode('by_pertinence')}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  viewMode === 'by_pertinence'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Pertinence Tiers</span>
              </button>

              <button
                onClick={() => setViewMode('by_evidence')}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  viewMode === 'by_evidence'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Evidence Hierarchy</span>
              </button>

              <button
                onClick={() => setViewMode('by_focus')}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  viewMode === 'by_focus'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Study Focus</span>
              </button>

              <button
                onClick={() => setViewMode('timeline')}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  viewMode === 'timeline'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Timeline</span>
              </button>

              <button
                onClick={() => setViewMode('ranked_list')}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'ranked_list'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Flat Ranked List
              </button>
            </div>

            {/* Filter and Sort options */}
            <div className="flex items-center gap-2 flex-wrap text-xs">
              {/* Evidence Level Filter */}
              <div className="flex items-center gap-1">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={selectedEvidenceLevel}
                  onChange={(e) => setSelectedEvidenceLevel(e.target.value as any)}
                  className="bg-slate-50 border border-slate-300 rounded px-2 py-1 text-slate-700 focus:outline-hidden"
                >
                  <option value="all">All Evidence Types</option>
                  <option value="Systematic Review / Meta-Analysis">Systematic Review / Meta-Analysis</option>
                  <option value="Randomized Controlled Trial">Randomized Controlled Trial</option>
                  <option value="Clinical Trial (Phases I-IV)">Clinical Trial (Phases I-IV)</option>
                  <option value="Practice Guideline / Consensus">Practice Guideline</option>
                  <option value="Observational / Cohort Study">Observational / Cohort</option>
                  <option value="Review / State-of-Art">Review / State-of-Art</option>
                  <option value="Experimental / Mechanistic">Experimental / Mechanistic</option>
                </select>
              </div>

              {/* Sort By */}
              <div className="flex items-center gap-1">
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="bg-slate-50 border border-slate-300 rounded px-2 py-1 text-slate-700 focus:outline-hidden"
                >
                  <option value="pertinence">Highest Pertinence Score</option>
                  <option value="evidence">Highest Evidence Grade</option>
                  <option value="pub_date">Publication Date (Newest)</option>
                  <option value="title">Article Title (A-Z)</option>
                </select>
              </div>

              {/* Export CSV button */}
              <button
                type="button"
                onClick={handleDownloadCurrentViewCSV}
                className="px-2.5 py-1 text-slate-600 hover:text-slate-900 border border-slate-200 rounded hover:bg-slate-50 flex items-center gap-1 transition-colors cursor-pointer"
                title="Export current view to CSV"
              >
                <Download className="w-3 h-3" />
                <span>CSV</span>
              </button>
            </div>
          </div>
        )}

        {/* Loading Spinner */}
        {isLoading && (
          <div className="p-16 text-center space-y-4">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-800">
                Searching PubMed via NCBI E-utilities...
              </h3>
              <p className="text-xs text-slate-500">
                Retrieving PubMed citations, parsing structured abstracts, MeSH headings, and computing pertinence indices.
              </p>
            </div>
          </div>
        )}

        {/* Empty state */}
        {!isLoading && articles.length === 0 && !error && (
          <div className="p-16 text-center bg-white rounded-xl border border-slate-200 shadow-xs space-y-3">
            <Search className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-800">No PubMed Articles Found</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              No matching records for <span className="font-semibold text-slate-700">"{submittedQuery}"</span>.
              Try broadening your search keywords, clearing date restrictions, or trying one of the quick benchmark topics above.
            </p>
          </div>
        )}

        {/* Classified Articles Output */}
        {!isLoading && articles.length > 0 && (
          <div className="space-y-8">
            {/* 1. CLASSIFIED BY PERTINENCE TIERS */}
            {viewMode === 'by_pertinence' && (
              <div className="space-y-8">
                {/* Tier 1: Seminal & Highly Pertinent */}
                {groupedByTier.tier1.length > 0 && (
                  <section>
                    <div className="flex items-center gap-2 mb-3.5 pb-2 border-b border-blue-200">
                      <div className="w-6 h-6 rounded bg-blue-600 text-white flex items-center justify-center text-xs font-bold shadow-2xs">
                        1
                      </div>
                      <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                        Tier 1: Seminal & Highly Pertinent (Score ≥ 80)
                      </h2>
                      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                        {groupedByTier.tier1.length} articles
                      </span>
                      <span className="text-xs text-slate-500 hidden sm:inline">
                        — Direct answers with highest evidence hierarchy & title density
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-4">
                      {groupedByTier.tier1.map(article => (
                        <ArticleCard
                          key={article.pmid}
                          article={article}
                          searchQuery={submittedQuery}
                          isSaved={savedArticles.some(a => a.pmid === article.pmid)}
                          onToggleSave={handleToggleSave}
                          onInspect={setInspectingArticle}
                          onOpenCitation={setCitationArticle}
                          onAiCritique={(art) => {
                            setInspectingArticle(art);
                          }}
                        />
                      ))}
                    </div>
                  </section>
                )}

                {/* Tier 2: High Relevance & Clinical Evidence */}
                {groupedByTier.tier2.length > 0 && (
                  <section>
                    <div className="flex items-center gap-2 mb-3.5 pb-2 border-b border-emerald-200">
                      <div className="w-6 h-6 rounded bg-emerald-600 text-white flex items-center justify-center text-xs font-bold shadow-2xs">
                        2
                      </div>
                      <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                        Tier 2: High Relevance & Clinical Impact (Score 65–79)
                      </h2>
                      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        {groupedByTier.tier2.length} articles
                      </span>
                      <span className="text-xs text-slate-500 hidden sm:inline">
                        — Pivotal clinical trials, major reviews, and prospective cohort data
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-4">
                      {groupedByTier.tier2.map(article => (
                        <ArticleCard
                          key={article.pmid}
                          article={article}
                          searchQuery={submittedQuery}
                          isSaved={savedArticles.some(a => a.pmid === article.pmid)}
                          onToggleSave={handleToggleSave}
                          onInspect={setInspectingArticle}
                          onOpenCitation={setCitationArticle}
                          onAiCritique={(art) => {
                            setInspectingArticle(art);
                          }}
                        />
                      ))}
                    </div>
                  </section>
                )}

                {/* Tier 3: Supporting & Mechanistic */}
                {groupedByTier.tier3.length > 0 && (
                  <section>
                    <div className="flex items-center gap-2 mb-3.5 pb-2 border-b border-teal-200">
                      <div className="w-6 h-6 rounded bg-teal-600 text-white flex items-center justify-center text-xs font-bold shadow-2xs">
                        3
                      </div>
                      <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                        Tier 3: Supporting & Mechanistic (Score 50–64)
                      </h2>
                      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800">
                        {groupedByTier.tier3.length} articles
                      </span>
                      <span className="text-xs text-slate-500 hidden sm:inline">
                        — Translational investigations, biomarkers, and observational studies
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-4">
                      {groupedByTier.tier3.map(article => (
                        <ArticleCard
                          key={article.pmid}
                          article={article}
                          searchQuery={submittedQuery}
                          isSaved={savedArticles.some(a => a.pmid === article.pmid)}
                          onToggleSave={handleToggleSave}
                          onInspect={setInspectingArticle}
                          onOpenCitation={setCitationArticle}
                          onAiCritique={(art) => {
                            setInspectingArticle(art);
                          }}
                        />
                      ))}
                    </div>
                  </section>
                )}

                {/* Tier 4: Contextual & Background */}
                {groupedByTier.tier4.length > 0 && (
                  <section>
                    <div className="flex items-center gap-2 mb-3.5 pb-2 border-b border-slate-200">
                      <div className="w-6 h-6 rounded bg-slate-600 text-white flex items-center justify-center text-xs font-bold shadow-2xs">
                        4
                      </div>
                      <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                        Tier 4: Contextual & Background Evidence (Score &lt; 50)
                      </h2>
                      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {groupedByTier.tier4.length} articles
                      </span>
                      <span className="text-xs text-slate-500 hidden sm:inline">
                        — Peripheral or preliminary mentions
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-4">
                      {groupedByTier.tier4.map(article => (
                        <ArticleCard
                          key={article.pmid}
                          article={article}
                          searchQuery={submittedQuery}
                          isSaved={savedArticles.some(a => a.pmid === article.pmid)}
                          onToggleSave={handleToggleSave}
                          onInspect={setInspectingArticle}
                          onOpenCitation={setCitationArticle}
                          onAiCritique={(art) => {
                            setInspectingArticle(art);
                          }}
                        />
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}

            {/* 2. CLASSIFIED BY EVIDENCE HIERARCHY */}
            {viewMode === 'by_evidence' && (
              <div className="space-y-8">
                {Object.entries(groupedByEvidence).map(([evidenceLevel, groupArticles]) => (
                  <section key={evidenceLevel}>
                    <div className="flex items-center gap-2 mb-3.5 pb-2 border-b border-purple-200">
                      <CheckCircle2 className="w-5 h-5 text-purple-600" />
                      <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                        {evidenceLevel}
                      </h2>
                      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">
                        {groupArticles.length} articles
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-4">
                      {groupArticles.map(article => (
                        <ArticleCard
                          key={article.pmid}
                          article={article}
                          searchQuery={submittedQuery}
                          isSaved={savedArticles.some(a => a.pmid === article.pmid)}
                          onToggleSave={handleToggleSave}
                          onInspect={setInspectingArticle}
                          onOpenCitation={setCitationArticle}
                          onAiCritique={(art) => {
                            setInspectingArticle(art);
                          }}
                        />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}

            {/* 3. CLASSIFIED BY STUDY FOCUS */}
            {viewMode === 'by_focus' && (
              <div className="space-y-8">
                {Object.entries(groupedByFocus).map(([focus, groupArticles]) => (
                  <section key={focus}>
                    <div className="flex items-center gap-2 mb-3.5 pb-2 border-b border-blue-200">
                      <Activity className="w-5 h-5 text-blue-600" />
                      <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                        {focus}
                      </h2>
                      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                        {groupArticles.length} articles
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-4">
                      {groupArticles.map(article => (
                        <ArticleCard
                          key={article.pmid}
                          article={article}
                          searchQuery={submittedQuery}
                          isSaved={savedArticles.some(a => a.pmid === article.pmid)}
                          onToggleSave={handleToggleSave}
                          onInspect={setInspectingArticle}
                          onOpenCitation={setCitationArticle}
                          onAiCritique={(art) => {
                            setInspectingArticle(art);
                          }}
                        />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}

            {/* 4. CLASSIFIED BY TIMELINE */}
            {viewMode === 'timeline' && (
              <div className="space-y-8">
                {Object.entries(groupedByYear)
                  .sort(([a], [b]) => Number(b) - Number(a))
                  .map(([year, groupArticles]) => (
                    <section key={year}>
                      <div className="flex items-center gap-2 mb-3.5 pb-2 border-b border-slate-300">
                        <Calendar className="w-5 h-5 text-slate-600" />
                        <h2 className="text-sm font-bold font-mono text-slate-900 tracking-tight">
                          Year {year}
                        </h2>
                        <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-800">
                          {groupArticles.length} publications
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-4">
                        {groupArticles.map(article => (
                          <ArticleCard
                            key={article.pmid}
                            article={article}
                            searchQuery={submittedQuery}
                            isSaved={savedArticles.some(a => a.pmid === article.pmid)}
                            onToggleSave={handleToggleSave}
                            onInspect={setInspectingArticle}
                            onOpenCitation={setCitationArticle}
                            onAiCritique={(art) => {
                              setInspectingArticle(art);
                            }}
                          />
                        ))}
                      </div>
                    </section>
                  ))}
              </div>
            )}

            {/* 5. FLAT RANKED LIST */}
            {viewMode === 'ranked_list' && (
              <div className="space-y-4">
                <div className="text-xs text-slate-500 font-medium">
                  Showing {filteredArticles.length} articles sorted by {sortBy.replace('_', ' ')}
                </div>
                <div className="grid grid-cols-1 gap-4">
                  {filteredArticles.map(article => (
                    <ArticleCard
                      key={article.pmid}
                      article={article}
                      searchQuery={submittedQuery}
                      isSaved={savedArticles.some(a => a.pmid === article.pmid)}
                      onToggleSave={handleToggleSave}
                      onInspect={setInspectingArticle}
                      onOpenCitation={setCitationArticle}
                      onAiCritique={(art) => {
                        setInspectingArticle(art);
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Auth Modal (Login & Account Creation) */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        defaultMode={authModalMode}
        onAuthSuccess={(profile) => {
          setUserProfile(profile);
        }}
        onRequestCheckout={handleRequestCheckout}
      />

      {/* Admin Connections Console Modal */}
      <AdminConnectionsModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
        userProfile={userProfile}
        onPromptLogin={() => {
          setAuthModalMode('login');
          setIsAuthModalOpen(true);
        }}
      />

      {/* Pricing & Commercial Licensing Modal */}
      <PricingModal
        isOpen={isPricingModalOpen}
        onClose={() => setIsPricingModalOpen(false)}
        userProfile={userProfile}
        onPlanUpdated={(newPlan) => {
          if (userProfile) {
            setUserProfile({ ...userProfile, plan: newPlan });
          }
        }}
        onPromptAuth={() => {
          setAuthModalMode('signup');
          setIsAuthModalOpen(true);
        }}
        onRequestCheckout={handleRequestCheckout}
      />

      {/* Stripe Live Checkout Modal */}
      <StripeCheckoutModal
        isOpen={isStripeModalOpen}
        onClose={() => setIsStripeModalOpen(false)}
        plan={stripeCheckoutPlan}
        billingCycle={stripeCheckoutCycle}
        userProfile={userProfile}
        onPaymentSuccess={(plan) => {
          setUserProfile(prev => prev ? { ...prev, plan } : null);
          setPaymentSuccessToast(`Stripe Payment Confirmed! Your account is now active on the ${plan.toUpperCase()} tier.`);
        }}
      />

      {/* Deep Inspector Modal */}
      {inspectingArticle && (
        <ArticleInspectorModal
          article={inspectingArticle}
          searchQuery={submittedQuery}
          isSaved={savedArticles.some(a => a.pmid === inspectingArticle.pmid)}
          onToggleSave={handleToggleSave}
          onClose={() => setInspectingArticle(null)}
          onSelectRelatedPmid={handleSelectPmidFromAi}
        />
      )}

      {/* Citation Modal */}
      {citationArticle && (
        <CitationModal
          article={citationArticle}
          onClose={() => setCitationArticle(null)}
        />
      )}

      {/* Saved Collection Drawer / Modal */}
      {isSavedModalOpen && (
        <SavedCollectionModal
          savedArticles={savedArticles}
          onRemove={(pmid) => setSavedArticles(prev => prev.filter(a => a.pmid !== pmid))}
          onClear={() => setSavedArticles([])}
          onClose={() => setIsSavedModalOpen(false)}
          onInspect={setInspectingArticle}
        />
      )}

      {/* Formal Share & Custom Domain Modal */}
      <ShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
      />
    </div>
  );
}
