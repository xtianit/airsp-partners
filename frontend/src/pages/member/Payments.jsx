import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  CreditCard, CheckCircle2, Clock, XCircle,
  Building2, Download, Filter, Search,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { usePaymentHistory } from '../../hooks/useApi';

const fadeUp = {
  hidden:  { opacity: 0, y: 16 },
  visible: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.05, duration: 0.45 } }),
};

const STATUS_CONFIG = {
  approved: { color: 'bg-green-100 text-green-700',  icon: CheckCircle2, label: 'Approved' },
  pending:  { color: 'bg-yellow-100 text-yellow-700', icon: Clock,         label: 'Pending'  },
  failed:   { color: 'bg-red-100 text-red-600',       icon: XCircle,       label: 'Failed'   },
  refunded: { color: 'bg-blue-100 text-blue-700',     icon: CheckCircle2,  label: 'Refunded' },
};

function StatusBadge({ status }) {
  const cfg  = STATUS_CONFIG[status?.toLowerCase()] || STATUS_CONFIG.pending;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${cfg.color}`}>
      <Icon size={12} /> {cfg.label}
    </span>
  );
}

function SummaryCard({ label, value, sub, color, index }) {
  return (
    <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={index}
      className="card p-5">
      <div className={`w-2 h-8 rounded-full ${color} mb-3`} />
      <div className="font-display text-2xl font-bold text-navy-900">{value}</div>
      <div className="text-gray-500 text-sm font-medium">{label}</div>
      {sub && <div className="text-xs text-gray-400 mt-0.5">{sub}</div>}
    </motion.div>
  );
}

export default function MemberPayments() {
  const { data: payments = [], isLoading } = usePaymentHistory();
  const [search,    setSearch]    = useState('');
  const [statusFil, setStatusFil] = useState('');

  // Summary stats
  const approved = payments.filter(p => p.status === 'approved');
  const totalPaid = approved.reduce((s, p) => s + parseFloat(p.amount_ngn || p.amount || 0), 0);
  const totalSlots = approved.reduce((s, p) => s + (parseInt(p.slots) || 0), 0);

  // Filtered list
  const filtered = payments.filter(p => {
    const matchSearch = !search ||
      p.factory_name?.toLowerCase().includes(search.toLowerCase()) ||
      p.transaction_code?.toLowerCase().includes(search.toLowerCase()) ||
      p.reference?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = !statusFil || p.status === statusFil;
    return matchSearch && matchStatus;
  });

  const csvExport = () => {
    const header = 'Date,Factory,Reference,Amount,Currency,Slots,Status';
    const rows   = approved.map(p =>
      `${p.payment_date || p.created_at?.slice(0,10)},"${p.factory_name || ''}",${p.reference || p.transaction_code},${p.amount},${p.currency},${p.slots},${p.status}`
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a'); a.href = url; a.download = 'airsp_payments.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardLayout title="Payment History">
      {/* Summary row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <SummaryCard index={0} label="Total Invested (NGN)" color="bg-navy-800"
          value={`₦${totalPaid.toLocaleString('en-NG', { maximumFractionDigits: 0 })}`}
          sub={`${approved.length} approved transactions`} />
        <SummaryCard index={1} label="Total Slots Purchased" color="bg-gold-500"
          value={totalSlots.toLocaleString()} sub="Across all factories" />
        <SummaryCard index={2} label="Total Transactions" color="bg-forest-600"
          value={payments.length}
          sub={`${payments.filter(p => p.status === 'pending').length} pending`} />
      </div>

      {/* Table card */}
      <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={3}
        className="card overflow-hidden">
        {/* Toolbar */}
        <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search by factory, reference…"
              className="input-field pl-9 text-sm py-2.5" />
          </div>
          <select value={statusFil} onChange={e => setStatusFil(e.target.value)}
            className="input-field text-sm py-2.5 w-full sm:w-40">
            <option value="">All Statuses</option>
            {Object.entries(STATUS_CONFIG).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
          <button onClick={csvExport}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-gray-200
              text-sm font-medium text-gray-600 hover:border-navy-800 hover:text-navy-800 transition-colors">
            <Download size={15} /> Export CSV
          </button>
        </div>

        {/* Table */}
        {isLoading ? (
          <div className="p-6 space-y-3">
            {[1,2,3,4,5].map(i => <div key={i} className="h-14 bg-gray-100 rounded-xl animate-pulse" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 text-gray-300">
            <CreditCard size={48} className="mx-auto mb-4 opacity-30" />
            <p className="font-medium text-gray-400">No transactions found.</p>
            {search || statusFil
              ? <button onClick={() => { setSearch(''); setStatusFil(''); }}
                  className="mt-3 text-sm text-navy-700 hover:text-gold-500 font-semibold">Clear filters</button>
              : null}
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    {['Date', 'Factory', 'Reference', 'Amount', 'Slots', 'Status'].map(h => (
                      <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map((p, i) => (
                    <motion.tr key={p.id} variants={fadeUp} initial="hidden" animate="visible" custom={i}
                      className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-4 text-gray-500 whitespace-nowrap">
                        {p.payment_date || new Date(p.created_at).toLocaleDateString('en-NG', { day:'2-digit', month:'short', year:'numeric' })}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 bg-navy-50 rounded-lg flex items-center justify-center flex-shrink-0">
                            <Building2 size={14} className="text-navy-600" />
                          </div>
                          <span className="font-medium text-navy-900 truncate max-w-[160px]">
                            {p.factory_name || '—'}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <code className="text-xs bg-gray-100 px-2 py-1 rounded font-mono text-gray-600">
                          {(p.reference || p.transaction_code || '').slice(0, 20)}…
                        </code>
                      </td>
                      <td className="px-5 py-4 font-semibold text-navy-900 whitespace-nowrap">
                        {p.currency_symbol || '₦'}{parseFloat(p.amount).toLocaleString()}
                        {p.currency && p.currency !== 'NGN' && (
                          <span className="ml-1 text-xs text-gray-400 font-normal">({p.currency})</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-center font-semibold text-navy-900">{p.slots}</td>
                      <td className="px-5 py-4"><StatusBadge status={p.status} /></td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden divide-y divide-gray-50">
              {filtered.map((p, i) => (
                <motion.div key={p.id} variants={fadeUp} initial="hidden" animate="visible" custom={i}
                  className="p-4 flex items-start gap-3">
                  <div className="w-10 h-10 bg-navy-50 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Building2 size={18} className="text-navy-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-semibold text-navy-900 text-sm truncate">{p.factory_name || 'Factory'}</span>
                      <StatusBadge status={p.status} />
                    </div>
                    <div className="text-xs text-gray-400 mb-1">
                      {p.payment_date || new Date(p.created_at).toLocaleDateString()} · {p.slots} slot{p.slots !== 1 ? 's' : ''}
                    </div>
                    <div className="font-bold text-navy-900">
                      {p.currency_symbol || '₦'}{parseFloat(p.amount).toLocaleString()}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Footer count */}
            <div className="px-5 py-3.5 bg-gray-50 border-t border-gray-100 text-xs text-gray-400">
              Showing {filtered.length} of {payments.length} transactions
            </div>
          </>
        )}
      </motion.div>
    </DashboardLayout>
  );
}
