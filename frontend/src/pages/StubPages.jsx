// Stub pages — fully functional shells to fill in per feature sprint

import React from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { Link } from 'react-router-dom';
import { Building2, TrendingUp, CreditCard, User, Users, Banknote, Award } from 'lucide-react';

function ComingSoon({ title, icon: Icon, desc }) {
  return (
    <DashboardLayout title={title}>
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="w-20 h-20 bg-navy-50 rounded-2xl flex items-center justify-center mb-6">
          <Icon size={36} className="text-navy-700" />
        </div>
        <h2 className="font-display text-2xl font-bold text-navy-900 mb-3">{title}</h2>
        <p className="text-gray-500 max-w-sm mb-8">{desc || 'This section is being built. Check back shortly.'}</p>
        <Link to="/" className="btn-primary">Back to Dashboard</Link>
      </div>
    </DashboardLayout>
  );
}

// ── Member pages ──────────────────────────────────────────────────
export function MemberInvestment() {
  return <ComingSoon title="My Investment" icon={TrendingUp}
    desc="View your active factory investment, unit slots, balance, and daily returns — all in one place." />;
}
export function MemberPayments() {
  return <ComingSoon title="Payment History" icon={CreditCard}
    desc="Full transaction log of all your Paystack payments with status, reference, and download options." />;
}
export function MemberProfile() {
  return <ComingSoon title="My Profile" icon={User}
    desc="Update your personal information, NIN, next-of-kin, notification preferences, and MFA settings." />;
}

// ── Agent pages ───────────────────────────────────────────────────
export function AgentDashboard() {
  return <ComingSoon title="Agent Dashboard" icon={Award}
    desc="Your agency overview — member count, total commissions, referral activity, and performance stats." />;
}
export function AgentMembers() {
  return <ComingSoon title="My Members" icon={Users}
    desc="Full list of investors you have onboarded, with their investment status and activity history." />;
}
export function AgentCommissions() {
  return <ComingSoon title="Commission Ledger" icon={Banknote}
    desc="Track your 2% commission earnings per factory per day, with detailed breakdown and payout history." />;
}

// ── Admin pages ───────────────────────────────────────────────────
export function AdminFactories() {
  return <ComingSoon title="Factory Management" icon={Building2}
    desc="Create, edit, activate, and manage all investment factories across Africa. Set slots, pricing, and status." />;
}
export function AdminMembers() {
  return <ComingSoon title="Member Management" icon={Users}
    desc="View, search, approve, suspend, or ban investor accounts. See investment summaries per member." />;
}
export function AdminAgents() {
  return <ComingSoon title="Agent Management" icon={Award}
    desc="Manage agent accounts, view their commission totals, member counts, and referral network." />;
}

// ── Public factory detail ─────────────────────────────────────────
export function FactoryDetailPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <Building2 size={48} className="mx-auto mb-4 text-navy-200" />
        <h2 className="font-display text-2xl font-bold text-navy-900 mb-3">Factory Detail</h2>
        <p className="text-gray-500 mb-6">Full detail view with investment widget coming shortly.</p>
        <Link to="/factories" className="btn-secondary">← Back to Factories</Link>
      </div>
    </div>
  );
}

export default ComingSoon;
