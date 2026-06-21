import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/api';

// ── Country flag emoji from ISO code ──────────────────────────────
function getFlagEmoji(countryCode) {
  if (!countryCode || countryCode.length !== 2) return '🌍';
  const codePoints = [...countryCode.toUpperCase()].map(
    c => 127397 + c.charCodeAt(0)
  );
  return String.fromCodePoint(...codePoints);
}

// ── All 54 African country codes for the animation ────────────────
const AFRICA_CODES = [
  'NG','GH','KE','ZA','EG','SN','CI','ET','TZ','UG','RW','MA','TN','DZ',
  'CM','CD','AO','ZM','ZW','MZ','BJ','BF','ML','NE','TG','SL','LR','GN',
  'GM','GW','CV','MR','SD','LY','SS','SO','ER','DJ','BI','GA','CG','GQ',
  'CF','TD','ST','MW','BW','NA','SZ','LS','MG','MU','SC','KM',
];

// ── Animated flag cascade component ──────────────────────────────
function FlagCascade({ userCountryCode, onComplete }) {
  const [visibleFlags, setVisibleFlags]   = useState([]);
  const [highlightCode, setHighlightCode] = useState(null);
  const [done, setDone]                   = useState(false);
  const intervalRef = useRef(null);
  const timeoutRef  = useRef(null);

  useEffect(() => {
    let idx = 0;
    // Reveal flags one by one rapidly
    intervalRef.current = setInterval(() => {
      if (idx < AFRICA_CODES.length) {
        setVisibleFlags(prev => [...prev, AFRICA_CODES[idx]]);
        idx++;
      } else {
        clearInterval(intervalRef.current);
        // After all flags shown, highlight user's country
        timeoutRef.current = setTimeout(() => {
          setHighlightCode(userCountryCode);
          // After highlight, call complete
          timeoutRef.current = setTimeout(() => {
            setDone(true);
            onComplete();
          }, 1800);
        }, 300);
      }
    }, 40);

    return () => {
      clearInterval(intervalRef.current);
      clearTimeout(timeoutRef.current);
    };
  }, [userCountryCode, onComplete]);

  return (
    <div className="relative w-full">
      {/* Flag grid */}
      <div className="flex flex-wrap justify-center gap-2 mb-6 min-h-[120px]">
        <AnimatePresence>
          {visibleFlags.map((code, i) => {
            const isUser = code === userCountryCode;
            const isHighlighted = highlightCode === code;
            return (
              <motion.div
                key={code}
                initial={{ opacity: 0, scale: 0, rotate: -20 }}
                animate={{
                  opacity: isHighlighted && !isUser ? 0.15 : 1,
                  scale:   isUser && isHighlighted ? 2.2 : 1,
                  rotate:  0,
                  zIndex:  isUser && isHighlighted ? 10 : 1,
                }}
                transition={{
                  duration: isUser && isHighlighted ? 0.5 : 0.25,
                  type: isUser && isHighlighted ? 'spring' : 'tween',
                  stiffness: 200,
                }}
                className="relative"
                style={{ zIndex: isUser && isHighlighted ? 20 : 1 }}
              >
                <span
                  className={`text-2xl select-none transition-all duration-300
                    ${isUser && isHighlighted ? 'drop-shadow-2xl' : ''}`}
                  title={code}
                >
                  {getFlagEmoji(code)}
                </span>
                {isUser && isHighlighted && (
                  <motion.div
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="absolute -bottom-1 -right-1 w-4 h-4 bg-gold-500 rounded-full flex items-center justify-center"
                  >
                    <CheckCircle2 size={10} className="text-navy-900" />
                  </motion.div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Status text */}
      <AnimatePresence mode="wait">
        {!highlightCode ? (
          <motion.p key="scanning" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="text-center text-sm text-gray-400">
            Scanning African nations…
          </motion.p>
        ) : (
          <motion.div key="found" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="text-center">
            <p className="text-gold-500 font-semibold text-base">
              {getFlagEmoji(userCountryCode)} Welcome from {userCountryCode}!
            </p>
            <p className="text-gray-400 text-sm mt-1">Identity confirmed across 54 nations</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── OTP input boxes ───────────────────────────────────────────────
function OtpInput({ value, onChange }) {
  const inputs = useRef([]);

  const handleChange = (i, val) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...value];
    next[i] = val.slice(-1);
    onChange(next);
    if (val && i < 5) inputs.current[i + 1]?.focus();
  };

  const handleKeyDown = (i, e) => {
    if (e.key === 'Backspace' && !value[i] && i > 0) {
      inputs.current[i - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      onChange([...pasted]);
      inputs.current[5]?.focus();
    }
  };

  return (
    <div className="flex justify-center gap-3">
      {value.map((digit, i) => (
        <input
          key={i}
          ref={el => inputs.current[i] = el}
          value={digit}
          onChange={e => handleChange(i, e.target.value)}
          onKeyDown={e => handleKeyDown(i, e)}
          onPaste={handlePaste}
          maxLength={1}
          inputMode="numeric"
          className={`w-12 h-14 text-center text-2xl font-bold border-2 rounded-xl
            focus:outline-none transition-all duration-200 text-navy-900
            ${digit
              ? 'border-navy-800 bg-navy-50'
              : 'border-gray-200 bg-white focus:border-navy-700'}`}
        />
      ))}
    </div>
  );
}

// ── Main VerifyEmailPage ──────────────────────────────────────────
export function VerifyEmailPage() {
  const [searchParams]    = useSearchParams();
  const email             = searchParams.get('email') || '';
  const countryCode       = searchParams.get('country') || 'NG';
  const navigate          = useNavigate();

  const [stage, setStage]     = useState('flag');   // 'flag' | 'otp' | 'success'
  const [code, setCode]       = useState(['','','','','','']);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [countdown, setCountdown] = useState(0);

  // Countdown timer for resend
  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const handleFlagComplete = () => setStage('otp');

  const handleVerify = async () => {
    const fullCode = code.join('');
    if (fullCode.length < 6) { toast.error('Enter the complete 6-digit code.'); return; }
    setLoading(true);
    try {
      await api.post('/auth/verify-email', { email, code: fullCode });
      setStage('success');
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid or expired code.');
      setCode(['','','','','','']);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      await api.post('/auth/resend-verification', { email });
      toast.success('New code sent to your email.');
      setCountdown(60);
      setCode(['','','','','','']);
    } catch {
      toast.error('Failed to resend. Try again shortly.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy-900 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <Link to="/" className="flex items-center justify-center gap-3 mb-8">
          <div className="w-10 h-10 bg-gold-500 rounded-xl flex items-center justify-center font-display font-black text-navy-900 text-lg">A</div>
          <div>
            <div className="font-display font-bold text-white text-lg leading-none">AIRSP Partners</div>
            <div className="text-gold-500 text-xs tracking-widest uppercase">Pan-African Investment</div>
          </div>
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="bg-navy-gradient px-8 py-6 text-center">
            <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Mail size={28} className="text-gold-500" />
            </div>
            <h1 className="font-display text-2xl font-bold text-white">Verify Your Email</h1>
            <p className="text-gray-300 text-sm mt-1">
              Code sent to <strong className="text-white">{email || 'your email'}</strong>
            </p>
          </div>

          <div className="px-8 py-8">
            <AnimatePresence mode="wait">

              {/* Stage 1 — Flag animation */}
              {stage === 'flag' && (
                <motion.div key="flag"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <p className="text-center text-gray-500 text-sm mb-6">
                    Locating your country across Africa…
                  </p>
                  <FlagCascade
                    userCountryCode={countryCode}
                    onComplete={handleFlagComplete}
                  />
                </motion.div>
              )}

              {/* Stage 2 — OTP entry */}
              {stage === 'otp' && (
                <motion.div key="otp"
                  initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -30 }}
                  className="space-y-6">
                  <div className="text-center">
                    <span className="text-5xl">{getFlagEmoji(countryCode)}</span>
                    <p className="text-gray-500 text-sm mt-3">
                      Enter the 6-digit code from your email
                    </p>
                  </div>

                  <OtpInput value={code} onChange={setCode} />

                  <button
                    onClick={handleVerify}
                    disabled={loading || code.join('').length < 6}
                    className="btn-primary w-full justify-center py-3.5 text-base disabled:opacity-60"
                  >
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                        </svg>
                        Verifying…
                      </span>
                    ) : 'Verify Email'}
                  </button>

                  <div className="text-center">
                    {countdown > 0 ? (
                      <p className="text-gray-400 text-sm">Resend in {countdown}s</p>
                    ) : (
                      <button
                        onClick={handleResend}
                        disabled={resending}
                        className="text-navy-700 text-sm font-semibold hover:text-gold-500 transition-colors disabled:opacity-50"
                      >
                        {resending ? 'Sending…' : "Didn't receive it? Resend code"}
                      </button>
                    )}
                  </div>
                </motion.div>
              )}

              {/* Stage 3 — Success */}
              {stage === 'success' && (
                <motion.div key="success"
                  initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-4">
                  <motion.div
                    initial={{ scale: 0 }} animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
                    className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4"
                  >
                    <CheckCircle2 size={40} className="text-green-600" />
                  </motion.div>
                  <h2 className="font-display text-2xl font-bold text-navy-900 mb-2">
                    Email Verified!
                  </h2>
                  <p className="text-gray-500 text-sm mb-2">
                    Welcome to AIRSP Partners. Redirecting to login…
                  </p>
                  <span className="text-4xl">{getFlagEmoji(countryCode)}</span>
                </motion.div>
              )}

            </AnimatePresence>
          </div>
        </motion.div>

        <Link to="/login" className="block mt-6 text-center text-gray-500 text-sm hover:text-gray-300 transition-colors">
          ← Back to sign in
        </Link>
      </div>
    </div>
  );
}

// ── ForgotPasswordPage ────────────────────────────────────────────
export function ForgotPasswordPage() {
  const [email, setEmail]     = useState('');
  const [sent, setSent]       = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
    } catch { /* prevent enumeration */ }
    finally { setSent(true); setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <motion.div initial={{ opacity:0, y:24 }} animate={{ opacity:1, y:0 }}
        className="w-full max-w-md bg-white rounded-3xl shadow-xl p-10">
        <Link to="/" className="flex items-center gap-2 mb-8">
          <div className="w-8 h-8 bg-navy-800 rounded-lg flex items-center justify-center font-display font-black text-gold-500 text-sm">A</div>
          <span className="font-display font-bold text-navy-900">AIRSP Partners</span>
        </Link>
        {!sent ? (
          <>
            <h1 className="font-display text-2xl font-bold text-navy-900 mb-2">Forgot Password</h1>
            <p className="text-gray-500 text-sm mb-8">Enter your email and we'll send you a reset code.</p>
            <form onSubmit={handleSubmit} className="space-y-4">
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="your@email.com" required className="input-field" />
              <button type="submit" disabled={loading}
                className="btn-primary w-full justify-center py-3.5 disabled:opacity-60">
                {loading ? 'Sending…' : 'Send Reset Code'}
              </button>
            </form>
          </>
        ) : (
          <div className="text-center">
            <div className="w-16 h-16 bg-green-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 size={32} className="text-green-600" />
            </div>
            <h2 className="font-display text-xl font-bold text-navy-900 mb-2">Check Your Email</h2>
            <p className="text-gray-500 text-sm">If that email exists, a reset code has been sent.</p>
            <Link to="/reset-password" className="btn-primary mt-6 inline-flex">Enter Reset Code</Link>
          </div>
        )}
        <Link to="/login" className="block mt-6 text-xs text-center text-gray-400 hover:text-navy-700">← Back to sign in</Link>
      </motion.div>
    </div>
  );
}

// ── ResetPasswordPage ─────────────────────────────────────────────
export function ResetPasswordPage() {
  const [showPw, setShowPw]   = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone]       = useState(false);
  const navigate              = useNavigate();
  const [form, setForm]       = useState({ token:'', password:'', confirm_password:'' });
  const { Eye, EyeOff }       = { Eye: () => null, EyeOff: () => null }; // placeholders

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm_password) { toast.error('Passwords do not match.'); return; }
    setLoading(true);
    try {
      await api.post('/auth/reset-password', form);
      setDone(true);
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset failed.');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <motion.div initial={{ opacity:0, y:24 }} animate={{ opacity:1, y:0 }}
        className="w-full max-w-md bg-white rounded-3xl shadow-xl p-10">
        <h1 className="font-display text-2xl font-bold text-navy-900 mb-2">Reset Password</h1>
        <p className="text-gray-500 text-sm mb-8">Enter your reset code and choose a new password.</p>
        {done ? (
          <div className="text-center py-4">
            <CheckCircle2 size={48} className="text-green-600 mx-auto mb-4" />
            <p className="font-semibold text-navy-900">Password reset! Redirecting…</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-navy-800 mb-1.5">Reset Code</label>
              <input value={form.token} onChange={e => setForm({...form, token:e.target.value})}
                placeholder="6-digit code" className="input-field" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-navy-800 mb-1.5">New Password</label>
              <input value={form.password} onChange={e => setForm({...form, password:e.target.value})}
                type={showPw?'text':'password'} placeholder="Min 8 characters" className="input-field" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-navy-800 mb-1.5">Confirm New Password</label>
              <input value={form.confirm_password} onChange={e => setForm({...form, confirm_password:e.target.value})}
                type={showPw?'text':'password'} placeholder="Repeat password" className="input-field" required />
            </div>
            <button type="button" onClick={() => setShowPw(!showPw)}
              className="text-xs text-gray-400 hover:text-navy-700">
              {showPw ? 'Hide' : 'Show'} passwords
            </button>
            <button type="submit" disabled={loading}
              className="btn-primary w-full justify-center py-3.5 disabled:opacity-60">
              {loading ? 'Resetting…' : 'Reset Password'}
            </button>
          </form>
        )}
        <Link to="/login" className="block mt-6 text-xs text-center text-gray-400 hover:text-navy-700">← Back to sign in</Link>
      </motion.div>
    </div>
  );
}

export default VerifyEmailPage;