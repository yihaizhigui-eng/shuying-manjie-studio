/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // 主题变量已在 globals.css 中通过 @theme inline 定义
    },
  },
  plugins: [],
  experimental: {
    optimizeUniversalDefaults: true,
  },
};
