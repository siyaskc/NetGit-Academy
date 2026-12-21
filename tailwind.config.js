/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './apps/web/src/**/*.{js,ts,jsx,tsx}',
    './packages/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        ng: {
          bg: '#0E0E12',
          surface: '#14141B',
          elevated: '#1B1B24',
          violet: '#7C3AED',
          violetLight: '#8B5CF6',
          text: '#F4F4F5',
          muted: '#A1A1AA',
          green: '#10B981',
          amber: '#F59E0B',
          red: '#EF4444',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"Fira Code"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
    },
  },
  plugins: [],
};
