/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#15211b', moss: '#2f5d46', sage: '#e9f0ea', cream: '#f7f8f5',
        lime: '#c9f27c', orange: '#ed7846', line: '#e3e8e2'
      },
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
      boxShadow: { card: '0 1px 2px rgba(21,33,27,.03), 0 8px 30px rgba(21,33,27,.04)' }
    }
  }, plugins: []
}
