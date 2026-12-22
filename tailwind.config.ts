import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "SF Pro Text",
          "SF Pro Display",
          "Inter",
          "system-ui",
          "sans-serif",
        ],
        display: [
          "-apple-system",
          "BlinkMacSystemFont",
          "SF Pro Display",
          "Inter",
          "system-ui",
          "sans-serif",
        ],
      },
      letterSpacing: {
        "display-tight": "-0.03em",
        "subhead-tight": "-0.015em",
      },
      colors: {
        apple: {
          blue: "#007AFF",
          green: "#34C759",
          orange: "#FF9500",
          red: "#FF3B30",
          purple: "#AF52DE",
          indigo: "#5856D6",
          teal: "#30B0C7",
          yellow: "#FFCC00",
          canvas: {
            light: "#F5F5F7",
            dark: "#000000",
          },
          card: {
            light: "#FFFFFF",
            dark: "#1C1C1E",
            secondaryDark: "#2C2C2E",
            tertiaryDark: "#3A3A3C",
          },
          border: {
            light: "rgba(0, 0, 0, 0.08)",
            dark: "rgba(255, 255, 255, 0.12)",
          },
          subtle: {
            light: "#8E8E93",
            dark: "#98989D",
          },
        },
      },
      boxShadow: {
        "apple-sm": "0 1px 3px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.02)",
        "apple-md": "0 4px 14px rgba(0, 0, 0, 0.06), 0 1px 4px rgba(0, 0, 0, 0.04)",
        "apple-lg": "0 12px 32px rgba(0, 0, 0, 0.08), 0 2px 6px rgba(0, 0, 0, 0.04)",
        "apple-modal": "0 24px 60px rgba(0, 0, 0, 0.18), 0 4px 12px rgba(0, 0, 0, 0.08)",
        "hairline-light": "0 0 0 1px rgba(0, 0, 0, 0.07)",
        "hairline-dark": "0 0 0 1px rgba(255, 255, 255, 0.12)",
      },
      backdropBlur: {
        glass: "20px",
      },
    },
  },
  plugins: [],
};

export default config;

