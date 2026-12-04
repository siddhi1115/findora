/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f2f6fb',
          100: '#e5ecf6',
          200: '#c8d6e9',
          300: '#9cb3cf',
          400: '#688bb2',
          500: '#466c97',
          600: '#35557d',
          700: '#2b4566',
          800: '#1b314d',
          900: '#10233d',
          950: '#071425',
        },
        aws: {
          50: '#fff9eb',
          100: '#ffefc7',
          200: '#ffdc8a',
          300: '#ffc44d',
          400: '#ffad1f',
          500: '#ff9900',
          600: '#e27c00',
          700: '#bb5902',
          800: '#984508',
          900: '#7c390b',
        },
        canvas: '#f5f7fb',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Segoe UI"', 'system-ui', 'sans-serif'],
        display: ['"Manrope"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 18px 50px -24px rgba(7, 20, 37, 0.20)',
        card: '0 1px 2px rgba(7,20,37,.04), 0 10px 30px -16px rgba(7,20,37,.18)',
        glow: '0 18px 40px -12px rgba(255, 153, 0, .45)',
      },
      backgroundImage: {
        'mesh-navy':
          'radial-gradient(ellipse at top right, rgba(255,153,0,.18), transparent 42%), radial-gradient(ellipse at bottom left, rgba(36,82,150,.5), transparent 55%)',
        'grid-light':
          'linear-gradient(rgba(255,255,255,.055) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.055) 1px, transparent 1px)',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        fadeUp: {
          from: { opacity: 0, transform: 'translateY(12px)' },
          to: { opacity: 1, transform: 'translateY(0)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: 0.55 },
          '50%': { opacity: 1 },
        },
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        shimmer: 'shimmer 2s linear infinite',
        fadeUp: 'fadeUp .45s ease-out both',
        pulseSoft: 'pulseSoft 3s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
