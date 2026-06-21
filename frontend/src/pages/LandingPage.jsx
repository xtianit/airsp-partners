
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  TrendingUp, Globe2, Shield, Users, ChevronRight,
  MapPin, ArrowRight, Building2, Banknote, Award,
  BarChart3, Zap, CheckCircle2, Menu, X,
} from 'lucide-react';
import { useFactories } from '../hooks/useApi';

const NAV_LINKS = [
  { label: 'Home',       to: '/' },
  { label: 'Factories',  to: '/factories' },
  { label: 'About',      to: '/#about' },
  { label: 'Contact',    to: '/#contact' },
];

const STATS = [
  { label: 'Active Factories',  value: '120+',     icon: Building2 },
  { label: 'African Countries', value: '54',       icon: Globe2 },
  { label: 'Registered Members',value: '8,400+',   icon: Users },
  { label: 'Total Invested',    value: '₦2.1B+',   icon: Banknote },
];

const REGIONS = [
  { name: 'West Africa',    flag: '🌍', count: '45 factories', color: 'from-yellow-400 to-orange-500' },
  { name: 'East Africa',    flag: '🌍', count: '28 factories', color: 'from-green-400 to-teal-500' },
  { name: 'North Africa',   flag: '🌍', count: '19 factories', color: 'from-blue-400 to-indigo-500' },
  { name: 'Central Africa', flag: '🌍', count: '14 factories', color: 'from-purple-400 to-pink-500' },
  { name: 'Southern Africa',flag: '🌍', count: '11 factories', color: 'from-red-400 to-rose-500' },
];

const FEATURES = [
  { icon: Shield,     title: 'Secure & Regulated',        desc: 'All investments are verified, monitored, and secured with bank-grade encryption.' },
  { icon: Globe2,     title: 'Pan-African Access',        desc: 'Invest across 54 African nations with automatic multi-currency settlement.' },
  { icon: TrendingUp, title: 'Consistent Returns',        desc: 'Earn daily returns from active factories across agriculture, tech, and manufacturing.' },
  { icon: Zap,        title: 'Instant Onboarding',        desc: 'Register in minutes, verify your email, and start investing in hours — not days.' },
];

const HOW_IT_WORKS = [
  { step: '01', title: 'Create Your Account',     desc: 'Sign up as an individual investor or as a merger group. Verify your email to unlock the platform.' },
  { step: '02', title: 'Browse African Factories',desc: 'Explore verified industrial projects across all 54 African nations, filtered by sector, country, or return rate.' },
  { step: '03', title: 'Buy Investment Slots',    desc: 'Choose your factory, select how many slots to purchase, and complete payment via Paystack in your local currency.' },
  { step: '04', title: 'Earn & Track Returns',    desc: 'Watch your investment grow daily. Track performance in real-time from your personalised dashboard.' },
];

const fadeUp = {
  hidden:  { opacity: 0, y: 32 },
  visible: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.1, duration: 0.6, ease: 'easeOut' } }),
};

function Navbar() {
  const [open, setOpen]   = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', handler);
    return () => window.removeEventListener('scroll', handler);
  }, []);

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? 'bg-navy-900/95 backdrop-blur-md shadow-xl' : 'bg-transparent'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gold-500 rounded-lg flex items-center justify-center font-display font-black text-navy-900 text-lg">A</div>
            <div>
              <div className="font-display font-bold text-white text-lg leading-none">AIRSP</div>
              <div className="text-gold-500 text-xs tracking-widest uppercase leading-none">Partners</div>
            </div>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-8">
            {NAV_LINKS.map(l => (
              <Link key={l.to} to={l.to} className="text-gray-300 hover:text-gold-500 transition-colors text-sm font-medium tracking-wide">
                {l.label}
              </Link>
            ))}
          </div>

          {/* Desktop CTA */}
          <div className="hidden md:flex items-center gap-3">
            <Link to="/login" className="text-white hover:text-gold-500 transition-colors text-sm font-medium px-4 py-2">
              Sign In
            </Link>
            <Link to="/register" className="btn-primary text-sm px-5 py-2.5">
              Get Started <ChevronRight size={16} />
            </Link>
          </div>

          {/* Mobile menu */}
          <button onClick={() => setOpen(!open)} className="md:hidden text-white p-2">
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile dropdown */}
      {open && (
        <motion.div initial={{ opacity:0, y:-10 }} animate={{ opacity:1, y:0 }}
          className="md:hidden bg-navy-900 border-t border-navy-700 px-4 pb-6 pt-4">
          {NAV_LINKS.map(l => (
            <Link key={l.to} to={l.to} onClick={() => setOpen(false)}
              className="block py-3 text-gray-300 hover:text-gold-500 font-medium border-b border-navy-700">
              {l.label}
            </Link>
          ))}
          <div className="flex flex-col gap-3 mt-4">
            <Link to="/login"    onClick={() => setOpen(false)} className="btn-outline w-full justify-center text-white border-white">Sign In</Link>
            <Link to="/register" onClick={() => setOpen(false)} className="btn-primary  w-full justify-center">Get Started</Link>
          </div>
        </motion.div>
      )}
    </nav>
  );
}

function HeroSection() {
  return (
    <section className="relative min-h-screen bg-navy-900 flex items-center overflow-hidden">
      {/* Background patterns */}
      <div className="absolute inset-0">
        {/* FIXED: Spaces changed to %20 and quotes changed to %22 so Tailwind/esbuild can parse the arbitrary URL utility correctly */}
        <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20width=%2260%22%20height=%2260%22%20viewBox=%220%200%2060%2060%22%20xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cg%20fill=%22none%22%20fill-rule=%22evenodd%22%3E%3Cg%20fill=%22%23ffffff%22%20fill-opacity=%220.03%22%3E%3Ccircle%20cx=%2230%22%20cy=%2230%22%20r=%222%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')]" />
        <div className="absolute top-1/4 right-0 w-96 h-96 bg-gold-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-1/4 w-80 h-80 bg-navy-600/30 rounded-full blur-3xl" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-20">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          {/* Left copy */}
          <div>
            <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={0}>
              <span className="section-tag mb-6">🌍 Pan-African Investment</span>
            </motion.div>
            <motion.h1 variants={fadeUp} initial="hidden" animate="visible" custom={1}
              className="font-display text-5xl lg:text-7xl font-bold text-white leading-tight mb-6">
              Invest in Africa's{' '}
              <span className="text-gradient">Industrial</span>{' '}
              Future
            </motion.h1>
            <motion.p variants={fadeUp} initial="hidden" animate="visible" custom={2}
              className="text-gray-300 text-xl leading-relaxed mb-10 max-w-xl">
              AIRSP Partners connects investors across all 54 African nations to verified
              factories and industrial projects — with transparent returns, local currency support,
              and real-time tracking.
            </motion.p>
            <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={3}
              className="flex flex-wrap gap-4 mb-12">
              <Link to="/register" className="btn-primary text-base px-8 py-4">
                Start Investing <ArrowRight size={18} />
              </Link>
              <Link to="/factories" className="btn-outline text-white border-white/30 hover:bg-white/10 hover:text-white text-base px-8 py-4">
                Browse Factories
              </Link>
            </motion.div>
            <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={4}
              className="flex flex-wrap items-center gap-6">
              {['No hidden fees', 'Multi-currency', 'Daily returns'].map(t => (
                <div key={t} className="flex items-center gap-2 text-gray-300 text-sm">
                  <CheckCircle2 size={16} className="text-gold-500 flex-shrink-0" />
                  {t}
                </div>
              ))}
            </motion.div>
          </div>

          {/* Right — stats card grid */}
          <div className="grid grid-cols-2 gap-4">
            {STATS.map((s, i) => {
              const Icon = s.icon;
              return (
                <motion.div key={s.label} variants={fadeUp} initial="hidden" animate="visible" custom={i + 2}
                  className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-colors">
                  <Icon size={28} className="text-gold-500 mb-4" />
                  <div className="font-display text-3xl font-bold text-white mb-1">{s.value}</div>
                  <div className="text-gray-400 text-sm">{s.label}</div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-gray-500">
        <div className="w-px h-12 bg-gradient-to-b from-transparent to-gray-500" />
        <span className="text-xs tracking-widest uppercase">Scroll</span>
      </div>
    </section>
  );
}

function RegionsSection() {
  return (
    <section className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once:true }}
          className="text-center mb-16">
          <span className="section-tag mb-4">54 Countries</span>
          <h2 className="font-display text-4xl lg:text-5xl font-bold text-navy-900 mt-4 mb-4">
            Investing Across Every Corner of Africa
          </h2>
          <p className="text-gray-500 text-lg max-w-2xl mx-auto">
            From Lagos to Cairo, Nairobi to Cape Town — explore industrial opportunities in every African region.
          </p>
        </motion.div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {REGIONS.map((r, i) => (
            <motion.div key={r.name} variants={fadeUp} initial="hidden" whileInView="visible"
              viewport={{ once:true }} custom={i}
              className="relative rounded-2xl overflow-hidden group cursor-pointer">
              <div className={`bg-gradient-to-br ${r.color} p-6 h-full min-h-[160px] flex flex-col justify-between`}>
                <div className="text-4xl mb-4">{r.flag}</div>
                <div>
                  <div className="font-display font-bold text-white text-lg leading-tight">{r.name}</div>
                  <div className="text-white/80 text-sm mt-1">{r.count}</div>
                </div>
                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Link to={`/factories?region=${r.name}`} className="bg-white text-navy-900 text-sm font-semibold px-4 py-2 rounded-lg">
                    Explore
                  </Link>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FeaturedFactories() {
  const { data, isLoading } = useFactories({ limit: 3 });
  const factories = data?.factories || [];

  return (
    <section className="py-24 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-12">
          <div>
            <span className="section-tag mb-4">Featured</span>
            <h2 className="font-display text-4xl font-bold text-navy-900 mt-4">Live Investment Opportunities</h2>
          </div>
          <Link to="/factories" className="hidden sm:flex items-center gap-2 text-navy-700 font-semibold hover:text-gold-500 transition-colors">
            View All <ArrowRight size={18} />
          </Link>
        </div>

        {isLoading ? (
          <div className="grid md:grid-cols-3 gap-6">
            {[1,2,3].map(i => <div key={i} className="h-80 bg-gray-200 rounded-2xl animate-pulse" />)}
          </div>
        ) : factories.length > 0 ? (
          <div className="grid md:grid-cols-3 gap-6">
            {factories.map((f, i) => <FactoryCard key={f.id} factory={f} index={i} />)}
          </div>
        ) : (
          <div className="text-center py-20 text-gray-400">
            <Building2 size={48} className="mx-auto mb-4 opacity-30" />
            <p>Factories coming soon. Check back shortly.</p>
          </div>
        )}
      </div>
    </section>
  );
}

function FactoryCard({ factory: f, index }) {
  const funded = parseFloat(f.funded_pct) || 0;
  return (
    <motion.div variants={fadeUp} initial="hidden" whileInView="visible"
      viewport={{ once:true }} custom={index}
      className="card overflow-hidden group">
      <div className="h-48 bg-gradient-to-br from-navy-700 to-navy-900 relative overflow-hidden">
        {f.thumbnail_url
          ? <img src={f.thumbnail_url} alt={f.factory_name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
          : <div className="w-full h-full flex items-center justify-center"><Building2 size={64} className="text-white/20" /></div>
        }
        <div className="absolute top-3 left-3 bg-white/10 backdrop-blur-sm text-white text-xs font-semibold px-3 py-1 rounded-full border border-white/20">
          {f.sector_name || 'Investment'}
        </div>
        <div className="absolute top-3 right-3 bg-forest-600 text-white text-xs font-semibold px-3 py-1 rounded-full">
          ACTIVE
        </div>
      </div>
      <div className="p-6">
        <div className="flex items-start justify-between mb-3">
          <h3 className="font-display font-bold text-navy-900 text-lg leading-tight pr-4">{f.factory_name}</h3>
        </div>
        <div className="flex items-center gap-1.5 text-gray-500 text-sm mb-4">
          <MapPin size={14} />
          <span>{f.country_name}</span>
        </div>
        {/* Progress bar */}
        <div className="mb-4">
          <div className="flex justify-between text-xs text-gray-500 mb-1.5">
            <span>Funded</span>
            <span className="font-semibold text-navy-800">{funded}%</span>
          </div>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              whileInView={{ width: `${Math.min(funded, 100)}%` }}
              transition={{ duration: 1, ease: 'easeOut' }}
              className="h-full bg-gradient-to-r from-gold-500 to-earth-600 rounded-full"
            />
          </div>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs text-gray-400">Unit Price</div>
            <div className="font-bold text-navy-900">{f.currency_symbol}{parseFloat(f.unit_price).toLocaleString()}</div>
          </div>
          <div className="text-right">
            <div className="text-xs text-gray-400">Investors</div>
            <div className="font-bold text-navy-900">{f.investor_count || 0}</div>
          </div>
          <Link to={`/factories/${f.id}`} className="btn-primary text-sm px-4 py-2">
            Invest
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

function HowItWorksSection() {
  return (
    <section className="py-24 bg-navy-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once:true }}
          className="text-center mb-16">
          <span className="section-tag mb-4">Simple Process</span>
          <h2 className="font-display text-4xl lg:text-5xl font-bold text-white mt-4 mb-4">
            How AIRSP Works
          </h2>
          <p className="text-gray-400 text-lg max-w-xl mx-auto">
            From registration to returns — the whole process takes less than 24 hours.
          </p>
        </motion.div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {HOW_IT_WORKS.map((step, i) => (
            <motion.div key={step.step} variants={fadeUp} initial="hidden" whileInView="visible"
              viewport={{ once:true }} custom={i} className="relative">
              {i < HOW_IT_WORKS.length - 1 && (
                <div className="hidden lg:block absolute top-8 left-full w-full h-px bg-white/10 z-0" />
              )}
              <div className="relative z-10">
                <div className="w-16 h-16 bg-gold-500/10 border-2 border-gold-500/30 rounded-2xl flex items-center justify-center mb-6">
                  <span className="font-display font-black text-gold-500 text-xl">{step.step}</span>
                </div>
                <h3 className="font-display font-bold text-white text-xl mb-3">{step.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{step.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FeaturesSection() {
  return (
    <section className="py-24 bg-white" id="about">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once:true }}
          className="text-center mb-16">
          <span className="section-tag mb-4">Why AIRSP</span>
          <h2 className="font-display text-4xl lg:text-5xl font-bold text-navy-900 mt-4">
            Built for Africa's Investors
          </h2>
        </motion.div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {FEATURES.map((f, i) => {
            const Icon = f.icon;
            return (
              <motion.div key={f.title} variants={fadeUp} initial="hidden" whileInView="visible"
                viewport={{ once:true }} custom={i}
                className="group p-8 rounded-2xl border border-gray-100 hover:border-gold-500/30 hover:shadow-lg transition-all duration-300">
                <div className="w-14 h-14 bg-navy-900 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-gold-500 transition-colors">
                  <Icon size={26} className="text-gold-500 group-hover:text-navy-900 transition-colors" />
                </div>
                <h3 className="font-display font-bold text-navy-900 text-xl mb-3">{f.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function CTASection() {
  return (
    <section className="py-24 bg-gradient-to-br from-navy-900 via-navy-800 to-navy-700 relative overflow-hidden">
      <div className="absolute inset-0">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gold-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-gold-500/5 rounded-full blur-3xl" />
      </div>
      <div className="relative max-w-3xl mx-auto text-center px-4">
        <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once:true }}>
          <span className="section-tag mb-6">Join Today</span>
          <h2 className="font-display text-4xl lg:text-6xl font-bold text-white mt-6 mb-6">
            Your Investment in Africa Starts Here
          </h2>
          <p className="text-gray-300 text-lg mb-10">
            Join thousands of investors already earning returns from Africa's industrial revolution.
            Individual or merger — we have a plan for every investor.
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Link to="/register" className="btn-primary text-base px-10 py-4">
              Create Free Account <ArrowRight size={18} />
            </Link>
            <Link to="/factories" className="btn-outline text-white border-white/40 hover:bg-white/10 hover:text-white text-base px-10 py-4">
              Browse Factories
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="bg-navy-900 border-t border-white/5 py-16" id="contact">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-4 gap-12 mb-12">
          <div className="md:col-span-2">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-gold-500 rounded-lg flex items-center justify-center font-display font-black text-navy-900 text-lg">A</div>
              <div>
                <div className="font-display font-bold text-white text-lg leading-none">AIRSP Partners</div>
                <div className="text-gold-500 text-xs tracking-widest uppercase leading-none">Pan-African Investment</div>
              </div>
            </div>
            <p className="text-gray-400 text-sm leading-relaxed max-w-xs">
              Empowering Africa's industrial growth by connecting investors to verified factories across the continent.
            </p>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-4">Platform</h4>
            <ul className="space-y-2.5 text-gray-400 text-sm">
              {['Factories', 'How It Works', 'Pricing', 'For Agents'].map(l => (
                <li key={l}><a href="#" className="hover:text-gold-500 transition-colors">{l}</a></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-4">Account</h4>
            <ul className="space-y-2.5 text-gray-400 text-sm">
              <li><Link to="/register" className="hover:text-gold-500 transition-colors">Register</Link></li>
              <li><Link to="/login"    className="hover:text-gold-500 transition-colors">Sign In</Link></li>
              <li><a href="#"          className="hover:text-gold-500 transition-colors">Support</a></li>
              <li><a href="#"          className="hover:text-gold-500 transition-colors">Privacy Policy</a></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-gray-500 text-sm">© {new Date().getFullYear()} AIRSP Partners. All rights reserved.</p>
          <div className="flex items-center gap-2 text-gray-500 text-sm">
            <Globe2 size={14} className="text-gold-500" />
            <span>Serving all 54 African nations</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <HeroSection />
      <RegionsSection />
      <FeaturedFactories />
      <HowItWorksSection />
      <FeaturesSection />
      <CTASection />
      <Footer />
    </div>
  );
}

