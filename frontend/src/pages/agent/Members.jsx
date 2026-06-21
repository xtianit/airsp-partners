import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Users, Search, TrendingUp, Banknote, Download, Building2 } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { useAgentMembers, useAgentCommissions } from '../../hooks/useApi';

const fadeUp = {
  hidden:  { opacity: 0, y: 16 },
  visible: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.05 } }),
};

// ── Agent Members ────────────────────────────────────────────────
export function AgentMembers() {
  const { data: members = [], isLoading } = useAgentMembers();
  const [search, setSearch] = useState('');

  const filtered = members.filter(m =>
    !search ||
    `${m.firstname} ${m.lastname}`.toLowerCase().includes(search.toLowerCase()) ||
    m.email?.toLowerCase().includes(search.toLowerCase())
  );

  const totalBalance = members.reduce((s, m) => s + parseFloat(m.balance || 0), 0);

  return (
    <DashboardLayout title="My Members">
      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Total Members',   value: members.length,             color: 'bg-navy-800',  icon: Users },
          { label: 'Active Investors',value: members.filter(m => m.inv_status === 'active').length, color: 'bg-forest-600', icon: TrendingUp },
          { label: 'Portfolio Value', value: `₦${totalBalance.toLocaleString('en-NG', { maximumFractionDigits:0 })}`, color: 'bg-gold-500', icon: Banknote },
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

      {/* Search + table */}
      <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={3}
        className="card overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex gap-3">
          <div className="flex-1 relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search members by name or email…"
              className="input-field pl-9 text-sm py-2.5" />
          </div>
        </div>

        {isLoading ? (
          <div className="p-6 space-y-3">
            {[1,2,3,4].map(i => <div key={i} className="h-14 bg-gray-100 rounded-xl animate-pulse" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-gray-300">
            <Users size={44} className="mx-auto mb-3 opacity-30" />
            <p className="text-gray-400">No members found.</p>
          </div>
        ) : (
          <>
            {/* Desktop */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    {['Member', 'Country', 'Balance', 'Units', 'Inv. Status', 'Joined'].map(h => (
                      <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map((m, i) => (
                    <motion.tr key={m.id} variants={fadeUp} initial="hidden" animate="visible" custom={i}
                      className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-navy-100 rounded-full flex items-center justify-center text-navy-700 font-bold text-xs flex-shrink-0">
                            {m.firstname?.[0]}{m.lastname?.[0]}
                          </div>
                          <div>
                            <div className="font-medium text-navy-900">{m.firstname} {m.lastname}</div>
                            <div className="text-xs text-gray-400 truncate max-w-[160px]">{m.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-gray-500">{m.country_name || '—'}</td>
                      <td className="px-5 py-4 font-semibold text-navy-900">₦{parseFloat(m.balance || 0).toLocaleString()}</td>
                      <td className="px-5 py-4 text-navy-900">{parseFloat(m.units || 0).toFixed(2)}</td>
                      <td className="px-5 py-4">
                        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full
                          ${m.inv_status === 'active' ? 'bg-green-100 text-green-700' :
                            m.inv_status === 'inactive' ? 'bg-gray-100 text-gray-500' : 'bg-yellow-100 text-yellow-700'}`}>
                          {m.inv_status || 'inactive'}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-gray-500">
                        {m.created_at ? new Date(m.created_at).toLocaleDateString('en-NG', { day:'2-digit', month:'short', year:'numeric' }) : '—'}
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile */}
            <div className="md:hidden divide-y divide-gray-50">
              {filtered.map((m, i) => (
                <div key={m.id} className="p-4 flex items-center gap-3">
                  <div className="w-10 h-10 bg-navy-100 rounded-full flex items-center justify-center text-navy-700 font-bold flex-shrink-0">
                    {m.firstname?.[0]}{m.lastname?.[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-navy-900 text-sm">{m.firstname} {m.lastname}</div>
                    <div className="text-xs text-gray-400">{m.country_name} · ₦{parseFloat(m.balance||0).toLocaleString()}</div>
                  </div>
                  <span className={`text-xs font-semibold px-2 py-1 rounded-full flex-shrink-0
                    ${m.status === 'approved' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                    {m.status}
                  </span>
                </div>
              ))}
            </div>

            <div className="px-5 py-3 bg-gray-50 border-t text-xs text-gray-400">
              {filtered.length} member{filtered.length !== 1 ? 's' : ''}
            </div>
          </>
        )}
      </motion.div>
    </DashboardLayout>
  );
}

// ── Agent Commissions ────────────────────────────────────────────
export function AgentCommissions() {
  const { data: commissions = [], isLoading } = useAgentCommissions();

  const total    = commissions.reduce((s, c) => s + parseFloat(c.amount || 0), 0);
  const thisMonth = commissions.filter(c => {
    const d = new Date(c.ledger_date);
    const n = new Date();
    return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth();
  }).reduce((s, c) => s + parseFloat(c.amount || 0), 0);

  const csvExport = () => {
    const header = 'Date,Factory,Amount';
    const rows   = commissions.map(c => `${c.ledger_date},"${c.factory_name || ''}",${c.amount}`);
    const blob   = new Blob([[header, ...rows].join('\n')], { type: 'text/csv' });
    const url    = URL.createObjectURL(blob);
    const a      = document.createElement('a'); a.href = url; a.download = 'commissions.csv'; a.click();
  };

  return (
    <DashboardLayout title="Commission Ledger">
      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        {[
          { label: 'Total Earned',    value: `₦${total.toLocaleString('en-NG',{maximumFractionDigits:0})}`,      sub: 'Lifetime commission', color: 'bg-navy-800', icon: Banknote },
          { label: 'This Month',      value: `₦${thisMonth.toLocaleString('en-NG',{maximumFractionDigits:0})}`,  sub: 'Current month',       color: 'bg-gold-500', icon: TrendingUp },
        ].map((s, i) => {
          const Icon = s.icon;
          return (
            <motion.div key={s.label} variants={fadeUp} initial="hidden" animate="visible" custom={i}
              className="card p-6 flex items-center gap-5">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0 ${s.color}`}>
                <Icon size={26} className="text-white" />
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-navy-900">{s.value}</div>
                <div className="text-gray-500 text-sm">{s.label}</div>
                <div className="text-gray-400 text-xs">{s.sub}</div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Table */}
      <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={2}
        className="card overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <h3 className="font-display font-bold text-navy-900">Commission Log</h3>
          <button onClick={csvExport}
            className="flex items-center gap-2 text-sm text-gray-600 border border-gray-200 px-3 py-2 rounded-lg
              hover:border-navy-800 hover:text-navy-800 transition-colors">
            <Download size={14} /> Export
          </button>
        </div>

        {isLoading ? (
          <div className="p-6 space-y-3">
            {[1,2,3].map(i => <div key={i} className="h-12 bg-gray-100 rounded-xl animate-pulse" />)}
          </div>
        ) : commissions.length === 0 ? (
          <div className="text-center py-16">
            <Banknote size={44} className="mx-auto mb-3 text-gray-200" />
            <p className="text-gray-400">No commissions yet. Share your referral link to start earning.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  {['Date', 'Factory', 'Amount', 'Currency'].map(h => (
                    <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {commissions.map((c, i) => (
                  <motion.tr key={c.id} variants={fadeUp} initial="hidden" animate="visible" custom={i}
                    className="hover:bg-gray-50">
                    <td className="px-5 py-4 text-gray-500 whitespace-nowrap">
                      {c.ledger_date ? new Date(c.ledger_date).toLocaleDateString('en-NG', { day:'2-digit', month:'short', year:'numeric' }) : '—'}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 bg-navy-50 rounded-lg flex items-center justify-center flex-shrink-0">
                          <Building2 size={13} className="text-navy-600" />
                        </div>
                        <span className="font-medium text-navy-900 truncate max-w-[180px]">{c.factory_name || '—'}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 font-bold text-navy-900">₦{parseFloat(c.amount).toLocaleString()}</td>
                    <td className="px-5 py-4 text-gray-500">{c.currency || 'NGN'}</td>
                  </motion.tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-navy-50 border-t-2 border-navy-100">
                  <td colSpan={2} className="px-5 py-3.5 font-bold text-navy-900">Total</td>
                  <td className="px-5 py-3.5 font-display font-bold text-navy-900 text-lg">
                    ₦{total.toLocaleString('en-NG', { maximumFractionDigits: 0 })}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </motion.div>
    </DashboardLayout>
  );
}

export default AgentMembers;
