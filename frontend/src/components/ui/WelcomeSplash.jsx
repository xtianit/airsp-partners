import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

function getFlagEmoji(code) {
  if (!code || code.length !== 2) return '🌍';
  return String.fromCodePoint(...[...code.toUpperCase()].map(c => 127397 + c.charCodeAt(0)));
}

const ROLE_LABELS = {
  member:      'Investor',
  agent:       'Agent',
  manager:     'Manager',
  super_admin: 'Super Admin',
};

const GREETINGS = [
  'Welcome to AIRSP Partners',
  'Karibu AIRSP Partners',
  'Bienvenue AIRSP Partners',
  'Akwaaba AIRSP Partners',
  'Nnọọ AIRSP Partners',
];

export default function WelcomeSplash({ user, countryCode, onComplete }) {
  const [phase,    setPhase]    = useState('flag');   // 'flag' | 'welcome' | 'fading'
  const [greetIdx, setGreetIdx] = useState(0);
  const completedRef             = useRef(false);      // prevent double-fire
  const flag                     = getFlagEmoji(countryCode || 'NG');
  const roleLabel                = ROLE_LABELS[user?.role] || 'Member';
  const displayName              = user?.firstname
    ? user.firstname
    : (user?.email?.split('@')[0] || 'Welcome');

  // Cycle greeting text
  useEffect(() => {
    if (phase !== 'welcome') return;
    const t = setInterval(() => setGreetIdx(i => (i + 1) % GREETINGS.length), 550);
    return () => clearInterval(t);
  }, [phase]);

  // Phase timeline
  useEffect(() => {
    const t1 = setTimeout(() => setPhase('welcome'), 1000);  // flag → welcome
    const t2 = setTimeout(() => setPhase('fading'),  3000);  // welcome → fading out
    const t3 = setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete();
      }
    }, 3500);  // call parent after fade

    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, []); // eslint-disable-line

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: phase === 'fading' ? 0 : 1 }}
      transition={{ duration: phase === 'fading' ? 0.5 : 0.3 }}
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center"
      style={{ background: 'linear-gradient(135deg, #0a1d2e 0%, #0f2942 60%, #1a4a7a 100%)' }}
    >
      {/* Pulse rings */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
        {[1, 2, 3].map(i => (
          <motion.div key={i}
            initial={{ scale: 0.3, opacity: 0.4 }}
            animate={{ scale: 3 + i * 0.4, opacity: 0 }}
            transition={{ duration: 2.5, delay: i * 0.5, repeat: Infinity, ease: 'easeOut' }}
            className="absolute w-32 h-32 rounded-full border border-gold-500/20"
          />
        ))}
      </div>

      {/* Logo */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="absolute top-8 flex items-center gap-3"
      >
        <div className="w-10 h-10 bg-gold-500 rounded-xl flex items-center justify-center font-display font-black text-navy-900 text-lg">A</div>
        <div>
          <div className="font-display font-bold text-white text-lg leading-none">AIRSP Partners</div>
          <div className="text-gold-500 text-[10px] tracking-widest uppercase">Pan-African Investment</div>
        </div>
      </motion.div>

      {/* Flag */}
      <motion.div
        initial={{ scale: 0, rotate: -15 }}
        animate={{
          scale:  phase === 'flag' ? 1 : 0.65,
          rotate: 0,
          y:      phase === 'flag' ? 0 : -50,
        }}
        transition={{ type: 'spring', stiffness: 160, damping: 14 }}
        className="select-none z-10"
        onClick={() => { if (phase === 'flag') setPhase('welcome'); }}
        style={{ cursor: phase === 'flag' ? 'pointer' : 'default' }}
      >
        <span className="text-[110px] leading-none drop-shadow-2xl">{flag}</span>
        {phase === 'flag' && (
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            className="text-center text-gold-500 text-sm font-semibold tracking-widest uppercase mt-2 animate-pulse"
          >
            Tap to continue
          </motion.p>
        )}
      </motion.div>

      {/* Welcome message */}
      <AnimatePresence>
        {phase === 'welcome' && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.45 }}
            className="text-center mt-4 px-8 z-10"
          >
            {/* Cycling greeting */}
            <AnimatePresence mode="wait">
              <motion.p
                key={greetIdx}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25 }}
                className="text-gold-500 text-sm font-semibold tracking-wide mb-3"
              >
                {GREETINGS[greetIdx]}
              </motion.p>
            </AnimatePresence>

            <h1 className="font-display text-4xl font-bold text-white mb-2">{displayName}</h1>

            <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-1.5 mb-4">
              <div className="w-2 h-2 bg-gold-500 rounded-full animate-pulse" />
              <span className="text-white text-sm font-medium">{roleLabel}</span>
            </div>

            <p className="text-gray-400 text-sm max-w-xs mx-auto">
              Loading your dashboard across all 54 African nations…
            </p>

            {/* Loading dots */}
            <div className="flex justify-center gap-2 mt-5">
              {[0, 1, 2].map(i => (
                <motion.div key={i}
                  animate={{ scale: [1, 1.5, 1], opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 0.8, delay: i * 0.2, repeat: Infinity }}
                  className="w-2 h-2 bg-gold-500 rounded-full"
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.35 }}
        transition={{ delay: 0.6 }}
        className="absolute bottom-8 text-gray-500 text-xs tracking-widest uppercase"
      >
        Empowering Africa's Industrial Future
      </motion.p>
    </motion.div>
  );
}