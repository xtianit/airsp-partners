import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, Filter, Building2, MapPin, ArrowRight, ChevronDown, X } from 'lucide-react';
import { useFactories, useCountries, useSectors } from '../hooks/useApi';

function FactoryCard({ f, i }) {
  const funded = parseFloat(f.funded_pct) || 0;
  return (
    <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:i*0.06 }}
      className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow group">
      <div className="h-44 bg-gradient-to-br from-navy-800 to-navy-900 relative overflow-hidden">
        {f.thumbnail_url
          ? <img src={f.thumbnail_url} alt={f.factory_name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
          : <div className="w-full h-full flex items-center justify-center"><Building2 size={56} className="text-white/15" /></div>
        }
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
        <div className="absolute top-3 left-3">
          <span className="bg-white/15 backdrop-blur-sm text-white text-xs font-semibold px-3 py-1 rounded-full border border-white/20">
            {f.sector_name || 'Investment'}
          </span>
        </div>
        <div className="absolute top-3 right-3">
          <span className="bg-forest-600 text-white text-xs font-semibold px-3 py-1 rounded-full">ACTIVE</span>
        </div>
        <div className="absolute bottom-3 left-3 right-3">
          <div className="h-1.5 bg-white/20 rounded-full overflow-hidden">
            <div className="h-full bg-gold-500 rounded-full" style={{ width:`${Math.min(funded,100)}%` }} />
          </div>
          <div className="flex justify-between text-white text-xs mt-1">
            <span>Funded</span>
            <span className="font-semibold">{funded}%</span>
          </div>
        </div>
      </div>
      <div className="p-5">
        <h3 className="font-display font-bold text-navy-900 text-lg leading-tight mb-2">{f.factory_name}</h3>
        <div className="flex items-center gap-1.5 text-gray-500 text-sm mb-4">
          <MapPin size={13} /><span>{f.country_name}</span>
          {f.industry_name && <><span className="text-gray-200">·</span><span className="truncate">{f.industry_name}</span></>}
        </div>
        <div className="grid grid-cols-3 gap-2 mb-4 text-center">
          <div className="bg-gray-50 rounded-lg p-2">
            <div className="font-bold text-navy-900 text-sm">{f.currency_symbol || '₦'}{(parseFloat(f.unit_price)||0).toLocaleString()}</div>
            <div className="text-gray-400 text-xs">Per Slot</div>
          </div>
          <div className="bg-gray-50 rounded-lg p-2">
            <div className="font-bold text-navy-900 text-sm">{f.available_slots ?? '—'}</div>
            <div className="text-gray-400 text-xs">Available</div>
          </div>
          <div className="bg-gray-50 rounded-lg p-2">
            <div className="font-bold text-navy-900 text-sm">{f.investor_count || 0}</div>
            <div className="text-gray-400 text-xs">Investors</div>
          </div>
        </div>
        <Link to={`/factories/${f.id}`} className="btn-primary w-full justify-center text-sm py-2.5">
          View & Invest <ArrowRight size={15} />
        </Link>
      </div>
    </motion.div>
  );
}

export default function FactoriesPage() {
  const [search,  setSearch]  = useState('');
  const [country, setCountry] = useState('');
  const [sector,  setSector]  = useState('');
  const [page,    setPage]    = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  const { data, isLoading } = useFactories({ search, country, sector, page, limit:12 });
  const { data: countries = [] } = useCountries();
  const { data: sectors   = [] } = useSectors();

  const factories  = data?.factories  || [];
  const pagination = data?.pagination || {};

  const clearFilters = () => { setSearch(''); setCountry(''); setSector(''); setPage(1); };
  const hasFilters   = search || country || sector;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-navy-gradient">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <Link to="/" className="flex items-center gap-2 mb-8 w-fit">
            <div className="w-8 h-8 bg-gold-500 rounded-lg flex items-center justify-center font-display font-black text-navy-900 text-sm">A</div>
            <span className="font-display font-bold text-white text-sm">AIRSP Partners</span>
          </Link>
          <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }}>
            <span className="section-tag mb-4">Investment Opportunities</span>
            <h1 className="font-display text-4xl lg:text-5xl font-bold text-white mt-4 mb-4">
              Browse African Factories
            </h1>
            <p className="text-gray-300 text-lg max-w-xl">
              Discover verified industrial projects across all 54 African nations. Filter by country, sector, or search by name.
            </p>
          </motion.div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Search + filters bar */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-8">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search factories by name…"
                className="input-field pl-10" />
            </div>
            <button onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-4 py-3 rounded-lg border transition-colors text-sm font-medium
                ${showFilters || hasFilters ? 'bg-navy-800 text-white border-navy-800' : 'border-gray-200 text-gray-600 hover:border-navy-800 hover:text-navy-800'}`}>
              <Filter size={16} />
              Filters {hasFilters && <span className="bg-gold-500 text-navy-900 text-xs px-1.5 py-0.5 rounded-full font-bold">!</span>}
              <ChevronDown size={14} className={`transition-transform ${showFilters?'rotate-180':''}`} />
            </button>
            {hasFilters && (
              <button onClick={clearFilters}
                className="flex items-center gap-2 px-4 py-3 rounded-lg border border-red-200 text-red-500 hover:bg-red-50 text-sm font-medium">
                <X size={15} /> Clear
              </button>
            )}
          </div>

          {showFilters && (
            <motion.div initial={{ opacity:0, height:0 }} animate={{ opacity:1, height:'auto' }}
              className="grid sm:grid-cols-2 gap-3 mt-4 pt-4 border-t border-gray-100">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Country</label>
                <select value={country} onChange={e => { setCountry(e.target.value); setPage(1); }} className="input-field text-sm">
                  <option value="">All 54 Countries</option>
                  {/* 🔽 FIXED: Read database primary row keys (.id) instead of text codes (.code) */}
                  {countries.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Sector</label>
                <select value={sector} onChange={e => { setSector(e.target.value); setPage(1); }} className="input-field text-sm">
                  <option value="">All Sectors</option>
                  {sectors.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
            </motion.div>
          )}
        </div>

        {/* Results */}
        {isLoading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1,2,3,4,5,6].map(i => <div key={i} className="h-96 bg-gray-200 rounded-2xl animate-pulse" />)}
          </div>
        ) : factories.length > 0 ? (
          <>
            <p className="text-gray-500 text-sm mb-4">{pagination.total || factories.length} result{factories.length !== 1 ? 's' : ''} found</p>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {factories.map((f, i) => <FactoryCard key={f.id} f={f} i={i} />)}
            </div>
            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="flex justify-center gap-3 mt-10">
                <button disabled={page <= 1} onClick={() => setPage(p => p-1)}
                  className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium disabled:opacity-40 hover:border-navy-800 hover:text-navy-800">
                  Previous
                </button>
                <span className="px-4 py-2 text-sm text-gray-500">Page {page} of {pagination.totalPages}</span>
                {/* 🔽 FIXED: Added safety ceiling ceiling metric to prevent out-of-bounds queries */}
                <button disabled={page >= pagination.totalPages} onClick={() => setPage(p => p+1)}
                  className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium disabled:opacity-40 hover:border-navy-800 hover:text-navy-800">
                  Next
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-24">
            <Building2 size={56} className="mx-auto mb-4 text-gray-200" />
            <h3 className="font-display font-bold text-navy-900 text-xl mb-2">No factories found</h3>
            <p className="text-gray-400 mb-6">Try adjusting your filters or search term.</p>
            <button onClick={clearFilters} className="btn-secondary">Clear Filters</button>
          </div>
        )}
      </div>

      {/* Bottom CTA */}
      <div className="bg-navy-900 mt-20 py-16">
        <div className="max-w-xl mx-auto text-center px-4">
          <h2 className="font-display text-3xl font-bold text-white mb-4">Ready to Invest?</h2>
          <p className="text-gray-400 mb-8">Create your free account and start earning from Africa's industrial growth.</p>
          <Link to="/register" className="btn-primary text-base px-8 py-4">
            Get Started <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    </div>
  );
}