/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        display: ['Cairo', 'Tajawal', 'sans-serif'],
        body: ['Tajawal', 'Cairo', 'sans-serif'],
      },
      colors: {
        emerald: {
          50: '#ecf8f3', 100: '#d0efe2', 200: '#a3dfc6', 300: '#6cc8a5', 400: '#38ab83',
          500: '#178f69', 600: '#0d7556', 700: '#0b5e47', 800: '#0b4b3a', 900: '#0a3d31', 950: '#052219',
        },
        gold: {
          50: '#fdf9ec', 100: '#f9efcb', 200: '#f2dc93', 300: '#e9c45a', 400: '#e0ad35', 500: '#c99222',
          600: '#a9711a', 700: '#875318', 800: '#70431a', 900: '#5f381a',
        },
        ivory: { 50: '#fffdf7', 100: '#fdf8ea', 200: '#f8efd6', 300: '#f0e2bd' },
        teal: {
          300: '#5fd0c9', 400: '#2fb9b3', 500: '#1a9d99', 600: '#147f7d', 700: '#136665',
        },
        rosy: { 200: '#fbcfe0', 300: '#f7a8c6', 400: '#f07aa8', 500: '#e4528a' },
      },
      boxShadow: {
        soft: '0 10px 30px -12px rgba(10, 61, 49, 0.35)',
        glow: '0 0 0 4px rgba(233, 196, 90, 0.35), 0 12px 30px -10px rgba(201, 146, 34, 0.6)',
      },
      borderRadius: { '4xl': '2rem' },
    },
  },
  plugins: [],
};
