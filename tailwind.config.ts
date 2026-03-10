import type { Config } from 'tailwindcss';

export default {
  content: ['./src/**/*.{html,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        pass: '#22c55e',
        warn: '#f59e0b',
        fail: '#ef4444',
        info: '#3b82f6',
      },
    },
  },
  plugins: [],
} satisfies Config;
