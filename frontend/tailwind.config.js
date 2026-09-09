/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        app: {
          bg: "var(--bg-app)",
          surface: "var(--bg-surface)",
          muted: "var(--bg-muted)",
          subtle: "var(--bg-subtle)"
        },
        text: {
          primary: "var(--text-primary)",
          secondary: "var(--text-secondary)",
          muted: "var(--text-muted)"
        },
        border: {
          soft: "var(--border-soft)",
          strong: "var(--border-strong)"
        },
        lab: {
          primary: "var(--primary)",
          primarySoft: "var(--primary-soft)",
          gpio: "var(--gpio)",
          gpioSoft: "var(--gpio-soft)",
          adc: "var(--adc)",
          adcSoft: "var(--adc-soft)",
          pwm: "var(--pwm)",
          pwmSoft: "var(--pwm-soft)",
          success: "var(--success)",
          successSoft: "var(--success-soft)",
          warning: "var(--warning)",
          warningSoft: "var(--warning-soft)",
          danger: "var(--danger)",
          dangerSoft: "var(--danger-soft)",
          info: "var(--info)",
          infoSoft: "var(--info-soft)",
          codeBg: "var(--code-bg)",
          codeText: "var(--code-text)"
        }
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        code: ["JetBrains Mono", "Fira Code", "Consolas", "monospace"]
      },
      boxShadow: {
        soft: "0 8px 24px rgba(15, 23, 42, 0.06)"
      }
    }
  },
  plugins: []
};
