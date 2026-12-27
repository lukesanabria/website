// Config for the prebuilt tailwind.css. After changing any class in the HTML or JS, run from the repo root:
//   npx tailwindcss@3.4.17 -c scripts/tailwind/tailwind.config.js -i scripts/tailwind/input.css -o tailwind.css
module.exports = {
    content: {
        relative: true,
        files: ['../../*.html', '../../*.js']
    },
    darkMode: 'class',
    theme: {
        extend: {
            colors: {
                ivory: 'rgb(var(--ivory) / <alpha-value>)',
                charcoal: 'rgb(var(--charcoal) / <alpha-value>)',
                'warm-gray': 'rgb(var(--warm-gray) / <alpha-value>)',
                'ff-green': '#39FF14'
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif']
            }
        }
    }
};
