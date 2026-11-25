/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: {
          base: '#0B0D12',
          sidebar: '#11141C',
          card: '#171B25',
          elevated: '#1D2230',
        },
        border: {
          subtle: '#292F3D',
          strong: '#363E52',
        },
        accent: {
          primary: '#8B7CFF',
          primaryHover: '#7C6AF6',
          secondary: '#5B8CFF',
          secondaryHover: '#4A7BF2',
        },
        status: {
          success: '#22C55E',
          warning: '#F59E0B',
          danger: '#EF4444',
          info: '#5B8CFF',
        },
        text: {
          primary: '#F5F6FA',
          muted: '#9299AA',
          subtle: '#687083',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        card: '0 8px 30px rgba(0, 0, 0, 0.35)',
        glow: '0 0 0 1px rgba(139, 124, 255, 0.35), 0 8px 24px rgba(139, 124, 255, 0.14)',
      },
    },
  },
  plugins: [],
};
