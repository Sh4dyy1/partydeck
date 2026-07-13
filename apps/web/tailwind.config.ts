import type { Config } from 'tailwindcss';

/**
 * PartyDeck design tokens — dark premium theme.
 * Purple primary · Pink secondary · Blue accent · #090909 canvas.
 */
const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#090909',
        surface: 'rgba(255,255,255,0.04)',
        primary: {
          DEFAULT: '#a855f7',
          50: '#faf5ff',
          400: '#c084fc',
          500: '#a855f7',
          600: '#9333ea',
          700: '#7e22ce',
        },
        secondary: { DEFAULT: '#ec4899', 500: '#ec4899', 600: '#db2777' },
        accent: { DEFAULT: '#3b82f6', 500: '#3b82f6', 600: '#2563eb' },
      },
      borderRadius: {
        xl: '20px',
        '2xl': '24px',
        '3xl': '28px',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 60px -12px rgba(168,85,247,0.55)',
        'glow-pink': '0 0 60px -12px rgba(236,72,153,0.5)',
        card: '0 8px 40px -12px rgba(0,0,0,0.7)',
      },
      backgroundImage: {
        'grid-fade':
          'linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px)',
        'brand-gradient': 'linear-gradient(135deg, #a855f7 0%, #ec4899 50%, #3b82f6 100%)',
      },
      keyframes: {
        float: {
          '0%,100%': { transform: 'translateY(0) translateX(0)' },
          '50%': { transform: 'translateY(-24px) translateX(12px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' },
        },
        'pulse-slow': {
          '0%,100%': { opacity: '0.4' },
          '50%': { opacity: '0.9' },
        },
      },
      animation: {
        float: 'float 12s ease-in-out infinite',
        shimmer: 'shimmer 3s linear infinite',
        'pulse-slow': 'pulse-slow 6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
