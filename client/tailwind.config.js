/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: "class",
  theme: { extend: { colors: { brand: "#2563EB", ink: "#0F172A", amber: "#F59E0B" } } },
  plugins: []
};
