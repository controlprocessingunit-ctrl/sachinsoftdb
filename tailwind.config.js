/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './client/index.html',
    './client/src/**/*.{js,jsx}'
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#F4F5FF',
          100: '#EBE9FE',
          200: '#D9D6FE',
          500: '#673DE6',
          600: '#5025D1',
          700: '#3E1C96',
          900: '#1E1348',
          950: '#140C33'
        },
        mint: {
          500: '#00B090',
          600: '#008F74'
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace']
      }
    }
  },
  plugins: []
};
