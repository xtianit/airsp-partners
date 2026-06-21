import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import {
  Building2, Plus, Search, Edit2, ToggleLeft,
  ToggleRight, MapPin, X, Save, Globe2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { useFactories, useCreateFactory, useSectors, useCountries } from '../../hooks/useApi';
import api from '../../lib/api';

const fadeUp = {
  hidden:  { opacity: 0, y: 16 },
  visible: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.05 } }),
};

function StatusBadge({ status }) {
  const map = {
    active:  'bg-green-100 text-green-700',
    draft:   'bg-gray-100 text-gray-500',
    paused:  'bg-yellow-100 text-yellow-700',
    closed:  'bg-red-100 text-red-600',
  };
  return (
    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${map[status] || map.draft}`}>
      {status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Draft'}
    </span>
  );
}

function CreateFactoryModal({ onClose, onSuccess }) {
  const { data: sectors   = [] } = useSectors();
  const { data: countries = [] } = useCountries();
  const createFactory = useCreateFactory();
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: { unit_price: 5000, total_slots: 100, currency: 'NGN' }
  });

  const onSubmit = async (values) => {
    values.investment_goal = parseFloat(values.unit_price) * parseInt(values.total_slots);
    const result = await createFactory.mutateAsync(values);
    if (result?.status === 'success') { onSuccess(); onClose(); }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <motion.div initial={{ opacity:0, scale:0.95 }} animate={{ opacity:1, scale:1 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
          <h2 className="font-display font-bold text-navy-900 text-xl">New Factory</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X size={20} className="text-gray-500" />
          </button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-navy-800 mb-1.5">Factory Name *</label>
              <input {...register('factory_name', { required: 'Required' })}
                placeholder="e.g. Lagos Steel Manufacturing Ltd"
                className={`input-field ${errors.factory_name ? 'border-red-400' : ''}`} />
              {errors.factory_name && <p className="text-red-500 text-xs mt-1">{errors.factory_name.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-navy-800 mb-1.5">Country *</label>
              <select {...register('country_code', { required: 'Required' })} className="input-field">
                <option value="">Select country</option>
                {countries.map(c => <option key={c.code} value={c.code}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-navy-800 mb-1.5">Sector</label>
              <select {...register('sector_id')} className="input-field">
                <option value="">Select sector</option>
                {sectors.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-navy-800 mb-1.5">Unit Price (₦) *</label>
              <input {...register('unit_price', { required: true, min: 1 })}
                type="number" className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-navy-800 mb-1.5">Total Slots *</label>
              <input {...register('total_slots', { required: true, min: 1 })}
                type="number" className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-navy-800 mb-1.5">Currency</label>
              <select {...register('currency')} className="input-field">
                {['NGN','GHS','KES','ZAR','EGP'].map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-navy-800 mb-1.5">Factory Size</label>
              <select {...register('factory_size')} className="input-field">
                <option value="">Select size</option>
                {['small','medium','large','mega'].map(s => (
                  <option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-navy-800 mb-1.5">Address</label>
              <input {...register('address')} placeholder="Street address, city, state"
                className="input-field" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-navy-800 mb-1.5">Description</label>
              <textarea {...register('description')} rows={3}
                placeholder="Describe the factory, its operations, and investment opportunity…"
                className="input-field resize-none" />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-outline flex-1 justify-center py-3">Cancel</button>
            <button type="submit" disabled={createFactory.isPending}
              className="btn-primary flex-1 justify-center py-3 disabled:opacity-60">
              {createFactory.isPending ? 'Creating…' : <><Save size={16}/> Create Factory</>}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

export default function AdminFactories() {
  const [search,     setSearch]     = useState('');
  const [statusFil,  setStatusFil]  = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const { data, isLoading, refetch } = useFactories({ search, status: statusFil || 'all', limit: 50 });
  const factories = data?.factories || [];

  // const toggleStatus = async (factory) => {
  //   setTogglingId(factory.id);
  //   const newStatus = factory.status === 'active' ? 'paused' : 'active';
  //   try {
  //     await api.patch(`/factories/${factory.id}`, { status: newStatus });
  //     toast.success(`Factory ${newStatus === 'active' ? 'activated' : 'paused'}.`);
  //     refetch();
  //   } catch {
  //     toast.error('Failed to update status.');
  //   } finally {
  //     setTogglingId(null);
  //   }
  // };

  // const toggleStatus = async (factory) => {
  //   setTogglingId(factory.id);
    
  //   // Match your specific backend transition definitions ('active' vs 'locked')
  //   const newStatus = factory.status === 'active' ? 'locked' : 'active';
    
  //   try {
  //     // 🟢 FIX 1: Explicitly target /api base prefix matching your router maps
  //     await api.patch(`/api/factories/${factory.id}`, { 
  //       status: newStatus 
  //     });
      
  //     toast.success(`Factory ${newStatus === 'active' ? 'activated' : 'locked'}.`);
      
  //     // 🟢 FIX 2: Delay the grid refresh by 100ms to let the browser resolve 
  //     // the network animation loop cleanly before redrawing the DOM
  //     setTimeout(() => {
  //       refetch();
  //     }, 100);

  //   } catch (err) {
  //     console.error("Frontend status patch failed:", err);
  //     toast.error('Failed to update status.');
  //   } finally {
  //     setTogglingId(null);
  //   }
  // };
  // const toggleStatus = async (factory) => {
  //   setTogglingId(factory.id);
    
  //   // Change this to match your exact backend database status column options
  //   // If your backend looks for 'active' or 'locked', make sure 'paused' isn't conflicting
  //   const newStatus = factory.status === 'active' ? 'locked' : 'active';
    
  //   try {
  //     // 🟢 FIX: Revert to the clean relative path. 
  //     // Your custom 'api' client wrapper handles the '/api' prefix automatically!
  //     await api.patch(`/factories/${factory.id}`, { 
  //       status: newStatus 
  //     });
      
  //     toast.success(`Factory status updated to ${newStatus}.`);
      
  //     setTimeout(() => {
  //       refetch();
  //     }, 100);

  //   } catch (err) {
  //     console.error("Frontend status patch failed:", err);
  //     toast.error('Failed to update status.');
  //   } finally {
  //     setTogglingId(null);
  //   }
  // };
  const toggleStatus = async (factory) => {
    setTogglingId(factory.id);
    
    // 🟢 Match your database states exactly: 'active' <-> 'locked'
    const newStatus = factory.status === 'active' ? 'locked' : 'active';
    
    try {
      // Keep it relative—your api instance handles the baseURL prefix!
      await api.patch(`/factories/${factory.id}`, { 
        status: newStatus 
      });
      
      toast.success(`Factory status updated to ${newStatus}.`);
      
      setTimeout(() => {
        refetch();
      }, 100);

    } catch (err) {
      console.error("Frontend status patch failed:", err);
      toast.error('Failed to update status. Check authentication privileges.');
    } finally {
      setTogglingId(null);
    }
  };
  return (
    <DashboardLayout title="Factory Management">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="flex-1 relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search factories…" className="input-field pl-9 text-sm py-2.5" />
        </div>
        <select value={statusFil} onChange={e => setStatusFil(e.target.value)}
          className="input-field text-sm py-2.5 w-full sm:w-40">
          <option value="">All Statuses</option>
          {['active','draft','paused','closed'].map(s => (
            <option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>
          ))}
        </select>
        <button onClick={() => setShowCreate(true)} className="btn-primary whitespace-nowrap">
          <Plus size={18} /> New Factory
        </button>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3,4,5,6].map(i => <div key={i} className="h-56 bg-gray-100 rounded-2xl animate-pulse" />)}
        </div>
      ) : factories.length === 0 ? (
        <div className="text-center py-20">
          <Building2 size={52} className="mx-auto mb-4 text-gray-200" />
          <p className="text-gray-400 mb-6">No factories found.</p>
          <button onClick={() => setShowCreate(true)} className="btn-primary">
            <Plus size={16} /> Create First Factory
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {factories.map((f, i) => {
            const funded = parseFloat(f.funded_pct) || 0;
            return (
              <motion.div key={f.id} variants={fadeUp} initial="hidden" animate="visible" custom={i}
                className="card overflow-hidden">
                <div className="h-32 bg-navy-gradient relative">
                  {f.thumbnail_url && (
                    <img src={f.thumbnail_url} alt={f.factory_name}
                      className="absolute inset-0 w-full h-full object-cover opacity-40" />
                  )}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Building2 size={40} className="text-white/20" />
                  </div>
                  <div className="absolute top-3 right-3"><StatusBadge status={f.status} /></div>
                </div>
                <div className="p-5">
                  <h3 className="font-display font-bold text-navy-900 text-base leading-tight mb-2 line-clamp-2">
                    {f.factory_name}
                  </h3>
                  <div className="flex items-center gap-1 text-gray-400 text-xs mb-3">
                    <MapPin size={12} />
                    <span>{f.country_name}</span>
                    {f.sector_name && <><span>·</span><span>{f.sector_name}</span></>}
                  </div>
                  {/* Progress */}
                  <div className="mb-4">
                    <div className="flex justify-between text-xs text-gray-400 mb-1">
                      <span>{f.available_slots ?? '—'} slots left</span>
                      <span className="font-semibold text-navy-800">{funded}% funded</span>
                    </div>
                    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-gold-500 to-earth-600 rounded-full"
                        style={{ width: `${Math.min(funded,100)}%` }} />
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <div>
                      <span className="font-bold text-navy-900">
                        {f.currency_symbol || '₦'}{parseFloat(f.unit_price||0).toLocaleString()}
                      </span>
                      <span className="text-gray-400 text-xs ml-1">/ slot</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => toast('Edit factory form coming soon.', { icon: '✏️' })}
                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-400 hover:text-navy-700">
                        <Edit2 size={15} />
                      </button>
                      <button onClick={() => toggleStatus(f)} disabled={togglingId === f.id}
                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50">
                        {f.status === 'active'
                          ? <ToggleRight size={20} className="text-green-600" />
                          : <ToggleLeft  size={20} className="text-gray-400" />}
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {showCreate && (
          <CreateFactoryModal onClose={() => setShowCreate(false)} onSuccess={refetch} />
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
}