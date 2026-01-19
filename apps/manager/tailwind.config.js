/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./App.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#0EA5E9", // Nexus Blue
        secondary: "#10B981", // Emerald Green
        danger: "#EF4444", // Critical Red
        warning: "#F59E0B", // Alert Orange
      },
    },
  },
  plugins: [],
};
