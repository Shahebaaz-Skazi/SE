/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: 'var(--color-primary)',
          hover: 'var(--color-primary-hover)',
          soft: 'var(--color-primary-soft)',
          glow: 'var(--color-theme-glow)',
        },
        theme: {
          bg: '#f8fafc',
          card: 'rgba(255, 255, 255, 0.45)',
          border: 'rgba(255, 255, 255, 0.8)',
          accent: 'var(--color-primary)',
          muted: 'var(--color-text-muted)',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', '-apple-system', 'BlinkMacSystemFont', 'Inter', 'sans-serif'],
      },
      backdropBlur: {
        xs: '2px',
        '2xl': '24px',
        '3xl': '32px',
      },
      boxShadow: {
        'glass': 'inset 0 1px 1.5px 0 rgba(255, 255, 255, 0.95), 0 10px 32px 0 rgba(15, 23, 42, 0.05)',
        'glass-hover': 'inset 0 1px 2px 0 rgba(255, 255, 255, 1), 0 16px 44px 0 rgba(15, 23, 42, 0.08)',
        'glass-pill': 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.9), 0 4px 16px rgba(15, 23, 42, 0.04)',
      },
      borderRadius: {
        'xl': '1rem',
        '2xl': '1.25rem',
        '3xl': '1.5rem',
      },
      animation: {
        'shimmer': 'shimmer 4s linear infinite',
        'fadeInUp': 'fadeInUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) both',
      },
    },
  },
  plugins: [],
}
