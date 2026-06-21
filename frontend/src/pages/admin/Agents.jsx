import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Award, Search, Users, Banknote, ChevronDown } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { useAdminAgents } from '../../hooks/useApi';
import api from '../../lib/api';
import toast from 'react-hot-toast';

const fadeUp = {
  hidden:  { opacity: 0, y: 16 },
  visible: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.05 } }),
};

function StatusBadge({ status }) {
  const map = {
    approved:  'bg-green-100 text-green-700',
    pending:   'bg-yellow-100 text-yellow-700',
    suspended: 'bg-orange-100 text-orange-600',
  };
  return (
    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${map[status] || 'bg-gray-100 text-gray-500'}`}>
      {status ? status.charAt(0).toUpperCase() + status.slice(1) : '—'}
    </span>
  );
}

function AgentActionMenu({ agent, onUpdate }) {
  const [open, setOpen] = useState(false);
  const actions = ['approved','pending','suspended'].filter(s => s !== agent.status);

  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)}
        className="flex items-center gap-1 text-xs font-medium text-navy-700 border border-gray-200 px-3 py-1.5 rounded-lg hover:border-navy-800 transition-colors">
        Actions <ChevronDown size={12} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-1 bg-white border border-gray-100 rounded-xl shadow-xl z-20 min-w-[140px] overflow-hidden">
            {actions.map(s => (
              <button key={s} onClick={() => { onUpdate(agent.id, s); setOpen(false); }}
                className={`w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 transition-colors font-medium
                  ${s === 'approved' ? 'text-green-700' : s === 'suspended' ? 'text-orange-600' : 'text-gray-700'}`}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function AdminAgents() {
  const [search, setSearch] = useState('');
  const { data: agents = [], isLoading, refetch } = useAdminAgents();

  const filtered = agents.filter(a =>
    !search ||
    a.agency_name?.toLowerCase().includes(search.toLowerCase()) ||
    a.email?.toLowerCase().includes(search.toLowerCase()) ||
    a.agent_id?.toLowerCase().includes(search.toLowerCase())
  );

  const totalCommission = agents.reduce((s, a) => s + parseFloat(a.commission_total || 0), 0);
  const activeCount     = agents.filter(a => a.status === 'approved').length;
  const totalMembers    = agents.reduce((s, a) => s + parseInt(a.member_count || 0), 0);

  const handleUpdate = async (id, status) => {
    try {
      await api.patch(`/admin/agents/${id}/status`, { status });
      toast.success(`Agent ${status}.`);
      refetch();
    } catch {
      toast.error('Failed to update agent status.');
    }
  };

  return (
    <DashboardLayout title="Agent Management">
      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Total Agents',     value: agents.length,         icon: Award,    color: 'bg-navy-800'  },
          { label: 'Active Agents',    value: activeCount,            icon: Users,    color: 'bg-forest-600'},
          { label: 'Total Commissions',value: `₦${totalCommission.toLocaleString('en-NG',{maximumFractionDigits:0})}`, icon: Banknote, color: 'bg-gold-500' },
        ].map((s, i) => {
          const Icon = s.icon;
          return (
            <motion.div key={s.label} variants={fadeUp} initial="hidden" animate="visible" custom={i}
              className="card p-5 flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${s.color}`}>
                <Icon size={22} className="text-white" />
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-navy-900">{s.value}</div>
                <div className="text-gray-500 text-sm">{s.label}</div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Search */}
      <div className="mb-5">
        <div className="relative max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search agents by name, ID, or email…"
            className="input-field pl-9 text-sm py-2.5" />
        </div>
      </div>

      {/* Table */}
      <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={3}
        className="card overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {[1,2,3].map(i => <div key={i} className="h-16 bg-gray-100 rounded-xl animate-pulse" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <Award size={44} className="mx-auto mb-3 text-gray-200" />
            <p className="text-gray-400">No agents found.</p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    {['Agent', 'Agent ID', 'Country', 'Members', 'Commission', 'Joined', 'Status', 'Actions'].map(h => (
                      <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map((a, i) => (
                    <motion.tr key={a.id} variants={fadeUp} initial="hidden" animate="visible" custom={i}
                      className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-navy-800 rounded-lg flex items-center justify-center text-gold-500 font-bold text-sm flex-shrink-0">
                            {a.agency_name?.[0]}
                          </div>
                          <div>
                            <div className="font-semibold text-navy-900 truncate max-w-[140px]">{a.agency_name}</div>
                            <div className="text-xs text-gray-400 truncate max-w-[140px]">{a.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <code className="text-xs bg-navy-50 text-navy-700 px-2 py-1 rounded font-mono font-semibold">
                          {a.agent_id}
                        </code>
                      </td>
                      <td className="px-5 py-4 text-gray-500">{a.country_name || '—'}</td>
                      <td className="px-5 py-4 text-center font-semibold text-navy-900">{a.member_count || 0}</td>
                      <td className="px-5 py-4 font-semibold text-navy-900">
                        ₦{parseFloat(a.commission_total||0).toLocaleString()}
                      </td>
                      <td className="px-5 py-4 text-gray-500 whitespace-nowrap">
                        {a.created_at ? new Date(a.created_at).toLocaleDateString('en-NG',{day:'2-digit',month:'short',year:'numeric'}) : '—'}
                      </td>
                      <td className="px-5 py-4"><StatusBadge status={a.status} /></td>
                      <td className="px-5 py-4"><AgentActionMenu agent={a} onUpdate={handleUpdate} /></td>
                    </motion.tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-navy-50 border-t-2 border-navy-100">
                    <td colSpan={3} className="px-5 py-3.5 font-bold text-navy-800">Totals</td>
                    <td className="px-5 py-3.5 text-center font-bold text-navy-900">{totalMembers}</td>
                    <td className="px-5 py-3.5 font-display font-bold text-navy-900">
                      ₦{totalCommission.toLocaleString('en-NG',{maximumFractionDigits:0})}
                    </td>
                    <td colSpan={3} />
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden divide-y divide-gray-50">
              {filtered.map((a, i) => (
                <div key={a.id} className="p-4">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 bg-navy-800 rounded-lg flex items-center justify-center text-gold-500 font-bold flex-shrink-0">
                        {a.agency_name?.[0]}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-navy-900 text-sm truncate">{a.agency_name}</div>
                        <code className="text-xs text-navy-600 font-mono">{a.agent_id}</code>
                      </div>
                    </div>
                    <StatusBadge status={a.status} />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="text-xs text-gray-400">
                      {a.member_count || 0} members · ₦{parseFloat(a.commission_total||0).toLocaleString()}
                    </div>
                    <AgentActionMenu agent={a} onUpdate={handleUpdate} />
                  </div>
                </div>
              ))}
            </div>

            <div className="px-5 py-3 bg-gray-50 border-t text-xs text-gray-400">
              {filtered.length} agent{filtered.length!==1?'s':''}
            </div>
          </>
        )}
      </motion.div>
    </DashboardLayout>
  );
}
