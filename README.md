# Luke Sanabria - Personal Website

A modern, professional personal website showcasing projects, writing, and professional interests. Built with clean, maintainable code and optimized for performance.

## Features

- **Hardware Design**: Reads as machined grey aluminium: modules, flush keys, small displays, a turning disc
- **Dark Mode**: Black version of the same hardware, only when chosen with the switch; grey is the default on every device
- **Color Picker**: Sets the accent and lightly tints the metal; text contrast stays fixed
- **RSS Integration**: Automatically fetches and displays latest posts from Fantasy Futbol and Today in Menswear
- **Responsive**: Mobile-first design that works beautifully on all devices
- **Performance Optimized**: Fast Time to Interactive (< 2 seconds)
- **SEO Optimized**: Proper meta tags, Open Graph, and Schema.org markup
- **Accessible**: WCAG AA compliant with keyboard navigation support

## Tech Stack

- **HTML5**: Semantic elements for better accessibility and SEO
- **CSS**: One hand-written stylesheet, no build step
- **Geist and Geist Pixel**: Self-hosted fonts, SIL Open Font License
- **Vanilla JavaScript**: No frameworks, keeping it simple and performant
- **Vercel Function** (`api/feed.js`): Fetches and parses the RSS feeds server-side

## Project Structure

```
lukesanabria-website/
├── index.html          # Home page
├── places.html/.js     # Places map
├── style.css           # All styles; tokens at the top
├── theme-color.js      # Dark mode and color picker (loads first, both pages)
├── script.js           # Feeds, menu, section position, clock
├── api/feed.js         # Vercel function for the newsletter feeds
├── assets/             # Fonts and metal grain texture
├── og-image.jpg, favicon.*, icon-*.png, apple-touch-icon.png, site.webmanifest
├── robots.txt, sitemap.xml
└── .gitignore          # Git ignore rules
```

## Key Sections

### Hero & About
Personal introduction with social links and professional background.

### Projects
- **Fantasy Futbol**: A fantasy soccer mobile game (in App Store final review)
- **Today in Menswear**: A menswear newsletter with multi-platform distribution

### Writing
Displays the 3 most recent posts from both newsletters using RSS feeds:
- Fantasy Futbol: https://fantasyfutbol.substack.com/feed
- Today in Menswear: https://rss.beehiiv.com/feeds/wWbdOQdMnB.xml

### Skills & Interests
Professional interests, personal hobbies, and technology stack.

### Places
A hidden page (linked quietly from the footer) showing a map of every place I've actually visited, built with Apple MapKit JS. Sourced from a personal Notion database and synced manually:

```bash
node --env-file=.env scripts/sync-places.js
```

This queries Notion, writes `places.json`, and needs `NOTION_API_KEY` set (see `.env.example`) — create an internal integration at [notion.so/my-integrations](https://www.notion.so/my-integrations) and share the source Notion page with it. Run this whenever the Notion database changes, then commit `places.json`.

The MapKit JS auth token in `places.js` is long-lived and regenerated occasionally with:

```bash
node scripts/generate-mapkit-token.js <path-to-AuthKey.p8> <KEY_ID> <TEAM_ID>
```

## Local Development

1. **Clone the repository**
   ```bash
   git clone https://github.com/lukesanabria/lukesanabria-website.git
   cd lukesanabria-website
   ```

2. **Open in browser**
   ```bash
   # Static files only: the newsletter feeds need `vercel dev`
   npx serve -l 8000
   ```

3. **Visit** `http://localhost:8000` in your browser

## Deployment

### Vercel (Recommended)

1. **Install Vercel CLI** (optional)
   ```bash
   npm install -g vercel
   ```

2. **Deploy via GitHub** (recommended)
   - Push your code to GitHub
   - Visit https://vercel.com
   - Import your GitHub repository
   - Vercel will automatically deploy

3. **Deploy via CLI**
   ```bash
   vercel
   ```

4. **Configuration**
   Vercel will automatically detect this as a static site. No configuration needed!

### Netlify

1. **Deploy via GitHub**
   - Push your code to GitHub
   - Visit https://netlify.com
   - Connect your GitHub repository
   - Deploy automatically

2. **Deploy via drag-and-drop**
   - Visit https://app.netlify.com/drop
   - Drag your project folder
   - Done!

### GitHub Pages

1. **Enable GitHub Pages**
   - Go to repository Settings > Pages
   - Select branch (main) and folder (root)
   - Save

2. **Access your site**
   - Visit `https://lukesanabria.github.io/lukesanabria-website`

## Environment Variables

The deployed site itself needs no environment variables or API keys — all external services are accessed via public APIs:
- Apple MapKit JS (auth token is embedded in `places.js`, domain-restricted rather than secret — see "Places" above)

The Notion sync script (`scripts/sync-places.js`) is run locally, not deployed, and needs `NOTION_API_KEY` in a gitignored `.env` file (see `.env.example`).

## RSS Feed Caching

The site implements sessionStorage caching for RSS feeds:
- **Cache Duration**: 1 hour
- **Benefits**: Reduces API calls and improves performance
- **Automatic**: Clears on browser close or after expiration

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)
- Mobile browsers (iOS Safari, Chrome Mobile)

## Performance Optimizations

- RSS feed caching with sessionStorage
- Minimal external dependencies
- Optimized animations with CSS transforms

## Accessibility Features

- Semantic HTML5 elements
- ARIA labels on interactive elements
- Keyboard navigation support
- Sufficient color contrast (WCAG AA)
- Focus indicators on all interactive elements
- Reduced motion support for users with vestibular disorders

## SEO Features

- Meta tags (title, description, keywords)
- Open Graph tags for social sharing
- Twitter Card tags
- Schema.org Person and Organization markup
- Semantic HTML structure
- Alt text on images (when added)

## Future Enhancements

- [ ] Implement contact form with Formspree integration
- [ ] Add blog section for personal writing
- [ ] Implement image optimization (WebP)
- [ ] Add analytics (privacy-friendly option like Plausible)
- [ ] Add RSS feed for personal blog posts
- [ ] Implement newsletter subscription forms inline

## License

© 2026 Luke Sanabria. All rights reserved.

## Contact

- Email: hello@lukesanabria.com
- LinkedIn: https://www.linkedin.com/in/lukesanabria/
- GitHub: https://github.com/lukesanabria

---

Built with ❤️ using HTML, CSS, and Vanilla JavaScript.
