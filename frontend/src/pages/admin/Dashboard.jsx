import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Users, Building2, TrendingUp, Banknote, ArrowRight, Globe2, CheckCircle2, Clock } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { useAdminOverview, useAdminMembers, useAdminAgents } from '../../hooks/useApi';

const fadeUp = {
  hidden:  { opacity:0, y:20 },
  visible: (i=0) => ({ opacity:1, y:0, transition:{ delay:i*0.08 } }),
};

function StatCard({ title, value, sub, icon:Icon, color, to, index }) {
  const inner = (
    <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={index}
      className={`card p-6 ${to ? 'hover:shadow-md cursor-pointer' : ''}`}>
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${color}`}>
        <Icon size={22} className="text-white" />
      </div>
      <div className="font-display text-3xl font-bold text-navy-900 mb-1">{value ?? '—'}</div>
      <div className="text-gray-500 text-sm font-medium">{title}</div>
      {sub && <div className="text-xs text-gray-400 mt-1">{sub}</div>}
    </motion.div>
  );
  return to ? <Link to={to}>{inner}</Link> : inner;
}

export default function AdminDashboard() {
  const { data: overview } = useAdminOverview();
  const { data: members  } = useAdminMembers({ limit:5 });
  const { data: agents   } = useAdminAgents();

  const m  = overview?.members   || {};
  const ag = overview?.agents    || {};
  const f  = overview?.factories || {};
  const r  = overview?.revenue_30d || {};

  // Bar chart data — members by status
  const memberChart = [
    { name:'Approved', count: parseInt(m.approved)||0,  fill:'#16a34a' },
    { name:'Pending',  count: parseInt(m.pending)||0,   fill:'#f5c518' },
    { name:'Total',    count: parseInt(m.total)||0,     fill:'#0f2942' },
  ];

  return (
    <DashboardLayout title="Admin Overview">
      {/* Banner */}
      <motion.div variants={fadeUp} initial="hidden" animate="visible"
        className="bg-navy-gradient rounded-2xl p-6 mb-6 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-40 h-40 bg-gold-500/10 rounded-full translate-x-1/3 -translate-y-1/3" />
        <Globe2 size={48} className="text-gold-500/30 absolute right-8 bottom-4" />
        <div className="relative z-10">
          <p className="text-gold-500 font-semibold text-sm mb-1">AIRSP Partners — Management Console</p>
          <h2 className="font-display text-2xl font-bold text-white mb-2">Platform Overview</h2>
          <p className="text-gray-300 text-sm">Real-time snapshot of all platform activity across Africa.</p>
        </div>
      </motion.div>

      {/* Stat grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard index={0} title="Total Members"  icon={Users}      color="bg-navy-800"
          value={m.total}   sub={`${m.approved || 0} approved`}   to="/admin/members" />
        <StatCard index={1} title="Active Factories" icon={Building2} color="bg-earth-600"
          value={f.active}  sub={`${f.total || 0} total`}          to="/admin/factories" />
        <StatCard index={2} title="Total Invested"  icon={TrendingUp} color="bg-forest-600"
          value={`₦${parseFloat(f.total_invested||0).toLocaleString('en-NG',{maximumFractionDigits:0})}`}
          sub={`${f.overall_funded_pct || 0}% of goal`} />
        <StatCard index={3} title="Revenue (30d)"  icon={Banknote}   color="bg-gold-500"
          value={`₦${parseFloat(r.total||0).toLocaleString('en-NG',{maximumFractionDigits:0})}`}
          sub="Platform 8% cut" />
      </div>

      {/* Charts + tables row */}
      <div className="grid lg:grid-cols-5 gap-6">
        {/* Bar chart */}
        <div className="lg:col-span-2 card p-6">
          <h3 className="font-display font-bold text-navy-900 text-lg mb-6">Member Breakdown</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={memberChart} barSize={32}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize:12, fill:'#9ca3af' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize:12, fill:'#9ca3af' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius:'12px', border:'none', boxShadow:'0 4px 20px rgba(0,0,0,.1)' }} />
              <Bar dataKey="count" radius={[6,6,0,0]}>
                {memberChart.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Recent members */}
        <div className="lg:col-span-3 card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-navy-900 text-lg">Recent Members</h3>
            <Link to="/admin/members" className="text-xs text-navy-700 hover:text-gold-500 font-semibold flex items-center gap-1">
              View all <ArrowRight size={13} />
            </Link>
          </div>
          <div className="space-y-2">
            {(members||[]).slice(0,6).map((mb, i) => (
              <motion.div key={mb.id} variants={fadeUp} initial="hidden" animate="visible" custom={i}
                className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                <div className="w-9 h-9 bg-navy-100 rounded-full flex items-center justify-center text-navy-700 font-bold text-sm flex-shrink-0">
                  {mb.firstname?.[0]}{mb.lastname?.[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-navy-900">{mb.firstname} {mb.lastname}</div>
                  <div className="text-xs text-gray-400 truncate">{mb.email}</div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-xs text-gray-400">{mb.country_name}</span>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                    mb.status === 'approved' ? 'bg-green-100 text-green-700' :
                    mb.status === 'pending'  ? 'bg-yellow-100 text-yellow-700' :
                    'bg-red-100 text-red-600'}`}>
                    {mb.status}
                  </span>
                </div>
              </motion.div>
            ))}
            {(!members || members.length === 0) && (
              <div className="text-center py-10 text-gray-300">
                <Users size={36} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm">No members yet.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Agents summary */}
      <div className="mt-6 card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-bold text-navy-900 text-lg">Agent Network</h3>
          <Link to="/admin/agents" className="text-xs text-navy-700 hover:text-gold-500 font-semibold flex items-center gap-1">
            View all <ArrowRight size={13} />
          </Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {(agents||[]).slice(0,6).map((a, i) => (
            <motion.div key={a.id} variants={fadeUp} initial="hidden" animate="visible" custom={i}
              className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl">
              <div className="w-10 h-10 bg-navy-800 rounded-lg flex items-center justify-center text-gold-500 font-bold text-sm flex-shrink-0">
                {a.agency_name?.[0]}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-navy-900 truncate">{a.agency_name}</div>
                <div className="text-xs text-gray-400">{a.member_count || 0} members · ₦{parseFloat(a.commission_total||0).toLocaleString()}</div>
              </div>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full flex-shrink-0 ${
                a.status === 'approved' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                {a.status}
              </span>
            </motion.div>
          ))}
          {(!agents || agents.length === 0) && (
            <div className="col-span-3 text-center py-8 text-gray-300">
              <p className="text-sm">No agents registered yet.</p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
