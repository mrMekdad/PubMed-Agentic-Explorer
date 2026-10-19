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
  RefreshCw
} from 'lucide-react';
import { 
  subscribeToConnectionLogs, 
  subscribeToAllUsers, 
  type ConnectionLog, 
  type UserProfileData 
} from '../firebase';

interface AdminConnectionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUserEmail?: string;
}

export const AdminConnectionsModal: React.FC<AdminConnectionsModalProps> = ({
  isOpen,
  onClose,
  currentUserEmail,
}) => {
  const [logs, setLogs] = useState<ConnectionLog[]>([]);
  const [users, setUsers] = useState<UserProfileData[]>([]);
  const [filterText, setFilterText] = useState('');
  const [activeTab, setActiveTab] = useState<'connections' | 'users'>('connections');
  const [isLoading, setIsLoading] = useState(true);
  const [listenerError, setListenerError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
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
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 sm:p-5 bg-slate-50 border-b border-slate-200 text-xs">
          <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
            <span className="text-slate-500 font-semibold uppercase tracking-wider text-[10px] block mb-1">
              Total Logged Connections
            </span>
            <div className="text-xl font-bold font-mono text-slate-900 flex items-center gap-2">
              <span>{logs.length}</span>
              <Activity className="w-4 h-4 text-emerald-600" />
            </div>
          </div>

          <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
            <span className="text-slate-500 font-semibold uppercase tracking-wider text-[10px] block mb-1">
              Registered Accounts
            </span>
            <div className="text-xl font-bold font-mono text-slate-900 flex items-center gap-2">
              <span>{users.length}</span>
              <ShieldCheck className="w-4 h-4 text-blue-600" />
            </div>
          </div>

          <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
            <span className="text-slate-500 font-semibold uppercase tracking-wider text-[10px] block mb-1">
              Commercial Conversion Rate
            </span>
            <div className="text-xl font-bold font-mono text-purple-700 flex items-center gap-2">
              <span>
                {users.length > 0 
                  ? `${Math.round((users.filter(u => u.plan === 'pro' || u.plan === 'enterprise').length / users.length) * 100)}%` 
                  : '0%'}
              </span>
              <Sparkles className="w-4 h-4 text-purple-600" />
            </div>
          </div>
        </div>

        {/* Tab & Filter bar */}
        <div className="px-4 sm:px-6 py-3 border-b border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-2">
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
          ) : (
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
                          <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] uppercase ${
                            u.plan === 'enterprise' 
                              ? 'bg-purple-100 text-purple-800'
                              : u.plan === 'pro'
                              ? 'bg-indigo-100 text-indigo-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}>
                            {u.plan}
                          </span>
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
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
          <div className="text-slate-500 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Admin view restricted to: <strong className="text-slate-700">{currentUserEmail}</strong></span>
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
