/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        condensed: ['"Big Shoulders Display"', '"Plus Jakarta Sans"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace']
      },
      colors: {
        msa: {
          obsidian: '#0B0714',
          surface: '#140D24',
          elevated: '#1E1435',
          plum: '#6C0E67',
          magenta: '#E5137E',
          coral: '#F3767B',
          gold: '#F7A600',
          goldLight: '#FDE047',
          forest: '#0F5A02',
          blue: '#2563EB'
        }
      }
    }
  },
  plugins: []
};
