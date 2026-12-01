/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#15231b',
        leaf: '#176b45',
        lime: '#d9f1a5',
        paper: '#f6f8f4',
        line: '#dce4da',
        amber: '#b96b18',
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans', 'system-ui', 'sans-serif'],
        display: ['Outfit', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 10px 35px rgba(23, 46, 34, 0.06)',
        float: '0 14px 30px rgba(23, 107, 69, 0.25)',
      },
    },
  },
  plugins: [],
};
