import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: "#1B2A4A",
        gold: "#B8863B",
      },
      minHeight: {
        page: "calc(100vh - 3.5rem)",
      },  
    },
  },
  plugins: [],
};

export default config;