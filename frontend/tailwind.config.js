/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#F8F6F1',
        beige: '#E8DFD2',
        charcoal: '#252525',
        gold: '#A88B62',
        'gold-dark': '#8E744F',
        'dark-charcoal': '#292723',
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 24px -4px rgba(37, 37, 37, 0.06)',
        card: '0 2px 12px -2px rgba(37, 37, 37, 0.05)',
        elevated: '0 12px 36px -8px rgba(37, 37, 37, 0.12)',
      },
    },
  },
  plugins: [],
};
