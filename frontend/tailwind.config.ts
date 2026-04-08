import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // ── Paleta Oficial Vale S.A. ───────────────────────────────────────
        vale: {
          teal:   '#007E7A',   // Verde-Vale  (Pantone 328) — ação primária
          gold:   '#ECB11F',   // Amarelo-Vale (Pantone 124) — destaques
          gray:   '#919191',   // Cinza-Vale  (Cool Gray 9) — neutros
        },
        brand: {
          green:  '#007E7A',   // Verde-Vale como primário do sistema
          teal:   '#007E7A',   // alias legacy
          gold:   '#ECB11F',   // Amarelo-Vale
          slate:  '#475569',
          navy:   '#0C2B54',
          dark:   '#022C24',
        },
        // ── Superfícies iOS ───────────────────────────────────────────────
        ios: {
          gray1:  '#F2F2F7',
          gray2:  '#E5E5EA',
          gray3:  '#C7C7CC',
          gray4:  '#8E8E93',
          blue:   '#007AFF',
          green:  '#34C759',
          orange: '#FF9500',
          red:    '#FF3B30',
        },
        surface: {
          DEFAULT:   '#FFFFFF',
          secondary: '#F2F2F7',
          tertiary:  '#F8FAFC',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      borderRadius: {
        'ios': '10px',
        '2.5xl': '20px',
        '3.5xl': '28px',
      },
      boxShadow: {
        'card': '0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.04)',
        'card-hover': '0 4px 12px rgba(0,0,0,0.08)',
        'modal': '0 20px 60px rgba(0,0,0,0.15)',
      },
    },
  },
  plugins: [],
};

export default config;
