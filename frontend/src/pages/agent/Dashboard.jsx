import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Users, Banknote, TrendingUp, Award, ArrowRight, Copy, CheckCircle2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { useAgentProfile, useAgentMembers, useAgentCommissions } from '../../hooks/useApi';
import toast from 'react-hot-toast';

const fadeUp = {
  hidden:  { opacity: 0, y: 20 },
  visible: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08 } }),
};

function StatCard({ title, value, sub, icon: Icon, color, index }) {
  return (
    <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={index}
      className="card p-6">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${color}`}>
        <Icon size={22} className="text-white" />
      </div>
      <div className="font-display text-2xl font-bold text-navy-900 mb-1">{value}</div>
      <div className="text-gray-500 text-sm font-medium">{title}</div>
      {sub && <div className="text-xs text-gray-400 mt-1">{sub}</div>}
    </motion.div>
  );
}

export default function AgentDashboard() {
  const { data: profile }     = useAgentProfile();
  const { data: members = [] } = useAgentMembers();
  const { data: commissions = [] } = useAgentCommissions();

  const totalCommission = parseFloat(profile?.commission_total || 0);
  const activeMembers   = members.filter(m => m.status === 'approved').length;

  // Commission chart — last 7 days
  const chartData = (() => {
    const map = {};
    commissions.slice(0, 14).forEach(c => {
      const d = c.ledger_date?.slice(0, 10);
      if (d) map[d] = (map[d] || 0) + parseFloat(c.amount || 0);
    });
    return Object.entries(map).sort().slice(-7).map(([date, amount]) => ({
      date: new Date(date).toLocaleDateString('en-NG', { month: 'short', day: 'numeric' }),
      amount,
    }));
  })();

  const copyReferralLink = () => {
    const link = `${window.location.origin}/register?agent=${profile?.agent_id}`;
    navigator.clipboard.writeText(link).then(() => toast.success('Referral link copied!'));
  };

  return (
    <DashboardLayout title="Agent Dashboard">
      {/* Banner */}
      <motion.div variants={fadeUp} initial="hidden" animate="visible"
        className="bg-navy-gradient rounded-2xl p-6 mb-6 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-48 h-48 bg-gold-500/10 rounded-full translate-x-1/3 -translate-y-1/3" />
        <Award size={56} className="absolute right-6 bottom-2 text-gold-500/20" />
        <div className="relative z-10">
          <p className="text-gold-500 font-semibold text-sm mb-1">
            {profile?.level ? `${profile.level.charAt(0).toUpperCase() + profile.level.slice(1)} Agent` : 'Agent Portal'}
          </p>
          <h2 className="font-display text-2xl font-bold text-white mb-2">{profile?.agency_name || 'Your Agency'}</h2>
          <p className="text-gray-300 text-sm max-w-md">
            Grow your network and earn 2% commission on every investment made by your referred members.
          </p>
        </div>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard index={0} title="Total Commission" icon={Banknote} color="bg-navy-800"
          value={`₦${totalCommission.toLocaleString('en-NG', { maximumFractionDigits: 0 })}`}
          sub="Lifetime earnings" />
        <StatCard index={1} title="Total Members" icon={Users} color="bg-earth-600"
          value={members.length} sub={`${activeMembers} active investors`} />
        <StatCard index={2} title="Commission Rate" icon={TrendingUp} color="bg-forest-600"
          value="2%" sub="Per investment slot" />
        <StatCard index={3} title="Agent Level" icon={Award} color="bg-gold-500"
          value={profile?.level ? profile.level.charAt(0).toUpperCase() + profile.level.slice(1) : 'Standard'}
          sub={`ID: ${profile?.agent_id || '—'}`} />
      </div>

      {/* Referral link */}
      <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={4}
        className="card p-5 mb-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-display font-bold text-navy-900 mb-1">Your Referral Link</h3>
            <p className="text-gray-500 text-sm">Share this link to onboard new investors under your agency.</p>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <code className="flex-1 sm:w-72 text-xs bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 truncate font-mono text-navy-700">
              {window.location.origin}/register?agent={profile?.agent_id || 'AGENTID'}
            </code>
            <button onClick={copyReferralLink}
              className="btn-primary text-sm px-4 py-2.5 whitespace-nowrap flex-shrink-0">
              <Copy size={15} /> Copy
            </button>
          </div>
        </div>
      </motion.div>

      {/* Chart + recent members */}
      <div className="grid lg:grid-cols-5 gap-6">
        {/* Commission chart */}
        <div className="lg:col-span-2 card p-6">
          <h3 className="font-display font-bold text-navy-900 text-lg mb-5">Commission (Last 7 Days)</h3>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData} barSize={28}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false}
                  tickFormatter={v => `₦${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={v => [`₦${parseFloat(v).toLocaleString()}`, 'Commission']}
                  contentStyle={{ borderRadius: '10px', border: 'none', boxShadow: '0 4px 16px rgba(0,0,0,.1)' }} />
                <Bar dataKey="amount" radius={[6,6,0,0]} fill="#f5c518" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex flex-col items-center justify-center text-gray-200">
              <Banknote size={40} className="mb-3 opacity-30" />
              <p className="text-sm text-gray-400">No commission data yet.</p>
            </div>
          )}
        </div>

        {/* Recent members */}
        <div className="lg:col-span-3 card p-6">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-display font-bold text-navy-900 text-lg">My Members</h3>
            <Link to="/agent/members"
              className="text-xs text-navy-700 hover:text-gold-500 font-semibold flex items-center gap-1">
              View all <ArrowRight size={13} />
            </Link>
          </div>
          {members.length === 0 ? (
            <div className="text-center py-12 text-gray-200">
              <Users size={40} className="mx-auto mb-3 opacity-30" />
              <p className="text-gray-400 text-sm mb-4">No members yet.</p>
              <button onClick={copyReferralLink} className="btn-primary text-sm px-5 py-2.5">
                Copy Referral Link
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {members.slice(0, 7).map((m, i) => (
                <motion.div key={m.id} variants={fadeUp} initial="hidden" animate="visible" custom={i}
                  className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                  <div className="w-9 h-9 bg-navy-100 rounded-full flex items-center justify-center text-navy-700 font-bold text-sm flex-shrink-0">
                    {m.firstname?.[0]}{m.lastname?.[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-navy-900">{m.firstname} {m.lastname}</div>
                    <div className="text-xs text-gray-400 truncate">{m.email}</div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="text-xs font-semibold text-navy-900">
                      ₦{parseFloat(m.balance || 0).toLocaleString()}
                    </div>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full
                      ${m.status === 'approved' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                      {m.status}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
