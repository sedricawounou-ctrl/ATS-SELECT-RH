/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
    './lib/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Charte graphique ATS Select RH (voir docs/03-design.md)
        primaire: '#1E3A8A',      // bleu marine profond
        secondaire: '#64748B',    // gris ardoise
        succes: '#15803D',        // vert professionnel
        attention: '#B91C1C',     // rouge sobre
        information: '#D97706',   // orange doux
        'fond-secondaire': '#F8FAFC', // gris très clair
        'texte-principal': '#0F172A',  // noir très foncé
        'texte-secondaire': '#64748B', // gris ardoise
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '8px': '8px',
        '6px': '6px',
        '4px': '4px',
      },
    },
  },
  plugins: [],
};
