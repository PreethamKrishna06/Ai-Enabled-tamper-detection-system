/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#f59e0b',
        secondary: '#60a5fa',
        danger: '#ef4444',
        warning: '#fbbf24',
        success: '#34d399',
        dark: {
          50: '#f9fafb',
          100: '#f3f4f6',
          200: '#e5e7eb',
          300: '#d1d5db',
          400: '#9ca3af',
          500: '#6b7280',
          600: '#4b5563',
          700: '#374151',
          800: '#1f2937',
          900: '#111827',
          950: '#030712'
        }
      },
      fontFamily: {
        mono: ['Share Tech Mono', 'monospace'],
        sans: ['Rajdhani', 'sans-serif'],
        display: ['Exo 2', 'sans-serif']
      }
    },
  },
  plugins: [],
}
