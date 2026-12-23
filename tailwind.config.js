/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        space: {
          950: '#02040a',
          900: '#050816',
          800: '#0b1124',
        },
        cosmos: {
          cyan: '#38bdf8',
          amber: '#f59e0b',
          indigo: '#818cf8',
        },
      },
    },
  },
  plugins: [],
};
