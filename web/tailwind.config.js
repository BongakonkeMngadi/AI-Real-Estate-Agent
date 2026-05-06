export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        mono: ['JetBrains Mono', 'Iosevka', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        ink: '#060606',
        gold: '#f5b942',
        ember: '#ff6b2b',
      },
      boxShadow: {
        glow: '0 0 60px rgba(245, 185, 66, 0.18)',
      },
    },
  },
  plugins: [],
};
