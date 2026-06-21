import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Building2, MapPin, Users, TrendingUp, CreditCard,
  ArrowLeft, Plus, Minus, Globe2, Layers,
  CheckCircle2, ArrowRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useFactory, useInitiatePayment } from '../hooks/useApi';
import { useAuthStore } from '../context/authStore';

const fadeUp = {
  hidden:  { opacity: 0, y: 20 },
  visible: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.1, duration: 0.5 } }),
};

export default function FactoryDetailPage() {
  const { id }       = useParams();
  const navigate     = useNavigate();
  const { user }     = useAuthStore();
  const [slots, setSlots] = useState(1);

  const { data: factory, isLoading } = useFactory(id);
  const initPayment = useInitiatePayment();

  const handleInvest = async () => {
    if (!user) { navigate('/login'); return; }
    if (user.role !== 'member') { toast.error('Only investor accounts can purchase slots.'); return; }
    const result = await initPayment.mutateAsync({ factory_id: parseInt(id), slots });
    if (result?.authorization_url) window.location.href = result.authorization_url;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-6xl mx-auto px-4 py-12">
          <div className="h-72 bg-gray-200 rounded-2xl animate-pulse mb-6" />
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 h-80 bg-gray-200 rounded-2xl animate-pulse" />
            <div className="h-80 bg-gray-200 rounded-2xl animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!factory) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Building2 size={52} className="mx-auto mb-4 text-gray-200" />
          <h2 className="font-display text-xl font-bold text-navy-900 mb-3">Factory Not Found</h2>
          <Link to="/factories" className="btn-primary">← Back to Factories</Link>
        </div>
      </div>
    );
  }

  const funded      = parseFloat(factory.funded_pct) || 0;
  const unitPrice   = parseFloat(factory.unit_price || 0);
  const totalAmount = (slots * unitPrice).toLocaleString();
  const currSym     = factory.currency_symbol || '₦';

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Topbar */}
      <div className="bg-navy-900 px-4 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gold-500 rounded-lg flex items-center justify-center font-display font-black text-navy-900 text-sm">A</div>
            <span className="font-display font-bold text-white">AIRSP Partners</span>
          </Link>
          {user && (
            <Link to={user.role === 'member' ? '/dashboard' : '/admin/dashboard'}
              className="text-gray-300 text-sm hover:text-gold-500 transition-colors">
              Dashboard
            </Link>
          )}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <Link to="/factories"
          className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-navy-800 transition-colors mb-6">
          <ArrowLeft size={15} /> Back to Factories
        </Link>

        {/* Hero */}
        <div className="h-64 bg-navy-gradient rounded-2xl mb-6 relative overflow-hidden">
          {factory.thumbnail_url && (
            <img src={factory.thumbnail_url} alt={factory.factory_name}
              className="absolute inset-0 w-full h-full object-cover opacity-40" />
          )}
          <div className="absolute inset-0 flex flex-col justify-end p-8">
            <div className="flex flex-wrap items-center gap-3 mb-3">
              {factory.sector_name && (
                <span className="bg-white/10 text-white text-xs font-semibold px-3 py-1 rounded-full border border-white/20">
                  {factory.sector_name}
                </span>
              )}
              <span className="bg-forest-600 text-white text-xs font-semibold px-3 py-1 rounded-full">
                {factory.status?.toUpperCase()}
              </span>
              {factory.featured && (
                <span className="bg-gold-500 text-navy-900 text-xs font-semibold px-3 py-1 rounded-full">
                  FEATURED
                </span>
              )}
            </div>
            <h1 className="font-display text-3xl lg:text-4xl font-bold text-white mb-2">
              {factory.factory_name}
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-gray-300 text-sm">
              <span className="flex items-center gap-1.5"><MapPin size={14} />{factory.country_name}</span>
              {factory.lga_name && <span>{factory.lga_name}</span>}
              <span className="flex items-center gap-1.5"><Users size={14} />{factory.investor_count || 0} investors</span>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left — details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Progress card */}
            <motion.div variants={fadeUp} initial="hidden" animate="visible" className="card p-6">
              <div className="grid grid-cols-3 gap-4 mb-6 text-center">
                {[
                  { label: 'Goal',           value: `${currSym}${parseFloat(factory.investment_goal||0).toLocaleString()}` },
                  { label: 'Raised',         value: `${currSym}${parseFloat(factory.investment_amount||0).toLocaleString()}` },
                  { label: 'Available Slots',value: factory.available_slots ?? '—' },
                ].map(item => (
                  <div key={item.label} className="bg-gray-50 rounded-xl p-4">
                    <div className="font-display font-bold text-navy-900 text-xl">{item.value}</div>
                    <div className="text-gray-400 text-xs mt-1">{item.label}</div>
                  </div>
                ))}
              </div>
              <div className="mb-2 flex justify-between text-sm">
                <span className="text-gray-500">Funding Progress</span>
                <span className="font-bold text-navy-900">{funded}%</span>
              </div>
              <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(funded,100)}%` }}
                  transition={{ duration: 1.2, ease: 'easeOut' }}
                  className="h-full bg-gradient-to-r from-gold-500 to-earth-600 rounded-full" />
              </div>
            </motion.div>

            {/* Description */}
            {factory.description && (
              <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={1}
                className="card p-6">
                <h3 className="font-display font-bold text-navy-900 text-lg mb-3">About This Factory</h3>
                <p className="text-gray-600 leading-relaxed">{factory.description}</p>
              </motion.div>
            )}

            {/* Factory details */}
            <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={2}
              className="card p-6">
              <h3 className="font-display font-bold text-navy-900 text-lg mb-4">Factory Details</h3>
              <div className="grid sm:grid-cols-2 gap-3">
                {[
                  { label: 'Country',        value: factory.country_name },
                  { label: 'State / Region', value: factory.state_name   || '—' },
                  { label: 'LGA',            value: factory.lga_name     || '—' },
                  { label: 'Sector',         value: factory.sector_name  || '—' },
                  { label: 'Industry',       value: factory.industry_name || '—' },
                  { label: 'Factory Size',   value: factory.factory_size ? factory.factory_size.charAt(0).toUpperCase() + factory.factory_size.slice(1) : '—' },
                  { label: 'Currency',       value: factory.currency || 'NGN' },
                  { label: 'Total Slots',    value: (factory.total_slots || 0).toLocaleString() },
                ].map(item => (
                  <div key={item.label} className="flex justify-between items-center py-2.5 border-b border-gray-50 last:border-0">
                    <span className="text-gray-500 text-sm">{item.label}</span>
                    <span className="font-semibold text-navy-900 text-sm">{item.value || '—'}</span>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Why invest */}
            <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={3}
              className="bg-navy-900 rounded-2xl p-6">
              <h3 className="font-display font-bold text-white text-lg mb-4">Why Invest in This Factory?</h3>
              <div className="space-y-3">
                {[
                  'Verified and registered industrial operation with documented production history.',
                  'Factory located in a high-growth industrial corridor with strong supply chain access.',
                  'Payouts backed by real factory revenue — transparent return tracking.',
                  'Multi-currency support — invest in your local African currency.',
                ].map((point, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <CheckCircle2 size={16} className="text-gold-500 flex-shrink-0 mt-0.5" />
                    <p className="text-gray-300 text-sm">{point}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>

          {/* Right — investment widget */}
          <div className="space-y-4">
            <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={1}
              className="card p-6 sticky top-6">
              <h3 className="font-display font-bold text-navy-900 text-lg mb-5">Invest Now</h3>

              <div className="bg-gold-500/5 border border-gold-500/20 rounded-xl p-4 mb-5">
                <div className="text-center">
                  <div className="text-xs text-gray-500 mb-1">Unit Price</div>
                  <div className="font-display text-3xl font-bold text-navy-900">
                    {currSym}{unitPrice.toLocaleString()}
                  </div>
                  <div className="text-xs text-gray-400 mt-1">per investment slot</div>
                </div>
              </div>

              {/* Slot selector */}
              <div className="flex items-center justify-between bg-gray-50 rounded-xl p-4 mb-4">
                <span className="text-sm font-medium text-navy-800">Slots</span>
                <div className="flex items-center gap-4">
                  <button onClick={() => setSlots(s => Math.max(1, s-1))}
                    className="w-9 h-9 bg-white rounded-lg border border-gray-200 flex items-center justify-center hover:border-navy-800 transition-colors">
                    <Minus size={16} />
                  </button>
                  <span className="font-bold text-navy-900 text-xl w-8 text-center">{slots}</span>
                  <button onClick={() => setSlots(s => Math.min(factory.available_slots || 100, s+1))}
                    className="w-9 h-9 bg-white rounded-lg border border-gray-200 flex items-center justify-center hover:border-navy-800 transition-colors">
                    <Plus size={16} />
                  </button>
                </div>
              </div>

              <div className="flex gap-2 mb-5">
                {[1,5,10,25].map(n => (
                  <button key={n} onClick={() => setSlots(Math.min(n, factory.available_slots || n))}
                    className={`flex-1 py-2 rounded-lg text-sm font-semibold border transition-colors
                      ${slots === n ? 'bg-navy-800 text-white border-navy-800' : 'bg-white text-gray-600 border-gray-200 hover:border-navy-800 hover:text-navy-800'}`}>
                    {n}
                  </button>
                ))}
              </div>

              <div className="flex justify-between items-center py-4 border-t border-b border-gray-100 mb-5">
                <span className="text-gray-500 font-medium">Total</span>
                <span className="font-display font-bold text-navy-900 text-2xl">{currSym}{totalAmount}</span>
              </div>

              {user?.role === 'member' ? (
                <button onClick={handleInvest} disabled={initPayment.isPending || factory.status !== 'active' || factory.available_slots < 1}
                  className="btn-primary w-full justify-center py-3.5 text-base disabled:opacity-60">
                  {initPayment.isPending ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                      </svg>
                      Redirecting…
                    </span>
                  ) : factory.available_slots < 1 ? 'Fully Subscribed' : (
                    <><CreditCard size={18}/> Pay with Paystack</>
                  )}
                </button>
              ) : (
                <Link to={`/register?redirect=/factories/${id}`}
                  className="btn-primary w-full justify-center py-3.5 text-base">
                  {user ? 'Investor Account Required' : <>Create Account to Invest <ArrowRight size={16}/></>}
                </Link>
              )}

              <p className="text-center text-xs text-gray-400 mt-3">
                Secured by Paystack · Multi-currency
              </p>
            </motion.div>

            {/* Pan-African note */}
            <div className="card p-5 text-center">
              <Globe2 size={28} className="text-navy-700 mx-auto mb-3" />
              <p className="text-xs text-gray-500 leading-relaxed">
                This factory accepts investment from all 54 African nations with automatic local currency support.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
