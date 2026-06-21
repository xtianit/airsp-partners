import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, ArrowRight, Award, Users, Globe2, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { useCountries } from '../../hooks/useApi';

const STEPS = ['Agency Info', 'Personal Details', 'Location', 'Security'];

const fadeUp = {
  hidden:  { opacity: 0, x: 30 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.35 } },
  exit:    { opacity: 0, x: -30, transition: { duration: 0.25 } },
};

function ProgressBar({ step, total }) {
  return (
    <div className="flex gap-1.5 mt-4">
      {Array.from({ length: total }).map((_, i) => (
        <div key={i}
          className={`h-1 flex-1 rounded-full transition-all duration-500
            ${i <= step ? 'bg-gold-500' : 'bg-white/20'}`} />
      ))}
    </div>
  );
}

function Field({ label, error, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-navy-800 mb-1.5">{label}</label>
      {children}
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
}

export default function AgentRegisterPage() {
  const [step,    setStep]    = useState(0);
  const [showPw,  setShowPw]  = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate              = useNavigate();
  const { data: countries = [] } = useCountries();

  const { register, handleSubmit, watch, trigger, formState: { errors } } = useForm({
    defaultValues: { country_code: 'NG' },
  });

  const stepFields = [
    ['agent_id', 'agency_name'],
    ['firstname', 'lastname', 'email', 'phone'],
    ['country_code', 'address'],
    ['password', 'confirm_password'],
  ];

  const nextStep = async () => {
    const valid = await trigger(stepFields[step]);
    if (valid) setStep(s => s + 1);
  };

  const onSubmit = async (values) => {
    if (values.password !== values.confirm_password) {
      toast.error('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await api.post('/auth/register/agent', {
        agent_id:    values.agent_id.toUpperCase(),
        agency_name: values.agency_name,
        firstname:   values.firstname,
        lastname:    values.lastname,
        email:       values.email,
        phone:       values.phone,
        country_code: values.country_code,
        address:     values.address || '',
        referred_by: values.referred_by || '',
        password:    values.password,
        confirm_password: values.confirm_password,
      });
      toast.success('Agent account created! Check your email to verify.');
      navigate(`/verify-email?email=${encodeURIComponent(values.email)}&country=${values.country_code}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-5/12 bg-navy-gradient flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-gold-500/5 rounded-full translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-gold-500/5 rounded-full -translate-x-1/2 translate-y-1/2" />

        <Link to="/" className="flex items-center gap-3 relative z-10">
          <div className="w-10 h-10 bg-gold-500 rounded-xl flex items-center justify-center font-display font-black text-navy-900 text-lg">A</div>
          <div>
            <div className="font-display font-bold text-white text-lg leading-none">AIRSP Partners</div>
            <div className="text-gold-500 text-xs tracking-widest uppercase">Agent Network</div>
          </div>
        </Link>

        <div className="relative z-10">
          <div className="w-16 h-16 bg-gold-500/10 border border-gold-500/30 rounded-2xl flex items-center justify-center mb-6">
            <Award size={32} className="text-gold-500" />
          </div>
          <h2 className="font-display text-4xl font-bold text-white mb-4 leading-tight">
            Become an AIRSP Agent
          </h2>
          <p className="text-gray-400 text-lg mb-8 leading-relaxed">
            Join our pan-African agent network. Earn 2% commission on every investment made by members you refer.
          </p>

          <div className="space-y-4">
            {[
              { icon: Globe2,    text: 'Refer investors across all 54 African nations' },
              { icon: Award,     text: 'Earn 2% commission on every slot purchase'     },
              { icon: Users,     text: 'Track your members and earnings in real-time'  },
              { icon: CheckCircle2, text: 'Get your unique referral link instantly'    },
            ].map((item, i) => {
              const Icon = item.icon;
              return (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-gold-500/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Icon size={16} className="text-gold-500" />
                  </div>
                  <span className="text-gray-300 text-sm">{item.text}</span>
                </div>
              );
            })}
          </div>
        </div>

        <p className="text-gray-600 text-sm relative z-10">
          © {new Date().getFullYear()} AIRSP Partners
        </p>
      </div>

      {/* Right — form */}
      <div className="flex-1 flex items-center justify-center px-4 py-12 overflow-y-auto">
        <div className="w-full max-w-lg">
          {/* Mobile logo */}
          <Link to="/" className="flex items-center gap-2 mb-6 lg:hidden">
            <div className="w-8 h-8 bg-navy-800 rounded-lg flex items-center justify-center font-display font-black text-gold-500">A</div>
            <span className="font-display font-bold text-navy-900">AIRSP Partners</span>
          </Link>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl shadow-xl overflow-hidden">
            {/* Header */}
            <div className="bg-navy-gradient px-8 py-6">
              <p className="text-gold-500 text-xs font-semibold uppercase tracking-widest mb-1">
                Step {step + 1} of {STEPS.length}
              </p>
              <h1 className="font-display text-2xl font-bold text-white">{STEPS[step]}</h1>
              <ProgressBar step={step} total={STEPS.length} />
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="p-8">
              <AnimatePresence mode="wait">

                {/* Step 0 — Agency Info */}
                {step === 0 && (
                  <motion.div key="s0" variants={fadeUp} initial="hidden" animate="visible" exit="exit"
                    className="space-y-4">
                    <Field label="Agent ID *" error={errors.agent_id?.message}>
                      <input {...register('agent_id', {
                        required: 'Agent ID is required',
                        minLength: { value: 4, message: 'Min 4 characters' },
                        maxLength: { value: 20, message: 'Max 20 characters' },
                        pattern: { value: /^[A-Z0-9]+$/i, message: 'Letters and numbers only' },
                      })}
                        placeholder="e.g. JOHN2024"
                        className={`input-field uppercase ${errors.agent_id ? 'border-red-400' : ''}`} />
                      <p className="text-gray-400 text-xs mt-1">
                        This is your unique referral ID. Cannot be changed later.
                      </p>
                    </Field>
                    <Field label="Agency / Business Name *" error={errors.agency_name?.message}>
                      <input {...register('agency_name', { required: 'Agency name is required', minLength: { value: 2, message: 'Too short' } })}
                        placeholder="e.g. Bright Future Investments Ltd"
                        className={`input-field ${errors.agency_name ? 'border-red-400' : ''}`} />
                    </Field>
                    <Field label="Referred By (Optional)">
                      <input {...register('referred_by')}
                        placeholder="Referrer's Agent ID (if applicable)"
                        className="input-field uppercase" />
                    </Field>
                  </motion.div>
                )}

                {/* Step 1 — Personal Details */}
                {step === 1 && (
                  <motion.div key="s1" variants={fadeUp} initial="hidden" animate="visible" exit="exit"
                    className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <Field label="First Name *" error={errors.firstname?.message}>
                        <input {...register('firstname', { required: 'Required' })}
                          placeholder="John"
                          className={`input-field ${errors.firstname ? 'border-red-400' : ''}`} />
                      </Field>
                      <Field label="Last Name *" error={errors.lastname?.message}>
                        <input {...register('lastname', { required: 'Required' })}
                          placeholder="Doe"
                          className={`input-field ${errors.lastname ? 'border-red-400' : ''}`} />
                      </Field>
                    </div>
                    <Field label="Email Address *" error={errors.email?.message}>
                      <input {...register('email', {
                        required: 'Required',
                        pattern: { value: /^\S+@\S+\.\S+$/, message: 'Invalid email address' },
                      })}
                        type="email" placeholder="you@example.com"
                        className={`input-field ${errors.email ? 'border-red-400' : ''}`} />
                    </Field>
                    <Field label="Phone Number *" error={errors.phone?.message}>
                      <input {...register('phone', { required: 'Required' })}
                        placeholder="+234 800 000 0000"
                        className={`input-field ${errors.phone ? 'border-red-400' : ''}`} />
                    </Field>
                  </motion.div>
                )}

                {/* Step 2 — Location */}
                {step === 2 && (
                  <motion.div key="s2" variants={fadeUp} initial="hidden" animate="visible" exit="exit"
                    className="space-y-4">
                    <Field label="Country *" error={errors.country_code?.message}>
                      <select {...register('country_code', { required: 'Select your country' })}
                        className={`input-field ${errors.country_code ? 'border-red-400' : ''}`}>
                        <option value="">-- Select country --</option>
                        {countries.map(c => (
                          <option key={c.code} value={c.code}>{c.name} ({c.currency_code})</option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Business Address (Optional)">
                      <textarea {...register('address')} rows={3} placeholder="Street address, city, state"
                        className="input-field resize-none" />
                    </Field>
                  </motion.div>
                )}

                {/* Step 3 — Security */}
                {step === 3 && (
                  <motion.div key="s3" variants={fadeUp} initial="hidden" animate="visible" exit="exit"
                    className="space-y-4">
                    <Field label="Password *" error={errors.password?.message}>
                      <div className="relative">
                        <input {...register('password', {
                          required: 'Required',
                          minLength: { value: 8, message: 'Minimum 8 characters' },
                        })}
                          type={showPw ? 'text' : 'password'}
                          placeholder="At least 8 characters"
                          className={`input-field pr-11 ${errors.password ? 'border-red-400' : ''}`} />
                        <button type="button" onClick={() => setShowPw(!showPw)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-navy-700">
                          {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </Field>
                    <Field label="Confirm Password *" error={errors.confirm_password?.message}>
                      <input {...register('confirm_password', {
                        required: 'Required',
                        validate: v => v === watch('password') || 'Passwords do not match',
                      })}
                        type={showPw ? 'text' : 'password'}
                        placeholder="Repeat your password"
                        className={`input-field ${errors.confirm_password ? 'border-red-400' : ''}`} />
                    </Field>
                    <p className="text-gray-400 text-xs bg-gray-50 rounded-xl p-3">
                      By registering you agree to AIRSP Partners' Terms of Service and Agent Commission Policy.
                    </p>
                  </motion.div>
                )}

              </AnimatePresence>

              {/* Navigation */}
              <div className="flex gap-3 mt-6">
                {step > 0 && (
                  <button type="button" onClick={() => setStep(s => s - 1)}
                    className="btn-outline flex-1 justify-center py-3">
                    Back
                  </button>
                )}
                {step < STEPS.length - 1 ? (
                  <button type="button" onClick={nextStep}
                    className="btn-primary flex-1 justify-center py-3">
                    Continue <ArrowRight size={16} />
                  </button>
                ) : (
                  <button type="submit" disabled={loading}
                    className="btn-primary flex-1 justify-center py-3 disabled:opacity-60">
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                        </svg>
                        Creating account…
                      </span>
                    ) : 'Create Agent Account'}
                  </button>
                )}
              </div>
            </form>

            <div className="px-8 pb-6 text-center border-t border-gray-100 pt-4">
              <p className="text-gray-500 text-sm">
                Already have an account?{' '}
                <Link to="/agent/login" className="text-navy-800 font-semibold hover:text-gold-500 transition-colors">
                  Agent Login
                </Link>
              </p>
              <p className="text-gray-400 text-xs mt-2">
                Investing as an individual?{' '}
                <Link to="/register" className="text-navy-600 hover:text-gold-500 transition-colors">
                  Member Registration
                </Link>
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}