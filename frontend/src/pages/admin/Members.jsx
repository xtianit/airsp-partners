import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Users, Search, CheckCircle2, XCircle, Clock, ChevronDown, Filter } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { useAdminMembers, useUpdateMemberStatus, useCountries } from '../../hooks/useApi';

const fadeUp = {
  hidden:  { opacity: 0, y: 16 },
  visible: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.04 } }),
};

const STATUS_OPTIONS = ['approved', 'pending', 'suspended', 'banned'];

function StatusBadge({ status }) {
  const map = {
    approved:  'bg-green-100 text-green-700',
    pending:   'bg-yellow-100 text-yellow-700',
    suspended: 'bg-orange-100 text-orange-600',
    banned:    'bg-red-100 text-red-600',
  };
  return (
    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${map[status] || 'bg-gray-100 text-gray-500'}`}>
      {status ? status.charAt(0).toUpperCase() + status.slice(1) : '—'}
    </span>
  );
}

function ActionMenu({ member, onUpdate }) {
  const [open, setOpen]       = useState(false);
  const [pos,  setPos]        = useState({ top: 0, right: 0 });
  const btnRef                = useRef(null);
  const actions               = ['approved','suspended','pending','banned'].filter(s => s !== member.status);

  const handleOpen = () => {
    if (!open && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      setPos({ top: rect.bottom + window.scrollY + 4, right: window.innerWidth - rect.right });
    }
    setOpen(!open);
  };

  return (
    <div className="relative">
      <button ref={btnRef} onClick={handleOpen}
        className="flex items-center gap-1 text-xs font-medium text-navy-700 border border-gray-200 px-3 py-1.5 rounded-lg hover:border-navy-800 transition-colors">
        Actions <ChevronDown size={12} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            className="fixed bg-white border border-gray-100 rounded-xl shadow-xl z-50 min-w-[140px] overflow-hidden"
            style={{ top: pos.top, right: pos.right }}
          >
            {actions.map(s => (
              <button key={s} onClick={() => { onUpdate(member.id, s); setOpen(false); }}
                className={`w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 transition-colors font-medium
                  ${s === 'approved' ? 'text-green-700' : s === 'banned' ? 'text-red-600' : 'text-gray-700'}`}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function AdminMembers() {
  const [search,    setSearch]    = useState('');
  const [statusFil, setStatusFil] = useState('');
  const [country,   setCountry]   = useState('');
  const [page,      setPage]      = useState(1);

  const { data: members = [], isLoading, refetch } = useAdminMembers({ search, status: statusFil, country, page, limit: 20 });
  const { data: countries = [] } = useCountries();
  const updateStatus = useUpdateMemberStatus();

  const handleStatusUpdate = async (id, status) => {
    await updateStatus.mutateAsync({ id, status });
    refetch();
  };

  const counts = {
    all:       members.length,
    approved:  members.filter(m => m.status === 'approved').length,
    pending:   members.filter(m => m.status === 'pending').length,
    suspended: members.filter(m => m.status === 'suspended').length,
  };

  return (
    <DashboardLayout title="Member Management">
      {/* Quick filter tabs */}
      <div className="flex gap-2 mb-5 flex-wrap">
        {[
          { label: `All (${counts.all})`,          val: ''          },
          { label: `Approved (${counts.approved})`, val: 'approved'  },
          { label: `Pending (${counts.pending})`,   val: 'pending'   },
          { label: `Suspended (${counts.suspended})`,val: 'suspended'},
        ].map(tab => (
          <button key={tab.val} onClick={() => { setStatusFil(tab.val); setPage(1); }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors border
              ${statusFil === tab.val
                ? 'bg-navy-800 text-white border-navy-800'
                : 'bg-white text-gray-600 border-gray-200 hover:border-navy-800 hover:text-navy-800'}`}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search + filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="flex-1 relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search by name, email, phone…"
            className="input-field pl-9 text-sm py-2.5" />
        </div>
        <select value={country} onChange={e => { setCountry(e.target.value); setPage(1); }}
          className="input-field text-sm py-2.5 w-full sm:w-48">
          <option value="">All Countries</option>
          {countries.map(c => <option key={c.code} value={c.code}>{c.name}</option>)}
        </select>
      </div>

      {/* Table */}
      <motion.div variants={fadeUp} initial="hidden" animate="visible"
        className="card overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {[1,2,3,4,5].map(i => <div key={i} className="h-14 bg-gray-100 rounded-xl animate-pulse" />)}
          </div>
        ) : members.length === 0 ? (
          <div className="text-center py-16">
            <Users size={44} className="mx-auto mb-3 text-gray-200" />
            <p className="text-gray-400">No members match your filters.</p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    {['Member', 'Contact', 'Country', 'Investment', 'Joined', 'Status', 'Actions'].map(h => (
                      <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {members.map((m, i) => (
                    <motion.tr key={m.id} variants={fadeUp} initial="hidden" animate="visible" custom={i}
                      className="hover:bg-gray-50 transition-colors group">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-navy-100 rounded-full flex items-center justify-center text-navy-700 font-bold text-sm flex-shrink-0">
                            {m.firstname?.[0]}{m.lastname?.[0]}
                          </div>
                          <div>
                            <div className="font-semibold text-navy-900">{m.firstname} {m.lastname}</div>
                            <code className="text-xs text-gray-400 font-mono">{m.transaction_code?.slice(0,14)}…</code>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="text-navy-900 truncate max-w-[160px]">{m.email}</div>
                        <div className="text-gray-400 text-xs">{m.phone}</div>
                      </td>
                      <td className="px-5 py-4 text-gray-500">{m.country_name || '—'}</td>
                      <td className="px-5 py-4">
                        <div className="font-semibold text-navy-900">₦{parseFloat(m.balance||0).toLocaleString()}</div>
                        <div className="text-xs text-gray-400">{parseFloat(m.units||0).toFixed(2)} units</div>
                      </td>
                      <td className="px-5 py-4 text-gray-500 whitespace-nowrap">
                        {m.created_at ? new Date(m.created_at).toLocaleDateString('en-NG',{day:'2-digit',month:'short',year:'numeric'}) : '—'}
                      </td>
                      <td className="px-5 py-4"><StatusBadge status={m.status} /></td>
                      <td className="px-5 py-4">
                        <ActionMenu member={m} onUpdate={handleStatusUpdate} />
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="lg:hidden divide-y divide-gray-50">
              {members.map((m, i) => (
                <div key={m.id} className="p-4">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 bg-navy-100 rounded-full flex items-center justify-center text-navy-700 font-bold flex-shrink-0">
                        {m.firstname?.[0]}{m.lastname?.[0]}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-navy-900 text-sm">{m.firstname} {m.lastname}</div>
                        <div className="text-xs text-gray-400 truncate">{m.email}</div>
                      </div>
                    </div>
                    <StatusBadge status={m.status} />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="text-xs text-gray-400">
                      {m.country_name} · ₦{parseFloat(m.balance||0).toLocaleString()}
                    </div>
                    <ActionMenu member={m} onUpdate={handleStatusUpdate} />
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination footer */}
            <div className="flex items-center justify-between px-5 py-3.5 bg-gray-50 border-t border-gray-100">
              <span className="text-xs text-gray-400">{members.length} member{members.length!==1?'s':''} on this page</span>
              <div className="flex gap-2">
                <button disabled={page <= 1} onClick={() => setPage(p => p-1)}
                  className="px-3 py-1.5 text-xs font-medium border border-gray-200 rounded-lg disabled:opacity-40 hover:border-navy-800 hover:text-navy-800 transition-colors">
                  Prev
                </button>
                <span className="px-3 py-1.5 text-xs text-gray-500">Page {page}</span>
                <button onClick={() => setPage(p => p+1)}
                  className="px-3 py-1.5 text-xs font-medium border border-gray-200 rounded-lg hover:border-navy-800 hover:text-navy-800 transition-colors">
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </motion.div>
    </DashboardLayout>
  );
}