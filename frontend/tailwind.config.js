/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy:   { 900:'#0a1d2e', 800:'#0f2942', 700:'#1a4a7a', 600:'#2563a8', 500:'#3b82c4' },
        gold:   { 500:'#f5c518', 400:'#fdd835', 300:'#ffee58' },
        earth:  { 700:'#92400e', 600:'#b45309', 500:'#d97706' },
        forest: { 700:'#166534', 600:'#16a34a', 500:'#22c55e' },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        body:    ['"DM Sans"', 'system-ui', 'sans-serif'],
        mono:    ['"JetBrains Mono"', 'monospace'],
      },
      backgroundImage: {
        'africa-pattern': "url('/patterns/africa-outline.svg')",
        'gold-gradient':  'linear-gradient(135deg, #f5c518 0%, #fdd835 50%, #d97706 100%)',
        'navy-gradient':  'linear-gradient(135deg, #0a1d2e 0%, #1a4a7a 100%)',
      },
      animation: {
        'fade-up':   'fadeUp 0.6s ease-out forwards',
        'fade-in':   'fadeIn 0.4s ease-out forwards',
        'pulse-slow':'pulse 3s ease-in-out infinite',
        'float':     'float 6s ease-in-out infinite',
      },
      keyframes: {
        fadeUp:  { '0%': { opacity:0, transform:'translateY(24px)' }, '100%': { opacity:1, transform:'translateY(0)' } },
        fadeIn:  { '0%': { opacity:0 }, '100%': { opacity:1 } },
        float:   { '0%,100%': { transform:'translateY(0)' }, '50%': { transform:'translateY(-12px)' } },
      },
    },
  },
  plugins: [],
};
