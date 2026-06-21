import React from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, CreditCard, Building2, ArrowRight, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { useMemberProfile, useMemberInvestment, usePaymentHistory } from '../../hooks/useApi';

const fadeUp = {
  hidden:  { opacity:0, y:20 },
  visible: (i=0) => ({ opacity:1, y:0, transition:{ delay:i*0.08, duration:0.5 } }),
};

function StatCard({ title, value, sub, icon:Icon, color, index }) {
  return (
    <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={index}
      className="card p-6">
      <div className="flex items-start justify-between mb-4">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
          <Icon size={22} className="text-white" />
        </div>
      </div>
      <div className="font-display text-3xl font-bold text-navy-900 mb-1">{value}</div>
      <div className="text-gray-500 text-sm font-medium">{title}</div>
      {sub && <div className="text-xs text-gray-400 mt-1">{sub}</div>}
    </motion.div>
  );
}

function StatusBadge({ status }) {
  const map = {
    approved: { color:'bg-green-100 text-green-700', icon:CheckCircle2, label:'Approved' },
    pending:  { color:'bg-yellow-100 text-yellow-700', icon:Clock, label:'Pending' },
    failed:   { color:'bg-red-100 text-red-700', icon:XCircle, label:'Failed' },
    active:   { color:'bg-blue-100 text-blue-700', icon:CheckCircle2, label:'Active' },
    inactive: { color:'bg-gray-100 text-gray-600', icon:Clock, label:'Inactive' },
  };
  const cfg = map[status?.toLowerCase()] || map.pending;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${cfg.color}`}>
      <Icon size={12} /> {cfg.label}
    </span>
  );
}

// Generate placeholder chart data from payment history
function buildChartData(payments = []) {
  if (!payments.length) return [];
  const map = {};
  payments.forEach(p => {
    const d = p.payment_date || p.created_at?.slice(0,10);
    if (d) map[d] = (map[d] || 0) + parseFloat(p.amount_ngn || p.amount || 0);
  });
  return Object.entries(map).sort().slice(-10).map(([date, amount]) => ({
    date: new Date(date).toLocaleDateString('en-NG', { month:'short', day:'numeric' }),
    amount,
  }));
}

export default function MemberDashboard() {
  const { data: profile }    = useMemberProfile();
  const { data: investments } = useMemberInvestment();
  const { data: payments }    = usePaymentHistory();

  const inv         = Array.isArray(investments) ? investments[0] : null;
  const chartData   = buildChartData(payments);
  const totalPaid   = (payments || []).filter(p => p.status === 'approved')
                        .reduce((s, p) => s + parseFloat(p.amount_ngn || 0), 0);

  return (
    <DashboardLayout title="Dashboard">
      {/* Welcome banner */}
      <motion.div variants={fadeUp} initial="hidden" animate="visible"
        className="bg-navy-gradient rounded-2xl p-6 mb-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-gold-500/10 rounded-full -translate-y-1/2 translate-x-1/4" />
        <div className="relative z-10">
          <p className="text-gold-500 text-sm font-semibold mb-1">Welcome back 👋</p>
          <h2 className="font-display text-2xl font-bold text-white mb-2">
            {profile?.firstname} {profile?.lastname}
          </h2>
          <p className="text-gray-300 text-sm">
            {inv?.status === 'active'
              ? `Your investment in ${inv.factory_name || 'your factory'} is active.`
              : 'Your account is ready. Browse factories to start investing.'}
          </p>
          {inv?.status !== 'active' && (
            <Link to="/factories" className="btn-primary mt-4 inline-flex text-sm py-2">
              Browse Factories <ArrowRight size={15} />
            </Link>
          )}
        </div>
      </motion.div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard index={0} title="Investment Balance" icon={TrendingUp}
          value={`₦${parseFloat(inv?.balance||0).toLocaleString()}`}
          sub={`${inv?.units||0} slots held`}
          color="bg-navy-800" />
        <StatCard index={1} title="Total Invested" icon={CreditCard}
          value={`₦${totalPaid.toLocaleString()}`}
          sub="All approved payments"
          color="bg-earth-600" />
        <StatCard index={2} title="Account Status" icon={CheckCircle2}
          value={profile?.status ? profile.status.charAt(0).toUpperCase() + profile.status.slice(1) : '—'}
          sub="Member account"
          color={profile?.status === 'approved' ? 'bg-forest-600' : 'bg-yellow-500'} />
        <StatCard index={3} title="Active Factory" icon={Building2}
          value={inv?.factory_name ? inv.factory_name.split(' ').slice(0,2).join(' ')+'…' : 'None'}
          sub={inv?.status ? `Status: ${inv.status}` : 'No active factory'}
          color="bg-gold-500" />
      </div>

      {/* Chart + recent payments */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Area chart */}
        <div className="lg:col-span-2 card p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-display font-bold text-navy-900 text-lg">Investment Activity</h3>
            <span className="text-xs text-gray-400">Last 10 transactions</span>
          </div>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#0f2942" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#0f2942" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize:12, fill:'#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize:12, fill:'#9ca3af' }} axisLine={false} tickLine={false}
                  tickFormatter={v => `₦${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={v => [`₦${parseFloat(v).toLocaleString()}`, 'Amount']}
                  contentStyle={{ borderRadius:'12px', border:'none', boxShadow:'0 4px 20px rgba(0,0,0,.1)' }} />
                <Area type="monotone" dataKey="amount" stroke="#0f2942" strokeWidth={2.5}
                  fill="url(#grad)" dot={{ r:4, fill:'#f5c518', stroke:'#0f2942', strokeWidth:2 }} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-52 flex flex-col items-center justify-center text-gray-300">
              <TrendingUp size={40} className="mb-3 opacity-30" />
              <p className="text-sm">No investment activity yet.</p>
              <Link to="/factories" className="mt-3 text-navy-700 text-sm font-semibold hover:text-gold-500">
                Start investing →
              </Link>
            </div>
          )}
        </div>

        {/* Recent payments */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-navy-900 text-lg">Recent Payments</h3>
            <Link to="/payments" className="text-xs text-navy-700 hover:text-gold-500 font-semibold">View all</Link>
          </div>
          {(payments||[]).length === 0 ? (
            <div className="text-center py-10 text-gray-300">
              <CreditCard size={36} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm">No payments yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {(payments||[]).slice(0,5).map(p => (
                <div key={p.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                  <div className="w-9 h-9 bg-navy-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Building2 size={16} className="text-navy-700" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-navy-900 truncate">{p.factory_name || 'Factory'}</div>
                    <div className="text-xs text-gray-400">{p.payment_date || new Date(p.created_at).toLocaleDateString()}</div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="text-sm font-bold text-navy-900">{p.currency_symbol || '₦'}{parseFloat(p.amount).toLocaleString()}</div>
                    <StatusBadge status={p.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
