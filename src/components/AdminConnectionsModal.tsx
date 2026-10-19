import React, { useState, useEffect } from 'react';
import { 
  X, 
  Users, 
  Activity, 
  Download, 
  Search, 
  Clock, 
  Laptop, 
  Sparkles, 
  ShieldCheck, 
  CheckCircle2,
  RefreshCw,
  CreditCard,
  DollarSign,
  TrendingUp,
  ExternalLink,
  Lock
} from 'lucide-react';
import { STRIPE_LIVE_PUBLISHABLE_KEY } from '../utils/stripe';
import { 
  subscribeToConnectionLogs, 
  subscribeToAllUsers, 
  updateUserPlan,
  ADMIN_EMAIL,
  type ConnectionLog, 
  type UserProfileData 
} from '../firebase';

interface AdminConnectionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfileData | null;
  onPromptLogin: () => void;
}

export const AdminConnectionsModal: React.FC<AdminConnectionsModalProps> = ({
  isOpen,
  onClose,
  userProfile,
  onPromptLogin,
}) => {
  const [logs, setLogs] = useState<ConnectionLog[]>([]);
  const [users, setUsers] = useState<UserProfileData[]>([]);
  const [filterText, setFilterText] = useState('');
  const [activeTab, setActiveTab] = useState<'connections' | 'users' | 'stripe'>('connections');
  const [isLoading, setIsLoading] = useState(true);
  const [listenerError, setListenerError] = useState<string | null>(null);

  const isVerifiedAdmin = userProfile?.email === ADMIN_EMAIL;

  const proUsersCount = users.filter(u => u.plan === 'pro').length;
  const enterpriseUsersCount = users.filter(u => u.plan === 'enterprise').length;
  const paidUsersCount = proUsersCount + enterpriseUsersCount;
  const estimatedMRR = proUsersCount * 29 + enterpriseUsersCount * 99;

  useEffect(() => {
    if (!isOpen || !isVerifiedAdmin) return;
    setIsLoading(true);
    setListenerError(null);

    // Subscribe to connections
    const unsubLogs = subscribeToConnectionLogs(
      (data) => {
        setLogs(data);
        setIsLoading(false);
      },
      (err) => {
        console.warn('Connection logs error:', err);
        setListenerError(err.message || 'Could not load connection logs');
        setIsLoading(false);
      }
    );

    // Subscribe to registered users
    const unsubUsers = subscribeToAllUsers(
      (data) => {
        setUsers(data);
      },
      (err) => {
        console.warn('Users list error:', err);
      }
    );

    return () => {
      unsubLogs();
      unsubUsers();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  if (!isVerifiedAdmin) {
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900">Administrator Authorization Required</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              This console contains connection logs and user management tools restricted exclusively to the platform administrator (<strong className="text-slate-800">{ADMIN_EMAIL}</strong>).
            </p>
          </div>
          <div className="pt-2 flex flex-col gap-2">
            <button
              onClick={() => {
                onClose();
                onPromptLogin();
              }}
              className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg transition-colors cursor-pointer shadow-xs"
            >
              Sign In with Administrator Google Account
            </button>
            <button
              onClick={onClose}
              className="w-full py-2 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-lg transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  const filteredLogs = logs.filter(log => {
    const q = filterText.toLowerCase();
    return (
      (log.userEmail || '').toLowerCase().includes(q) ||
      (log.displayName || '').toLowerCase().includes(q) ||
      (log.plan || '').toLowerCase().includes(q)
    );
  });

  const filteredUsers = users.filter(u => {
    const q = filterText.toLowerCase();
    return (
      (u.email || '').toLowerCase().includes(q) ||
      (u.displayName || '').toLowerCase().includes(q) ||
      (u.institution || '').toLowerCase().includes(q) ||
      (u.specialty || '').toLowerCase().includes(q)
    );
  });

  const exportConnectionsCSV = () => {
    const headers = ['Connection ID', 'User Email', 'Display Name', 'Plan', 'Connected At', 'User Agent'];
    const rows = logs.map(l => [
      `"${l.id}"`,
      `"${l.userEmail}"`,
      `"${l.displayName || ''}"`,
      `"${l.plan || 'starter'}"`,
      `"${l.connectedAt}"`,
      `"${(l.userAgent || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `connected_users_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportUsersCSV = () => {
    const headers = ['User ID', 'Email', 'Display Name', 'Institution', 'Specialty', 'Plan', 'Role', 'Created At', 'Last Login', 'Search Count'];
    const rows = users.map(u => [
      `"${u.id}"`,
      `"${u.email}"`,
      `"${u.displayName || ''}"`,
      `"${u.institution || ''}"`,
      `"${u.specialty || ''}"`,
      `"${u.plan}"`,
      `"${u.role}"`,
      `"${u.createdAt || ''}"`,
      `"${u.lastLoginAt || ''}"`,
      `"${u.searchCount || 0}"`,
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `registered_users_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-slate-200 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-xs">
              <Users className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base sm:text-lg">
                  Admin Console: Connected Users & Leads
                </h3>
                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Live Audit Log
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Tracking all researcher connections, registered accounts, commercial plans, and query usage.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Metric Cards Banner */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 sm:p-5 bg-slate-50 border-b border-slate-200 text-xs">
          <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
            <span className="text-slate-500 font-semibold uppercase tracking-wider text-[10px] block mb-1">
              Logged Connections
            </span>
            <div className="text-lg sm:text-xl font-bold font-mono text-slate-900 flex items-center gap-2">
              <span>{logs.length}</span>
              <Activity className="w-4 h-4 text-emerald-600" />
            </div>
          </div>

          <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
            <span className="text-slate-500 font-semibold uppercase tracking-wider text-[10px] block mb-1">
              Registered Accounts
            </span>
            <div className="text-lg sm:text-xl font-bold font-mono text-slate-900 flex items-center gap-2">
              <span>{users.length}</span>
              <ShieldCheck className="w-4 h-4 text-blue-600" />
            </div>
          </div>

          <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
            <span className="text-slate-500 font-semibold uppercase tracking-wider text-[10px] block mb-1">
              Paid Subscribers
            </span>
            <div className="text-lg sm:text-xl font-bold font-mono text-indigo-700 flex items-center gap-2">
              <span>{paidUsersCount}</span>
              <Sparkles className="w-4 h-4 text-indigo-600" />
            </div>
          </div>

          <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
            <span className="text-slate-500 font-semibold uppercase tracking-wider text-[10px] block mb-1">
              Estimated Monthly MRR
            </span>
            <div className="text-lg sm:text-xl font-bold font-mono text-emerald-700 flex items-center gap-2">
              <span>${estimatedMRR}</span>
              <DollarSign className="w-4 h-4 text-emerald-600" />
            </div>
          </div>
        </div>

        {/* Tab & Filter bar */}
        <div className="px-4 sm:px-6 py-3 border-b border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setActiveTab('connections')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                activeTab === 'connections'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Connection Logs ({logs.length})
            </button>

            <button
              onClick={() => setActiveTab('users')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                activeTab === 'users'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              User Directory ({users.length})
            </button>

            <button
              onClick={() => setActiveTab('stripe')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors flex items-center gap-1.5 ${
                activeTab === 'stripe'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Stripe & Revenue</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Search email, name, institution..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <button
              type="button"
              onClick={activeTab === 'connections' ? exportConnectionsCSV : exportUsersCSV}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-lg border border-slate-300 flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              title="Export to CSV for CRM or email campaign"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Content Table */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1">
          {listenerError && (
            <div className="p-4 mb-4 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs">
              {listenerError}
            </div>
          )}

          {isLoading ? (
            <div className="p-12 text-center space-y-3">
              <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
              <p className="text-xs text-slate-500 font-medium">Fetching real-time user connections...</p>
            </div>
          ) : activeTab === 'connections' ? (
            filteredLogs.length === 0 ? (
              <div className="p-12 text-center text-slate-400 space-y-2">
                <Activity className="w-8 h-8 mx-auto text-slate-300" />
                <p className="font-semibold text-slate-700 text-sm">No connections recorded yet.</p>
                <p className="text-xs">
                  Whenever users sign in or create an account, their connection event will appear here in real time.
                </p>
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                <table className="w-full text-left text-xs text-slate-700 divide-y divide-slate-200">
                  <thead className="bg-slate-50 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="py-3 px-4">User / Lead</th>
                      <th className="py-3 px-4">Tier</th>
                      <th className="py-3 px-4">Connected At</th>
                      <th className="py-3 px-4">Device & Platform</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredLogs.map((log) => {
                      const date = new Date(log.connectedAt);
                      return (
                        <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-900">{log.displayName || 'Anonymous User'}</div>
                            <div className="font-mono text-slate-500 text-[11px]">{log.userEmail}</div>
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] uppercase ${
                              log.plan === 'enterprise' 
                                ? 'bg-purple-100 text-purple-800'
                                : log.plan === 'pro'
                                ? 'bg-indigo-100 text-indigo-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}>
                              {log.plan || 'starter'}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-1.5 text-slate-800">
                              <Clock className="w-3 h-3 text-slate-400" />
                              <span>{date.toLocaleDateString()} {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 max-w-xs truncate text-[11px] text-slate-500">
                            <div className="flex items-center gap-1">
                              <Laptop className="w-3 h-3 text-slate-400 shrink-0" />
                              <span className="truncate">{log.userAgent || 'Web Browser'}</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          ) : activeTab === 'users' ? (
            filteredUsers.length === 0 ? (
              <div className="p-12 text-center text-slate-400 space-y-2">
                <Users className="w-8 h-8 mx-auto text-slate-300" />
                <p className="font-semibold text-slate-700 text-sm">No registered user profiles found.</p>
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                <table className="w-full text-left text-xs text-slate-700 divide-y divide-slate-200">
                  <thead className="bg-slate-50 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="py-3 px-4">User</th>
                      <th className="py-3 px-4">Institution & Specialty</th>
                      <th className="py-3 px-4">Plan Tier</th>
                      <th className="py-3 px-4">Total Searches</th>
                      <th className="py-3 px-4">Last Active</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{u.displayName}</div>
                          <div className="font-mono text-slate-500 text-[11px]">{u.email}</div>
                          {u.role === 'admin' && (
                            <span className="text-[9px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200 uppercase">
                              Admin
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-slate-800 font-medium">{u.institution || 'Independent'}</div>
                          <div className="text-slate-500 text-[11px]">{u.specialty || 'General'}</div>
                        </td>
                        <td className="py-3 px-4">
                          <select
                            value={u.plan}
                            onChange={async (e) => {
                              const newPlan = e.target.value as 'starter' | 'pro' | 'enterprise';
                              try {
                                await updateUserPlan(u.id, newPlan);
                                setUsers(prev => prev.map(item => item.id === u.id ? { ...item, plan: newPlan } : item));
                              } catch (err: any) {
                                alert('Could not update user plan: ' + err.message);
                              }
                            }}
                            className="bg-slate-50 border border-slate-300 rounded px-2 py-1 text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-blue-500 cursor-pointer"
                          >
                            <option value="starter">Starter ($0)</option>
                            <option value="pro">Pro ($29/mo)</option>
                            <option value="enterprise">Enterprise ($99/mo)</option>
                          </select>
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-slate-800">
                          {u.searchCount || 0}
                        </td>
                        <td className="py-3 px-4 text-slate-500 text-[11px]">
                          {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString() : 'Recent'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : (
            /* Stripe & Revenue Hub */
            <div className="space-y-6">
              {/* Stripe Account Status Box */}
              <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white shadow-md">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                        Stripe Live Production Account
                      </span>
                      <span className="text-xs text-indigo-200">USD Currency</span>
                    </div>
                    <h3 className="text-lg font-bold">Stripe Merchant Payment Gateway</h3>
                    <p className="text-xs text-indigo-200/90 font-mono">
                      Account Key: {STRIPE_LIVE_PUBLISHABLE_KEY}
                    </p>
                  </div>

                  <a
                    href="https://dashboard.stripe.com"
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5 shrink-0 self-start sm:self-auto cursor-pointer"
                  >
                    <span>Open Stripe Dashboard</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                <div className="mt-4 pt-4 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <span className="text-indigo-300 text-[10px] uppercase font-semibold block">Pro Subscribers</span>
                    <span className="text-lg font-bold font-mono text-white">{proUsersCount}</span>
                    <span className="text-[10px] text-indigo-200 block">@ $29 / mo</span>
                  </div>
                  <div>
                    <span className="text-indigo-300 text-[10px] uppercase font-semibold block">Enterprise Labs</span>
                    <span className="text-lg font-bold font-mono text-white">{enterpriseUsersCount}</span>
                    <span className="text-[10px] text-indigo-200 block">@ $99 / mo</span>
                  </div>
                  <div>
                    <span className="text-indigo-300 text-[10px] uppercase font-semibold block">Monthly MRR</span>
                    <span className="text-lg font-bold font-mono text-emerald-400">${estimatedMRR}</span>
                    <span className="text-[10px] text-indigo-200 block">per month</span>
                  </div>
                  <div>
                    <span className="text-indigo-300 text-[10px] uppercase font-semibold block">Annual Run Rate</span>
                    <span className="text-lg font-bold font-mono text-emerald-400">${estimatedMRR * 12}</span>
                    <span className="text-[10px] text-indigo-200 block">projected ARR</span>
                  </div>
                </div>
              </div>

              {/* Paying Subscribers Roster */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-600" />
                    <span>Paid Commercial Subscribers ({paidUsersCount})</span>
                  </h4>
                  <span className="text-xs text-slate-500">
                    Direct deposits routed to your connected Stripe account
                  </span>
                </div>

                {paidUsersCount === 0 ? (
                  <div className="p-8 text-center border border-dashed border-slate-300 rounded-xl bg-slate-50 text-slate-500 text-xs">
                    No users have upgraded to Pro or Enterprise yet. When users subscribe, they will appear here with their billing tier.
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                    <table className="w-full text-left text-xs text-slate-700 divide-y divide-slate-200">
                      <thead className="bg-slate-50 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                        <tr>
                          <th className="py-3 px-4">Subscriber</th>
                          <th className="py-3 px-4">Institution</th>
                          <th className="py-3 px-4">Subscription Plan</th>
                          <th className="py-3 px-4">Monthly Rate</th>
                          <th className="py-3 px-4">Manage Plan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {users.filter(u => u.plan === 'pro' || u.plan === 'enterprise').map((u) => (
                          <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3 px-4">
                              <div className="font-semibold text-slate-900">{u.displayName}</div>
                              <div className="font-mono text-slate-500 text-[11px]">{u.email}</div>
                            </td>
                            <td className="py-3 px-4">
                              <div className="text-slate-800 font-medium">{u.institution || 'Independent Lab'}</div>
                              <div className="text-slate-500 text-[11px]">{u.specialty}</div>
                            </td>
                            <td className="py-3 px-4">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                u.plan === 'enterprise' 
                                  ? 'bg-purple-100 text-purple-800 border border-purple-200' 
                                  : 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                              }`}>
                                {u.plan === 'enterprise' ? 'Enterprise Lab' : 'Pro Researcher'}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-mono font-bold text-slate-900">
                              {u.plan === 'enterprise' ? '$99 / mo' : '$29 / mo'}
                            </td>
                            <td className="py-3 px-4">
                              <select
                                value={u.plan}
                                onChange={async (e) => {
                                  const newPlan = e.target.value as 'starter' | 'pro' | 'enterprise';
                                  try {
                                    await updateUserPlan(u.id, newPlan);
                                    setUsers(prev => prev.map(item => item.id === u.id ? { ...item, plan: newPlan } : item));
                                  } catch (err: any) {
                                    alert('Could not update user plan: ' + err.message);
                                  }
                                }}
                                className="bg-slate-50 border border-slate-300 rounded px-2 py-1 text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                              >
                                <option value="starter">Downgrade to Starter ($0)</option>
                                <option value="pro">Pro ($29/mo)</option>
                                <option value="enterprise">Enterprise ($99/mo)</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Developer & Secret Key Instructions */}
              <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 space-y-2">
                <div className="font-bold flex items-center gap-1.5 text-blue-950">
                  <ShieldCheck className="w-4 h-4 text-blue-700" />
                  <span>Stripe Webhooks & Secret Key Automation</span>
                </div>
                <p className="text-blue-900/80 leading-relaxed">
                  Your live publishable key (<code className="font-mono bg-blue-100 px-1 py-0.5 rounded text-blue-950">pk_live_51ONFCC...</code>) is actively connected. To enable automated server-to-server Checkout Session creation and webhook reconciliation, you can optionally add your Stripe Secret Key (<code className="font-mono bg-blue-100 px-1 py-0.5 rounded text-blue-950">STRIPE_SECRET_KEY=sk_live_...</code>) in your environment secrets.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-slate-500 flex items-center gap-1.5 flex-wrap">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Admin view for: <strong className="text-slate-700">{ADMIN_EMAIL}</strong></span>
            <span>•</span>
            <a
              href="https://console.firebase.google.com/project/lyrical-stratum-7cb1c/firestore/databases/ai-studio-pubmedpertinence-478d8bf8-7e7e-4949-bce5-0b4192708076/data"
              target="_blank"
              rel="noreferrer"
              className="text-blue-600 hover:underline font-semibold flex items-center gap-1"
            >
              <span>Open in Firebase Console</span>
            </a>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 hover:bg-black text-white font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Close Console
          </button>
        </div>
      </div>
    </div>
  );
};
