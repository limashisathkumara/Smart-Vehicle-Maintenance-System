/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans:    ['"DM Sans"', 'sans-serif'],
        display: ['"Clash Display"', '"DM Sans"', 'sans-serif'],
        mono:    ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        brand: {
          50:'#f0f9ff',100:'#e0f2fe',200:'#bae6fd',300:'#7dd3fc',
          400:'#38bdf8',500:'#0ea5e9',600:'#0284c7',700:'#0369a1',
          800:'#075985',900:'#0c4a6e',950:'#082f49',
        },
      },
      animation: {
        'fade-up':    'fadeUp 0.4s ease-out',
        'fade-in':    'fadeIn 0.3s ease-out',
        'scale-in':   'scaleIn 0.25s ease-out',
        'slide-in':   'slideIn 0.3s cubic-bezier(0.4,0,0.2,1)',
        'bounce-in':  'bounceIn 0.55s cubic-bezier(.36,.07,.19,.97) both',
        'shimmer':    'shimmer 1.6s infinite',
      },
      keyframes: {
        fadeUp:   { from:{ opacity:'0', transform:'translateY(16px)' }, to:{ opacity:'1', transform:'translateY(0)' } },
        fadeIn:   { from:{ opacity:'0' }, to:{ opacity:'1' } },
        scaleIn:  { from:{ opacity:'0', transform:'scale(0.95)' }, to:{ opacity:'1', transform:'scale(1)' } },
        slideIn:  { from:{ transform:'translateX(-100%)' }, to:{ transform:'translateX(0)' } },
        bounceIn: { '0%':{ transform:'scale(0.3)',opacity:'0' }, '50%':{ transform:'scale(1.08)',opacity:'1' }, '70%':{ transform:'scale(0.95)' }, '100%':{ transform:'scale(1)' } },
        shimmer:  { '0%':{ backgroundPosition:'-200% 0' }, '100%':{ backgroundPosition:'200% 0' } },
      },
    },
  },
  plugins: [],
};
