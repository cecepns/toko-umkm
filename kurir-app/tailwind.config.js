/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#ecfdf3',
          100: '#d1fae2',
          200: '#a7f3c9',
          300: '#6ee7a9',
          400: '#34d384',
          500: '#10b968',
          600: '#008f46',
          700: '#00793a',
          800: '#046231',
          900: '#064e29',
          950: '#032d18',
        },
        gold: {
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
