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
        'gold-dark': '#8B704B',
        dark: '#292723',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', '"Times New Roman"', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 10px 30px -12px rgba(41, 39, 35, 0.08)',
        card: '0 4px 20px -6px rgba(41, 39, 35, 0.06)',
      },
    },
  },
  plugins: [],
};
