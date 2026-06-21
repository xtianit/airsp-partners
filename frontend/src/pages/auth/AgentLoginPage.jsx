import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Award } from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../context/authStore';
import WelcomeSplash from '../../components/ui/WelcomeSplash';

const schema = z.object({
  email:    z.string().email('Invalid email'),
  password: z.string().min(1, 'Password required'),
});

export default function AgentLoginPage() {
  const [showPw,     setShowPw]     = useState(false);
  const [splashData, setSplashData] = useState(null);
  const navigate = useNavigate();
  const { login, isLoading } = useAuthStore();

  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (values) => {
    const result = await login(values.email, values.password);
    if (result.success) {
      if (result.role !== 'agent') {
        toast.error('This portal is for agents only. Use the member or admin login.');
        useAuthStore.getState().logout();
        return;
      }
      let countryCode = 'NG';
      try {
        const stored = JSON.parse(localStorage.getItem('airsp-auth') || '{}');
        countryCode = stored?.state?.user?.country_code || result.user?.country_code || 'NG';
      } catch { /* default */ }
      setSplashData({ user: result.user || { email: values.email, role: 'agent' }, countryCode });
    } else {
      toast.error(result.message || 'Login failed.');
    }
  };

  const handleSplashComplete = () => {
    navigate('/agent/dashboard');
    setTimeout(() => setSplashData(null), 300);
  };

  return (
    <>
      {splashData && (
        <WelcomeSplash
          user={splashData.user}
          countryCode={splashData.countryCode}
          onComplete={handleSplashComplete}
        />
      )}

      <div className="min-h-screen bg-gray-50 flex">
        {/* Left panel */}
        <div className="hidden lg:flex lg:w-5/12 bg-navy-gradient flex-col justify-between p-12 relative overflow-hidden">
          <div className="absolute inset-0 opacity-5 bg-[radial-gradient(circle_at_70%_50%,#f5c518,transparent_60%)]" />
          <Link to="/" className="flex items-center gap-3 relative z-10">
            <div className="w-10 h-10 bg-gold-500 rounded-xl flex items-center justify-center font-display font-black text-navy-900 text-lg">A</div>
            <div>
              <div className="font-display font-bold text-white text-lg leading-none">AIRSP Partners</div>
              <div className="text-gold-500 text-xs tracking-widest uppercase">Agent Portal</div>
            </div>
          </Link>
          <div className="relative z-10">
            <div className="w-16 h-16 bg-gold-500/10 border border-gold-500/30 rounded-2xl flex items-center justify-center mb-6">
              <Award size={32} className="text-gold-500" />
            </div>
            <h2 className="font-display text-4xl font-bold text-white mb-4">Agent Dashboard</h2>
            <p className="text-gray-400 text-lg leading-relaxed">
              Manage your referral network, track member investments, and monitor your commission earnings in real time.
            </p>
          </div>
          <p className="text-gray-600 text-sm relative z-10">© {new Date().getFullYear()} AIRSP Partners</p>
        </div>

        {/* Right — form */}
        <div className="flex-1 flex items-center justify-center px-4 py-12">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-md">
            <Link to="/" className="flex items-center gap-2 mb-8 lg:hidden">
              <div className="w-8 h-8 bg-navy-800 rounded-lg flex items-center justify-center font-display font-black text-gold-500 text-sm">A</div>
              <span className="font-display font-bold text-navy-900">AIRSP Partners</span>
            </Link>

            <div className="mb-4 inline-flex items-center gap-2 bg-gold-500/10 border border-gold-500/30 rounded-full px-4 py-1.5">
              <Award size={14} className="text-gold-500" />
              <span className="text-navy-800 text-xs font-semibold uppercase tracking-wider">Agent Portal</span>
            </div>

            <h1 className="font-display text-3xl font-bold text-navy-900 mb-2">Welcome back</h1>
            <p className="text-gray-500 mb-8">Sign in to your agent account</p>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-navy-800 mb-1.5">Email Address</label>
                <input {...register('email')} type="email" placeholder="agent@example.com"
                  className={`input-field ${errors.email ? 'border-red-400' : ''}`} />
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
                    className={`input-field pr-11 ${errors.password ? 'border-red-400' : ''}`} />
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
                ) : <><Award size={16} /> Sign In to Agent Portal</>}
              </button>
            </form>

            <div className="mt-6 space-y-2 text-center">
              <p className="text-gray-500 text-sm">
                Not an agent yet?{' '}
                <Link to="/agent/register" className="text-navy-800 font-semibold hover:text-gold-500 transition-colors">
                  Register as Agent
                </Link>
              </p>
              <p className="text-gray-400 text-xs">
                Are you a member?{' '}
                <Link to="/login" className="text-navy-600 hover:text-gold-500 transition-colors">Member Login</Link>
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </>
  );
}