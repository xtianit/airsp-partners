import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, ArrowRight, Globe2 } from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../context/authStore';
import WelcomeSplash from '../../components/ui/WelcomeSplash';

const schema = z.object({
  email:    z.string().email('Invalid email'),
  password: z.string().min(1, 'Password required'),
});

export default function LoginPage() {
  const [showPw,      setShowPw]      = useState(false);
  const [splashData,  setSplashData]  = useState(null); // { user, countryCode }
  const navigate = useNavigate();
  const { login, isLoading } = useAuthStore();

  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (values) => {
    const result = await login(values.email, values.password);
    if (result.success) {
      // Try to get country code from the returned user object or stored profile
      let countryCode = 'NG';
      try {
        const stored = JSON.parse(localStorage.getItem('airsp-auth') || '{}');
        countryCode = stored?.state?.user?.country_code
          || result.user?.country_code
          || 'NG';
      } catch { /* default NG */ }

      // Show splash AFTER token is confirmed in localStorage
      // The splash stays rendered (z-index 9999) while the dashboard
      // mounts behind it — so RequireAuth sees the token immediately
      setSplashData({ user: result.user || { email: values.email, role: result.role }, countryCode });
    } else {
      toast.error(result.message || 'Login failed.');
    }
  };

  const handleSplashComplete = () => {
    const role = splashData?.user?.role;
    // Navigate first, THEN remove splash so dashboard is already mounted
    if (role === 'member')                        navigate('/dashboard');
    else if (role === 'agent')                    navigate('/agent/dashboard');
    else if (role === 'manager' || role === 'super_admin') navigate('/admin/dashboard');
    else                                           navigate('/dashboard');

    // Delay splash removal slightly so transition is clean
    setTimeout(() => setSplashData(null), 300);
  };

  return (
    <>
      {/* Splash renders ON TOP while dashboard loads behind it */}
      {splashData && (
        <WelcomeSplash
          user={splashData.user}
          countryCode={splashData.countryCode}
          onComplete={handleSplashComplete}
        />
      )}

      <div className="min-h-screen bg-gray-50 flex">
        {/* Left panel */}
        <div className="hidden lg:flex lg:w-1/2 bg-navy-gradient flex-col justify-between p-12 relative overflow-hidden">
          <div className="absolute inset-0 opacity-5 bg-[radial-gradient(circle_at_70%_50%,#f5c518,transparent_60%)]" />
          <Link to="/" className="flex items-center gap-3 relative z-10">
            <div className="w-10 h-10 bg-gold-500 rounded-lg flex items-center justify-center font-display font-black text-navy-900 text-lg">A</div>
            <div>
              <div className="font-display font-bold text-white text-lg leading-none">AIRSP Partners</div>
              <div className="text-gold-500 text-xs tracking-widest uppercase">Pan-African Investment</div>
            </div>
          </Link>
          <div className="relative z-10">
            <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
              <h2 className="font-display text-4xl font-bold text-white mb-6 leading-tight">
                Invest in Africa's<br />Industrial Future
              </h2>
              <p className="text-gray-400 text-lg mb-8">
                Access verified factories across 54 African nations and earn daily returns on your investment.
              </p>
              <div className="flex items-center gap-3 text-gray-400">
                <Globe2 size={18} className="text-gold-500" />
                <span className="text-sm">Multi-currency: NGN, GHS, KES, ZAR, EGP & more</span>
              </div>
            </motion.div>
          </div>
          <div className="relative z-10 text-gray-500 text-sm">© {new Date().getFullYear()} AIRSP Partners</div>
        </div>

        {/* Right — form */}
        <div className="flex-1 flex items-center justify-center px-4 py-12">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-md">
            {/* Mobile logo */}
            <Link to="/" className="flex items-center gap-3 mb-8 lg:hidden">
              <div className="w-9 h-9 bg-navy-800 rounded-lg flex items-center justify-center font-display font-black text-gold-500 text-base">A</div>
              <span className="font-display font-bold text-navy-900 text-lg">AIRSP Partners</span>
            </Link>

            <h1 className="font-display text-3xl font-bold text-navy-900 mb-2">Welcome back</h1>
            <p className="text-gray-500 mb-8">Sign in to your investment account</p>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-navy-800 mb-1.5">Email Address</label>
                <input {...register('email')} type="email" placeholder="you@example.com"
                  className={`input-field ${errors.email ? 'border-red-400 focus:ring-red-400' : ''}`} />
                {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
              </div>

              <div>
                <div className="flex justify-between mb-1.5">
                  <label className="text-sm font-medium text-navy-800">Password</label>
                  <Link to="/forgot-password" className="text-xs text-navy-700 hover:text-gold-500 transition-colors">
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <input {...register('password')} type={showPw ? 'text' : 'password'} placeholder="••••••••"
                    className={`input-field pr-11 ${errors.password ? 'border-red-400 focus:ring-red-400' : ''}`} />
                  <button type="button" onClick={() => setShowPw(!showPw)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-navy-700">
                    {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
              </div>

              <button type="submit" disabled={isLoading}
                className="btn-primary w-full justify-center py-3.5 text-base disabled:opacity-60">
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                    </svg>
                    Signing in…
                  </span>
                ) : (
                  <span className="flex items-center gap-2">Sign In <ArrowRight size={18} /></span>
                )}
              </button>
            </form>

            <div className="mt-6 space-y-2 text-center">
              <p className="text-gray-500 text-sm">
                Don't have an account?{' '}
                <Link to="/register" className="text-navy-800 font-semibold hover:text-gold-500 transition-colors">
                  Create one free
                </Link>
              </p>
              <p className="text-gray-400 text-xs">
                Are you an agent?{' '}
                <Link to="/agent/login" className="text-navy-600 hover:text-gold-500 transition-colors">
                  Agent Login
                </Link>
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </>
  );
}