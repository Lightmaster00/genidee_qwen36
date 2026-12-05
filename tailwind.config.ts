import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f4ff',
          100: '#e0e9ff',
          200: '#c7d7fe',
          300: '#a8bbfd',
          400: '#8198fb',
          500: '#6175f9',
          600: '#4c57e9',
          700: '#4145d1',
          800: '#3939a8',
          900: '#353987',
          950: '#1e2357',
        },
        status: {
          validated: '#10b981',
          ai: '#6366f1',
          pending: '#f59e0b',
          risk: '#ef4444',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
