/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(${name}) / <alpha-value>)`;

// Nabil, 2026-11-05: jewel tones on white. One gem per meaning.
const gem = {
  emerald: '#0E7A55', 'emerald-soft': '#E9F6F0',
  sapphire: '#1F4FB8', 'sapphire-soft': '#E8EEFB',
  amethyst: '#6B3FA0', 'amethyst-soft': '#F1EAF8',
  ruby: '#B3204A', 'ruby-soft': '#FBE9EE',
  topaz: '#A8661A', 'topaz-soft': '#FBF1E1',
  turquoise: '#0E7C86', 'turquoise-soft': '#E3F4F5',
  garnet: '#8C2A2A', 'garnet-soft': '#F7E8E6',
  onyx: '#4A5162', 'onyx-soft': '#EEF0F3',
};

export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        primary: {
          100: v('--color-primary-100'), 200: v('--color-primary-200'),
          300: v('--color-primary-300'), 400: v('--color-primary-400'),
          500: v('--color-primary-500'), 600: v('--color-primary-600'),
          700: v('--color-primary-700'), 800: v('--color-primary-800'),
          900: v('--color-primary-900'),
          light: v('--color-primary-400'),
          DEFAULT: v('--color-primary-500'),
        },
        secondary: {
          100: v('--color-secondary-100'), 500: v('--color-secondary-500'),
          900: v('--color-secondary-900'), DEFAULT: v('--color-secondary-500'),
        },
        neutral: {
          100: v('--color-neutral-100'), 500: v('--color-neutral-500'),
          900: v('--color-neutral-900'), DEFAULT: v('--color-neutral-500'),
        },
        success: v('--color-success'),
        warning: v('--color-warning'),
        danger: v('--color-danger'),
        ink: '#14161A',
        muted: '#5B6070',
        faint: '#6E7382',
        hairline: '#E7E7E7',
        raised: '#F7F6F3',
        gem,
        background: { light: '#FFFFFF', dark: '#FFFFFF', DEFAULT: '#FFFFFF' },
        surface: { light: '#FFFFFF', dark: '#FFFFFF' },
      },
      fontFamily: {
        display: ['Outfit', 'system-ui', 'sans-serif'],
        body: ['Outfit', 'system-ui', 'sans-serif'],
      },
      // Closed type scale (Quiet Precision): 13/14/16/18/22/24/32/62
      fontSize: {
        xs: ['13px', '18px'],
        sm: ['14px', '20px'],
        base: ['16px', '24px'],
        lg: ['18px', '26px'],
        xl: ['22px', '28px'],
        '2xl': ['24px', '30px'],
        '3xl': ['32px', '36px'],
        '4xl': ['32px', '36px'],
        hero: ['clamp(34px,4.4vw,62px)', '1.05'],
      },
      boxShadow: {
        'neo-dark': 'none',
        'neo-light': 'none',
        glass: 'none',
        aurora: 'none',
        lift: '0 1px 2px rgba(20,22,26,.04), 0 8px 24px rgba(20,22,26,.06)',
      },
      borderRadius: {
        DEFAULT: "0.375rem", lg: "0.5rem", xl: "0.75rem", '2xl': '1rem', '3xl': '1.25rem', full: "9999px",
      },
    },
  },
  plugins: [],
}
