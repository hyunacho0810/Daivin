/** @type {import('tailwindcss').Config} */

export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      colors: {
        // Brand
        brand: {
          primary: '#004CFF',
          secondary: '#009EFF',
          accent: '#49BEA1',
        },

        // Semantic
        success: { DEFAULT: '#22C55E', light: '#D7FADB' },
        warning: { DEFAULT: '#FCD34D', light: '#FFF3CD' },
        error: { DEFAULT: '#E74C3C', light: '#FEE5E5' },
        info: { DEFAULT: '#004CFF', light: '#DCF2FF' },

        // Neutral (Figma ‘Neutral Colors’)
        neutral: {
          900: '#212529',
          700: '#464B4F',
          500: '#707479',
          300: '#E9EDF1',
          100: '#F8F9FA',
        },

        black: '#000000',
        white: '#FFFFFF',
        transparent: 'rgba(255, 255, 255, 0)',
        'report-bg': '#F8F9FF',
      },
    },
  },
  plugins: [],
};
