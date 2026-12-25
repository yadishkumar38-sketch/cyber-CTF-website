/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        cyber: {
          neon: '#00FF88',
          'neon-dim': '#00CC6A',
          cyan: '#00F0FF',
          'cyan-dim': '#00B8C8',
          pink: '#FF007F',
          purple: '#8B5CF6',
          yellow: '#FACC15',
          red: '#EF4444',
          blue: '#3B82F6',
          bg: '#060913',
          card: '#0B1120',
          elevated: '#111827',
          border: '#1F293D',
          hover: '#18233C',
          muted: '#64748B'
        }
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', '"Fira Code"', 'Consolas', 'monospace'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'neon-glow': '0 0 15px rgba(0, 255, 136, 0.35), 0 0 30px rgba(0, 255, 136, 0.15)',
        'cyan-glow': '0 0 15px rgba(0, 240, 255, 0.35), 0 0 30px rgba(0, 240, 255, 0.15)',
        'pink-glow': '0 0 15px rgba(255, 0, 127, 0.35), 0 0 30px rgba(255, 0, 127, 0.15)',
        'cyber-card': '0 4px 20px -2px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(31, 41, 61, 0.8)',
      },
      backgroundImage: {
        'cyber-grid': "radial-gradient(rgba(0, 240, 255, 0.08) 1px, transparent 1px)",
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'scanline': 'scanline 8s linear infinite',
      },
      keyframes: {
        scanline: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(1000%)' },
        }
      }
    },
  },
  plugins: [],
}
