/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './public/**/*.html',
    './public/**/*.js',
  ],
  theme: {
    extend: {
      colors: {
        primary:   '#4A6FA5',
        accent:    '#6B8EB5',
        soft:      '#B8C9E0',
        gold:      '#d4af37',
        secondary: '#0a3728',
      },
      fontFamily: {
        script: ['"Great Vibes"', 'cursive'],
        serif:  ['"Cormorant Garamond"', 'serif'],
        sans:   ['"Montserrat"', 'sans-serif'],
      },
      animation: {
        'spin-slow': 'spin 8s linear infinite',
        'fade-up':   'fadeUp 0.8s ease-out forwards',
        'fade-in':   'fadeIn 1s ease-out forwards',
      },
      keyframes: {
        fadeUp: {
          '0%':   { opacity: '0', transform: 'translateY(30px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
