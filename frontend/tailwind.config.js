/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        role: {
          admin: {
            primary: '#0a0a0a',
            accent: '#171717',
            hover: '#262626',
          },
          analista: {
            primary: '#374151',
            accent: '#4b5563',
            hover: '#6b7280',
          },
          asesor: {
            primary: '#1e40af',
            accent: '#2563eb',
            hover: '#3b82f6',
          },
          cliente: {
            primary: '#f8fafc',
            accent: '#e2e8f0',
            hover: '#cbd5e1',
          },
        },
      },
    },
  },
  plugins: [],
};
