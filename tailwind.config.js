/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ff: {
          teal: '#1C6E75',
          tealDark: '#145359',
          tealSoft: '#E3F1F2',
          bg: '#F4F7F5',
          ink: '#172326',
          muted: '#5A6D70',
        },
        hbs: {
          blue: {
            DEFAULT: '#0B7BA7',
            deep: '#006185',
            light: '#E6F4F8',
          },
          teal: '#00A896',
          amber: '#F39200',
          slate: {
            dark: '#091D2E',
            DEFAULT: '#2C3E50',
            muted: '#4A5568',
          },
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        outfit: ['"Outfit"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sketch: ['"Fredoka"', '"Patrick Hand"', 'cursive', 'sans-serif'],
        hand: ['"Patrick Hand"', '"Fredoka"', 'cursive', 'sans-serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
