import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  TrendingUp, Building2, MapPin, Plus, Minus,
  CreditCard, ArrowRight, CheckCircle2, AlertCircle,
  Package, Layers, Wallet,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { useMemberInvestment, useInitiatePayment } from '../../hooks/useApi';

const fadeUp = {
  hidden:  { opacity: 0, y: 20 },
  visible: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.5 } }),
};

function StatusBadge({ status }) {
  const cfg = {
    active:   'bg-green-100 text-green-700',
    inactive: 'bg-gray-100 text-gray-500',
    paused:   'bg-yellow-100 text-yellow-700',
    closed:   'bg-red-100 text-red-600',
  };
  return (
    <span className={`inline-flex items-center text-xs font-semibold px-3 py-1 rounded-full ${cfg[status] || cfg.inactive}`}>
      {status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Inactive'}
    </span>
  );
}

function InvestmentCard({ investment }) {
  const inv = investment;
  return (
    <motion.div variants={fadeUp} initial="hidden" animate="visible"
      className="card overflow-hidden">
      {/* Factory banner */}
      <div className="h-36 bg-navy-gradient relative flex items-end p-5">
        {inv.thumbnail_url && (
          <img src={inv.thumbnail_url} alt={inv.factory_name}
            className="absolute inset-0 w-full h-full object-cover opacity-30" />
        )}
        <div className="relative z-10">
          <p className="text-gold-500 text-xs font-semibold uppercase tracking-widest mb-1">Active Investment</p>
          <h3 className="font-display font-bold text-white text-xl">
            {inv.factory_name || 'Your Factory'}
          </h3>
        </div>
      </div>

      <div className="p-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Balance',     value: `${inv.factory_currency === 'NGN' ? '₦' : inv.factory_currency}${parseFloat(inv.balance || 0).toLocaleString()}`, icon: Wallet },
            { label: 'Units Held',  value: parseFloat(inv.units || 0).toFixed(2),   icon: Layers },
            { label: 'Unit Price',  value: `${inv.factory_currency === 'NGN' ? '₦' : ''}${parseFloat(inv.unit_price || 0).toLocaleString()}`, icon: Package },
            { label: 'Status',      value: null, icon: CheckCircle2, badge: inv.status },
          ].map((item, i) => {
            const Icon = item.icon;
            return (
              <div key={i} className="bg-gray-50 rounded-xl p-4 text-center">
                <Icon size={18} className="text-navy-600 mx-auto mb-2" />
                {item.badge
                  ? <StatusBadge status={item.badge} />
                  : <div className="font-bold text-navy-900 text-lg">{item.value}</div>
                }
                <div className="text-gray-400 text-xs mt-1">{item.label}</div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-gray-500 text-sm">
          <MapPin size={14} />
          <span>{inv.country_name || '—'}</span>
          {inv.subscription && (
            <>
              <span className="text-gray-200">·</span>
              <span>Subscription: <span className="font-semibold text-navy-800 capitalize">{inv.subscription}</span></span>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function BuyMoreSlots({ investment }) {
  const [slots, setSlots]     = useState(1);
  const initPayment           = useInitiatePayment();
  const unitPrice             = parseFloat(investment?.unit_price || 5000);
  const currencySymbol        = investment?.factory_currency === 'NGN' ? '₦' : (investment?.factory_currency || '₦');
  const total                 = (slots * unitPrice).toLocaleString();

  const handleBuy = async () => {
    if (!investment?.factory_id) {
      toast.error('No active factory linked to your investment.');
      return;
    }
    const result = await initPayment.mutateAsync({
      factory_id: investment.factory_id,
      slots,
    });
    if (result?.authorization_url) {
      window.location.href = result.authorization_url;
    }
  };

  return (
    <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={1}
      className="card p-6">
      <h3 className="font-display font-bold text-navy-900 text-lg mb-5">Buy More Slots</h3>

      <div className="bg-gold-500/5 border border-gold-500/20 rounded-xl p-4 mb-5">
        <p className="text-sm text-navy-800">
          Each slot costs <strong>{currencySymbol}{unitPrice.toLocaleString()}</strong>.
          You currently hold <strong>{parseFloat(investment?.units || 0).toFixed(2)}</strong> units.
        </p>
      </div>

      {/* Slot counter */}
      <div className="flex items-center justify-between bg-gray-50 rounded-xl p-4 mb-4">
        <span className="text-sm font-medium text-navy-800">Number of Slots</span>
        <div className="flex items-center gap-4">
          <button onClick={() => setSlots(s => Math.max(1, s - 1))}
            className="w-9 h-9 bg-white rounded-lg border border-gray-200 flex items-center justify-center
              hover:border-navy-800 hover:text-navy-800 transition-colors">
            <Minus size={16} />
          </button>
          <span className="font-bold text-navy-900 text-xl w-8 text-center">{slots}</span>
          <button onClick={() => setSlots(s => Math.min(100, s + 1))}
            className="w-9 h-9 bg-white rounded-lg border border-gray-200 flex items-center justify-center
              hover:border-navy-800 hover:text-navy-800 transition-colors">
            <Plus size={16} />
          </button>
        </div>
      </div>

      {/* Quick amounts */}
      <div className="flex gap-2 mb-5">
        {[1, 5, 10, 20].map(n => (
          <button key={n} onClick={() => setSlots(n)}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors border
              ${slots === n
                ? 'bg-navy-800 text-white border-navy-800'
                : 'bg-white text-gray-600 border-gray-200 hover:border-navy-800 hover:text-navy-800'}`}>
            {n}
          </button>
        ))}
      </div>

      {/* Total */}
      <div className="flex items-center justify-between py-4 border-t border-b border-gray-100 mb-5">
        <span className="text-gray-500 font-medium">Total Amount</span>
        <span className="font-display font-bold text-navy-900 text-2xl">{currencySymbol}{total}</span>
      </div>

      <button onClick={handleBuy} disabled={initPayment.isPending}
        className="btn-primary w-full justify-center py-3.5 text-base disabled:opacity-60">
        {initPayment.isPending ? (
          <span className="flex items-center gap-2">
            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
            </svg>
            Redirecting to Paystack…
          </span>
        ) : (
          <><CreditCard size={18} /> Pay with Paystack</>
        )}
      </button>

      <p className="text-center text-xs text-gray-400 mt-3">
        Secured by Paystack · Supports NGN, GHS, KES, ZAR, EGP
      </p>
    </motion.div>
  );
}

function EmptyInvestment() {
  return (
    <div className="card p-12 text-center">
      <div className="w-20 h-20 bg-navy-50 rounded-2xl flex items-center justify-center mx-auto mb-6">
        <Building2 size={36} className="text-navy-300" />
      </div>
      <h3 className="font-display font-bold text-navy-900 text-xl mb-3">No Active Investment</h3>
      <p className="text-gray-500 max-w-md mx-auto mb-8">
        You haven't invested in a factory yet. Browse our verified projects across 54 African nations
        and purchase your first investment slots today.
      </p>
      <Link to="/factories" className="btn-primary inline-flex">
        Browse Factories <ArrowRight size={16} />
      </Link>
    </div>
  );
}

export default function MemberInvestment() {
  const { data: investments, isLoading } = useMemberInvestment();
  const inv = Array.isArray(investments) ? investments[0] : null;

  return (
    <DashboardLayout title="My Investment">
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2].map(i => <div key={i} className="h-48 bg-gray-100 rounded-2xl animate-pulse" />)}
        </div>
      ) : inv ? (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <InvestmentCard investment={inv} />

            {/* Info panel */}
            <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={2}
              className="card p-6">
              <h3 className="font-display font-bold text-navy-900 text-lg mb-4">How Returns Work</h3>
              <div className="space-y-3">
                {[
                  { pct: '90%', label: 'Goes directly to your investment balance as daily returns.' },
                  { pct: '8%',  label: 'Platform operating fee — covers verification, monitoring, and support.' },
                  { pct: '2%',  label: "Your agent's commission (if referred by an agent)." },
                ].map(item => (
                  <div key={item.pct} className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl">
                    <div className="w-12 h-8 bg-navy-800 rounded-lg flex items-center justify-center flex-shrink-0">
                      <span className="text-gold-500 font-bold text-sm">{item.pct}</span>
                    </div>
                    <p className="text-gray-600 text-sm">{item.label}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>

          <div className="space-y-6">
            <BuyMoreSlots investment={inv} />

            <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={3}
              className="bg-navy-900 rounded-2xl p-6 text-center">
              <TrendingUp size={32} className="text-gold-500 mx-auto mb-3" />
              <h4 className="font-display font-bold text-white text-lg mb-2">Pan-African Portfolio</h4>
              <p className="text-gray-400 text-sm mb-4">
                Investing across multiple factories diversifies your returns across African markets.
              </p>
              <Link to="/factories" className="btn-primary w-full justify-center text-sm">
                Browse More Factories
              </Link>
            </motion.div>
          </div>
        </div>
      ) : (
        <EmptyInvestment />
      )}
    </DashboardLayout>
  );
}
