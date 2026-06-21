import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm, useFieldArray } from 'react-hook-form'; 
import { Eye, EyeOff, ArrowRight, Users, User, Plus, Trash2 } from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { useCountries } from '../../hooks/useApi';

const steps = ['Account Type', 'Personal Info', 'Location', 'Password'];

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const isAgentFlow = searchParams.get('type') === 'agent';

  const [step, setStep]         = useState(0);
  const [regType, setRegType]   = useState('individual');
  const [showPw, setShowPw]     = useState(false);
  const [loading, setLoading]   = useState(false);
  const navigate = useNavigate();

  const { data: countries = [] } = useCountries();

  // 1. Initialize Form Lifecycle State
  const { register, handleSubmit, watch, formState: { errors }, trigger, control, setValue } = useForm({
    defaultValues: { 
      reg_type: 'individual', 
      country_code: 'NG',
      merger_members: [] 
    },
  });

  // 2. Setup Field Array Manager for tracking multiple group members
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'merger_members',
  });

  // 3. Automatically enforce a minimum of 2 default member fields for a Merger
  useEffect(() => {
    setValue('reg_type', regType);
    
    if (regType === 'merger' && fields.length === 0) {
      // Injects exactly 2 members to satisfy the database entry threshold dynamically
      append({ firstname: '', lastname: '', email: '', phone: '' });
      append({ firstname: '', lastname: '', email: '', phone: '' });
    } else if (regType === 'individual') {
      setValue('merger_members', []);
    }
  }, [regType, setValue]);

  // 4. Handle Step Validations securely before proceeding
  const nextStep = async () => {
    const fieldMap = {
      0: [],
      1: isAgentFlow 
        ? ['agency_name', 'email', 'phone'] 
        : (regType === 'merger' ? ['firstname', 'lastname', 'email', 'phone', 'merger_members'] : ['firstname', 'lastname', 'email', 'phone']),
      2: ['country_code'],
    };
    const valid = await trigger(fieldMap[step] || []);
    if (valid) setStep(s => s + 1);
  };

  // 5. Submit structured payload downstream
  const onSubmit = async (values) => {
    setLoading(true);
    try {
      const endpoint = isAgentFlow ? '/auth/register/agent' : '/auth/register/member';
      
      const payload = { ...values, reg_type: regType };
      if (regType !== 'merger') {
        delete payload.merger_members;
      }

      await api.post(endpoint, payload);
      toast.success('Registration successful! Check your email to verify.');
      navigate(`/verify-email?email=${encodeURIComponent(values.email)}&country=${encodeURIComponent(values.country_code || 'NG')}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
      <motion.div initial={{ opacity:0, y:24 }} animate={{ opacity:1, y:0 }}
        className="w-full max-w-lg bg-white rounded-3xl shadow-xl overflow-hidden">

        {/* Header Section */}
        <div className="bg-navy-gradient px-8 pt-8 pb-6">
          <Link to="/" className="flex items-center gap-2 mb-6">
            <div className="w-8 h-8 bg-gold-500 rounded-lg flex items-center justify-center font-display font-black text-navy-900 text-sm">A</div>
            <span className="font-display font-bold text-white">AIRSP Partners</span>
          </Link>
          <h1 className="font-display text-2xl font-bold text-white mb-1">
            {isAgentFlow ? 'Register as Agent' : 'Create Your Account'}
          </h1>
          <p className="text-gray-400 text-sm">Step {step + 1} of {steps.length}</p>

          <div className="flex gap-2 mt-4">
            {steps.map((_, i) => (
              <div key={i} className={`h-1 flex-1 rounded-full transition-all duration-300
                ${i <= step ? 'bg-gold-500' : 'bg-white/20'}`} />
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="px-8 py-8 space-y-5">

          {/* STEP 0: Account Selection Type */}
          {step === 0 && !isAgentFlow && (
            <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }}>
              <p className="text-navy-800 font-medium mb-4">How would you like to invest?</p>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { type:'individual', icon:User,  label:'Individual', desc:'Solo investor account' },
                  { type:'merger',     icon:Users, label:'Merger Group', desc:'Group of 2–5 investors' },
                ].map(opt => {
                  const Icon = opt.icon;
                  return (
                    <button key={opt.type} type="button"
                      onClick={() => setRegType(opt.type)}
                      className={`p-5 rounded-2xl border-2 text-left transition-all duration-200
                        ${regType === opt.type ? 'border-navy-800 bg-navy-50' : 'border-gray-100 hover:border-gray-200'}`}>
                      <Icon size={24} className={regType === opt.type ? 'text-navy-800 mb-3' : 'text-gray-400 mb-3'} />
                      <div className={`font-semibold ${regType === opt.type ? 'text-navy-900' : 'text-gray-600'}`}>{opt.label}</div>
                      <div className="text-xs text-gray-400 mt-1">{opt.desc}</div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* STEP 0: Agent Specific Layout */}
          {step === 0 && isAgentFlow && (
            <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} className="space-y-4">
              <p className="text-navy-800 font-medium mb-2">Choose your agent identifier</p>
              <div>
                <label className="block text-sm font-medium text-navy-800 mb-1.5">Agent ID</label>
                <input {...register('agent_id',{ required:'Agent ID required', minLength:{ value:4, message:'Min 4 characters' } })}
                  placeholder="e.g. JOHNAGENT01" className={`input-field uppercase ${errors.agent_id?'border-red-400':''}`} />
                {errors.agent_id && <p className="text-red-500 text-xs mt-1">{errors.agent_id.message}</p>}
                <p className="text-gray-400 text-xs mt-1">This is your unique referral identifier. Alphanumeric only.</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-navy-800 mb-1.5">Agency Name</label>
                <input {...register('agency_name',{ required:'Agency name required' })}
                  placeholder="e.g. Bright Futures Investments" className={`input-field ${errors.agency_name?'border-red-400':''}`} />
                {errors.agency_name && <p className="text-red-500 text-xs mt-1">{errors.agency_name.message}</p>}
              </div>
            </motion.div>
          )}

          {/* STEP 1: Personal Info & Dynamic Merger Members Block */}
          {step === 1 && (
            <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
              <p className="text-sm font-bold text-navy-900 uppercase tracking-wider border-b pb-1">Primary Account Manager</p>
              {!isAgentFlow && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-navy-800 mb-1.5">First Name</label>
                    <input {...register('firstname',{ required:'Required' })} placeholder="John"
                      className={`input-field ${errors.firstname?'border-red-400':''}`} />
                    {errors.firstname && <p className="text-red-500 text-xs mt-1">{errors.firstname.message}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-navy-800 mb-1.5">Last Name</label>
                    <input {...register('lastname',{ required:'Required' })} placeholder="Doe"
                      className={`input-field ${errors.lastname?'border-red-400':''}`} />
                    {errors.lastname && <p className="text-red-500 text-xs mt-1">{errors.lastname.message}</p>}
                  </div>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-navy-800 mb-1.5">Email Address</label>
                <input {...register('email',{ required:'Required', pattern:{ value:/^\S+@\S+\.\S+$/, message:'Invalid email' } })}
                  type="email" placeholder="you@example.com" className={`input-field ${errors.email?'border-red-400':''}`} />
                {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-navy-800 mb-1.5">Phone Number</label>
                <input {...register('phone',{ required:'Required' })} placeholder="+234 800 000 0000"
                  className={`input-field ${errors.phone?'border-red-400':''}`} />
                {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone.message}</p>}
              </div>

              {/* ── Dynamic Merger Members Sub-Form ── */}
              {regType === 'merger' && !isAgentFlow && (
                <div className="pt-4 mt-4 border-t border-gray-200 space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-navy-900 uppercase tracking-wider">Group Members ({fields.length})</p>
                    {/* Hides the Add Button if max limits of 5 are reached */}
                    {fields.length < 5 && (
                      <button type="button" onClick={() => append({ firstname: '', lastname: '', email: '', phone: '' })}
                        className="text-xs text-navy-800 font-semibold flex items-center gap-1 hover:text-gold-500 transition-colors">
                        <Plus size={14} /> Add Member
                      </button>
                    )}
                  </div>

                  {fields.map((field, index) => (
                    <div key={field.id} className="p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-3 relative">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-semibold text-gray-500">Member #{index + 1}</span>
                        {/* Hides Delete Trash icon if total fields are down to the minimum requirement of 2 */}
                        {fields.length > 2 && (
                          <button type="button" onClick={() => remove(index)} className="text-red-500 hover:text-red-700">
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <input {...register(`merger_members.${index}.firstname`, { required: 'Required' })} 
                            placeholder="First Name" className="input-field bg-white text-sm" />
                          {errors.merger_members?.[index]?.firstname && (
                            <p className="text-red-500 text-xs mt-0.5">Required</p>
                          )}
                        </div>
                        <div>
                          <input {...register(`merger_members.${index}.lastname`, { required: 'Required' })} 
                            placeholder="Last Name" className="input-field bg-white text-sm" />
                          {errors.merger_members?.[index]?.lastname && (
                            <p className="text-red-500 text-xs mt-0.5">Required</p>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <input {...register(`merger_members.${index}.email`, { required: 'Required', pattern: /^\S+@\S+\.\S+$/ })} 
                            placeholder="Email Address" type="email" className="input-field bg-white text-sm" />
                          {errors.merger_members?.[index]?.email && (
                            <p className="text-red-500 text-xs mt-0.5">Invalid Email</p>
                          )}
                        </div>
                        <div>
                          <input {...register(`merger_members.${index}.phone`, { required: 'Required' })} 
                            placeholder="Phone Number" className="input-field bg-white text-sm" />
                          {errors.merger_members?.[index]?.phone && (
                            <p className="text-red-500 text-xs mt-0.5">Required</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {isAgentFlow && (
                <div>
                  <label className="block text-sm font-medium text-navy-800 mb-1.5">Referred By (optional)</label>
                  <input {...register('referred_by')} placeholder="Referring agent ID"
                    className="input-field uppercase" />
                </div>
              )}
            </motion.div>
          )}

          {/* STEP 2: Location Information */}
          {step === 2 && (
            <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-navy-800 mb-1.5">Country</label>
                <select {...register('country_code',{ required:'Select country' })} className={`input-field ${errors.country_code?'border-red-400':''}`}>
                  <option value="">-- Select your country --</option>
                  {countries.map(c => (
                    <option key={c.code} value={c.code}>{c.name} ({c.currency_code})</option>
                  ))}
                </select>
                {errors.country_code && <p className="text-red-500 text-xs mt-1">{errors.country_code.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-navy-800 mb-1.5">Address (optional)</label>
                <input {...register('address')} placeholder="Street address, city" className="input-field" />
              </div>
              {!isAgentFlow && (
                <div>
                  <label className="block text-sm font-medium text-navy-800 mb-1.5">Agent ID (if referred)</label>
                  <input {...register('agent_id')} placeholder="Your agent's ID" className="input-field uppercase" />
                  <p className="text-gray-400 text-xs mt-1">Leave blank if you weren't referred by an agent.</p>
                </div>
              )}
            </motion.div>
          )}

          {/* STEP 3: Password Authentication Credentials */}
          {step === 3 && (
            <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-navy-800 mb-1.5">Password</label>
                <div className="relative">
                  <input {...register('password',{
                    required:'Required',
                    minLength:{ value:8, message:'Min 8 characters' }
                  })} type={showPw?'text':'password'} placeholder="Minimum 8 characters"
                    className={`input-field pr-11 ${errors.password?'border-red-400':''}`} />
                  <button type="button" onClick={() => setShowPw(!showPw)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                    {showPw ? <EyeOff size={18}/> : <Eye size={18}/>}
                  </button>
                </div>
                {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-navy-800 mb-1.5">Confirm Password</label>
                <input {...register('confirm_password',{
                  required:'Required',
                  validate: v => v === watch('password') || 'Passwords do not match'
                })} type={showPw?'text':'password'} placeholder="Repeat password"
                  className={`input-field ${errors.confirm_password?'border-red-400':''}`} />
                {errors.confirm_password && <p className="text-red-500 text-xs mt-1">{errors.confirm_password.message}</p>}
              </div>
            </motion.div>
          )}

          {/* Navigation Action Buttons */}
          <div className="flex gap-3 pt-2">
            {step > 0 && (
              <button type="button" onClick={() => setStep(s => s-1)}
                className="btn-outline flex-1 justify-center py-3">
                Back
              </button>
            )}
            {step < steps.length - 1 ? (
              <button type="button" onClick={nextStep}
                className="btn-primary flex-1 justify-center py-3">
                Continue <ArrowRight size={16} />
              </button>
            ) : (
              <button type="submit" disabled={loading}
                className="btn-primary flex-1 justify-center py-3 disabled:opacity-60">
                {loading ? 'Creating account…' : 'Create Account'}
              </button>
            )}
          </div>

          <p className="text-center text-gray-500 text-sm">
            Already have an account?{' '}
            <Link to="/login" className="text-navy-800 font-semibold hover:text-gold-500 transition-colors">Sign in</Link>
          </p>
        </form>
      </motion.div>
    </div>
  );
}

