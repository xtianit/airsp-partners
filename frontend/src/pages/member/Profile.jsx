import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import {
  User, Mail, Phone, MapPin, Shield, Eye, EyeOff,
  CheckCircle2, Camera, Save, Lock,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { useMemberProfile, useCountries } from '../../hooks/useApi';
import api from '../../lib/api';

const fadeUp = {
  hidden:  { opacity: 0, y: 16 },
  visible: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.07 } }),
};

function SectionCard({ title, icon: Icon, children, index }) {
  return (
    <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={index}
      className="card p-6">
      <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
        <div className="w-9 h-9 bg-navy-50 rounded-lg flex items-center justify-center">
          <Icon size={18} className="text-navy-700" />
        </div>
        <h3 className="font-display font-bold text-navy-900 text-lg">{title}</h3>
      </div>
      {children}
    </motion.div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-navy-800 mb-1.5">{label}</label>
      {children}
    </div>
  );
}

export default function MemberProfile() {
  const { data: profile, isLoading, refetch } = useMemberProfile();
  const { data: countries = [] } = useCountries();
  const [saving,    setSaving]    = useState(false);
  const [savingPw,  setSavingPw]  = useState(false);
  const [showOld,   setShowOld]   = useState(false);
  const [showNew,   setShowNew]   = useState(false);

  const { register, handleSubmit, reset, formState: { errors, isDirty } } = useForm();
  const pwForm = useForm();

  useEffect(() => {
    if (profile) {
      reset({
        firstname:    profile.firstname   || '',
        lastname:     profile.lastname    || '',
        phone:        profile.phone       || '',
        occupation:   profile.occupation  || '',
        address:      profile.address     || '',
        country_code: profile.country_code || '',
        nok_name:     profile.nok_name    || '',
        nok_phone:    profile.nok_phone   || '',
        preferred_currency: profile.preferred_currency || 'NGN',
      });
    }
  }, [profile, reset]);

  const onSaveProfile = async (values) => {
    setSaving(true);
    try {
      await api.patch('/member/profile', values);
      toast.success('Profile updated successfully.');
      refetch();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  const onChangePassword = async (values) => {
    if (values.new_password !== values.confirm_password) {
      toast.error('New passwords do not match.');
      return;
    }
    setSavingPw(true);
    try {
      await api.patch('/member/change-password', {
        old_password: values.old_password,
        new_password: values.new_password,
      });
      toast.success('Password changed successfully.');
      pwForm.reset();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Password change failed.');
    } finally {
      setSavingPw(false);
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout title="My Profile">
        <div className="space-y-4">
          {[1,2,3].map(i => <div key={i} className="h-48 bg-gray-100 rounded-2xl animate-pulse" />)}
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="My Profile">
      {/* Avatar + Account header */}
      <motion.div variants={fadeUp} initial="hidden" animate="visible"
        className="bg-navy-gradient rounded-2xl p-6 mb-6 flex flex-col sm:flex-row items-start sm:items-center gap-5">
        <div className="relative group">
          <div className="w-20 h-20 bg-gold-500/20 rounded-2xl flex items-center justify-center text-gold-500 font-display font-black text-3xl">
            {profile?.firstname?.[0]}{profile?.lastname?.[0]}
          </div>
          <button className="absolute -bottom-1 -right-1 w-7 h-7 bg-gold-500 rounded-full flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity">
            <Camera size={12} className="text-navy-900" />
          </button>
        </div>
        <div className="flex-1">
          <h2 className="font-display font-bold text-white text-2xl">
            {profile?.firstname} {profile?.lastname}
          </h2>
          <div className="flex flex-wrap gap-4 mt-2">
            <div className="flex items-center gap-1.5 text-gray-300 text-sm">
              <Mail size={13} /> {profile?.email}
            </div>
            <div className="flex items-center gap-1.5 text-gray-300 text-sm">
              <MapPin size={13} /> {profile?.country_name || 'Unknown'}
            </div>
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className={`text-xs font-semibold px-3 py-1.5 rounded-full
            ${profile?.status === 'approved' ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
            {profile?.status ? profile.status.charAt(0).toUpperCase() + profile.status.slice(1) : '—'}
          </span>
          <code className="text-gray-400 text-xs font-mono">{profile?.transaction_code}</code>
        </div>
      </motion.div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main form — 2 cols */}
        <div className="lg:col-span-2 space-y-6">
          {/* Personal info */}
          <SectionCard title="Personal Information" icon={User} index={1}>
            <form onSubmit={handleSubmit(onSaveProfile)}>
              <div className="grid sm:grid-cols-2 gap-4 mb-4">
                <Field label="First Name">
                  <input {...register('firstname', { required: true })}
                    className={`input-field ${errors.firstname ? 'border-red-400' : ''}`} />
                </Field>
                <Field label="Last Name">
                  <input {...register('lastname', { required: true })}
                    className={`input-field ${errors.lastname ? 'border-red-400' : ''}`} />
                </Field>
                <Field label="Phone Number">
                  <input {...register('phone')} className="input-field" />
                </Field>
                <Field label="Occupation">
                  <input {...register('occupation')} className="input-field" placeholder="e.g. Business Owner" />
                </Field>
                <Field label="Country">
                  <select {...register('country_code')} className="input-field">
                    <option value="">Select country</option>
                    {countries.map(c => (
                      <option key={c.code} value={c.code}>{c.name}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Preferred Currency">
                  <select {...register('preferred_currency')} className="input-field">
                    {['NGN','GHS','KES','ZAR','EGP','USD'].map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </Field>
              </div>
              <Field label="Address">
                <input {...register('address')} className="input-field" placeholder="Street, city, state" />
              </Field>
              <div className="grid sm:grid-cols-2 gap-4 mt-4">
                <Field label="Next of Kin Name">
                  <input {...register('nok_name')} className="input-field" placeholder="Full name" />
                </Field>
                <Field label="Next of Kin Phone">
                  <input {...register('nok_phone')} className="input-field" placeholder="+234 800 000 0000" />
                </Field>
              </div>
              <div className="mt-6 flex justify-end">
                <button type="submit" disabled={saving || !isDirty}
                  className="btn-primary px-8 disabled:opacity-50">
                  {saving ? 'Saving…' : <><Save size={16} /> Save Changes</>}
                </button>
              </div>
            </form>
          </SectionCard>

          {/* Change password */}
          <SectionCard title="Change Password" icon={Lock} index={2}>
            <form onSubmit={pwForm.handleSubmit(onChangePassword)}>
              <div className="space-y-4">
                <Field label="Current Password">
                  <div className="relative">
                    <input {...pwForm.register('old_password', { required: true })}
                      type={showOld ? 'text' : 'password'} className="input-field pr-11"
                      placeholder="Your current password" />
                    <button type="button" onClick={() => setShowOld(!showOld)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-navy-700">
                      {showOld ? <EyeOff size={18}/> : <Eye size={18}/>}
                    </button>
                  </div>
                </Field>
                <Field label="New Password">
                  <div className="relative">
                    <input {...pwForm.register('new_password', { required: true, minLength: { value: 8, message: 'Min 8 characters' } })}
                      type={showNew ? 'text' : 'password'} className="input-field pr-11"
                      placeholder="At least 8 characters" />
                    <button type="button" onClick={() => setShowNew(!showNew)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-navy-700">
                      {showNew ? <EyeOff size={18}/> : <Eye size={18}/>}
                    </button>
                  </div>
                  {pwForm.formState.errors.new_password && (
                    <p className="text-red-500 text-xs mt-1">{pwForm.formState.errors.new_password.message}</p>
                  )}
                </Field>
                <Field label="Confirm New Password">
                  <input {...pwForm.register('confirm_password', { required: true })}
                    type={showNew ? 'text' : 'password'} className="input-field"
                    placeholder="Repeat new password" />
                </Field>
              </div>
              <div className="mt-5 flex justify-end">
                <button type="submit" disabled={savingPw} className="btn-secondary px-8 disabled:opacity-50">
                  {savingPw ? 'Updating…' : 'Update Password'}
                </button>
              </div>
            </form>
          </SectionCard>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Account details */}
          <SectionCard title="Account Details" icon={CheckCircle2} index={3}>
            <div className="space-y-3">
              {[
                { label: 'Member Since', value: profile?.created_at ? new Date(profile.created_at).toLocaleDateString('en-NG', { day: '2-digit', month: 'long', year: 'numeric' }) : '—' },
                { label: 'Account Type', value: profile?.reg_type === 'merger' ? 'Merger Group' : 'Individual' },
                { label: 'Role',         value: 'Investor' },
                { label: 'Email',        value: profile?.email, mono: true },
              ].map(item => (
                <div key={item.label} className="flex justify-between items-center py-2.5 border-b border-gray-50 last:border-0">
                  <span className="text-gray-500 text-sm">{item.label}</span>
                  <span className={`text-navy-900 text-sm font-medium max-w-[160px] truncate text-right ${item.mono ? 'font-mono text-xs' : ''}`}>
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </SectionCard>

          {/* MFA */}
          <SectionCard title="Two-Factor Auth" icon={Shield} index={4}>
            <div className="text-center py-4">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4
                ${profile?.mfa_enabled ? 'bg-green-50' : 'bg-gray-50'}`}>
                <Shield size={26} className={profile?.mfa_enabled ? 'text-green-600' : 'text-gray-300'} />
              </div>
              <p className="font-semibold text-navy-900 mb-1">
                {profile?.mfa_enabled ? 'MFA Enabled' : 'MFA Disabled'}
              </p>
              <p className="text-gray-400 text-xs mb-5">
                {profile?.mfa_enabled
                  ? `Active via ${profile?.mfa_method === 'totp' ? 'authenticator app' : 'email OTP'}.`
                  : 'Enable two-factor authentication to protect your account.'}
              </p>
              <button
                onClick={() => toast('MFA setup coming soon.', { icon: '🔐' })}
                className={profile?.mfa_enabled ? 'btn-outline w-full justify-center text-sm py-2.5' : 'btn-primary w-full justify-center text-sm py-2.5'}>
                {profile?.mfa_enabled ? 'Manage MFA' : 'Enable MFA'}
              </button>
            </div>
          </SectionCard>
        </div>
      </div>
    </DashboardLayout>
  );
}
