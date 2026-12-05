/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        surface: {
          950: '#020617',
          900: '#0b1120',
          850: '#0f172a',
          800: '#1e293b',
        },
        accent: {
          primary: '#6366f1',
          glow: '#818cf8',
        },
      },
      boxShadow: {
        'linear-card': '0 0 0 1px rgba(148, 163, 184, 0.1), 0 16px 40px -16px rgba(2, 6, 23, 0.75)',
        'glow-indigo': '0 0 32px -8px rgba(99, 102, 241, 0.35)',
      },
    },
  },
  plugins: [],
};
