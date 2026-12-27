// Theme and color picker live in theme-color.js, which loads first.

// ============================================
// NEWSLETTER FEEDS
// ============================================

const CACHE_DURATION = 60 * 60 * 1000; // 1 hour
const PREVIEW_LENGTH = 150;

// Fetched server-side by api/feed.js, keyed by source.
// `after`: start the preview after this word (skips the "Editor's Note" heading).
const FEEDS = [
    { source: 'ff', container: 'ff-posts', name: 'Fantasy Futbol', url: 'https://fantasyfutbol.substack.com/' },
    { source: 'tim', container: 'tim-posts', name: 'Today in Menswear', url: 'https://www.todayinmenswear.com/', after: 'Note' }
];

function getCachedFeed(source) {
    try {
        const { data, timestamp } = JSON.parse(sessionStorage.getItem(`${source}-feed`));
        return Date.now() - timestamp < CACHE_DURATION ? data : null;
    } catch {
        return null;
    }
}

async function fetchFeed(source) {
    const cached = getCachedFeed(source);
    if (cached) return cached;

    const response = await fetch(`/api/feed?source=${source}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (data.status !== 'ok') throw new Error('Feed returned an error status');

    try {
        sessionStorage.setItem(`${source}-feed`, JSON.stringify({ data, timestamp: Date.now() }));
    } catch {}
    return data;
}

// Plain text from feed HTML. Block boundaries become spaces so words from
// neighbouring paragraphs don't run together; inline tags don't add any.
function htmlToText(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('style, script').forEach((el) => el.remove());
    doc.querySelectorAll('p, div, h1, h2, h3, h4, h5, h6, li, ul, ol, br, hr, figure, blockquote, table, tr, td, th')
        .forEach((el) => { el.before(' '); el.after(' '); });
    return doc.body.textContent.replace(/\s+/g, ' ').trim();
}

function previewText(post, after) {
    // Skipping to a word needs the full body; otherwise the short description reads best
    let text = htmlToText((after ? post.content || post.description : post.description || post.content) || '');
    if (after) {
        const index = text.toLowerCase().indexOf(after.toLowerCase());
        if (index !== -1) text = text.slice(index + after.length).trim();
    }
    if (text.length <= PREVIEW_LENGTH) return text;
    // Cut at the last whole word
    const cut = text.slice(0, PREVIEW_LENGTH + 1);
    return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 1)).replace(/[\s,.;:–—-]+$/, '')}…`;
}

function element(tag, props = {}, ...children) {
    const el = Object.assign(document.createElement(tag), props);
    el.append(...children);
    return el;
}

function postCard(post, after) {
    const date = new Date(post.pubDate)
        .toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    const more = element('span', { textContent: 'Read More →' });
    more.setAttribute('aria-hidden', 'true'); // the title is the link, stretched over the card
    return element('article', { className: 'post' },
        element('p', { className: 'post-meta' }, element('time', { textContent: date }), more),
        element('h4', {}, element('a', {
            href: /^https?:/.test(post.link) ? post.link : '#writing',
            target: '_blank',
            rel: 'noopener noreferrer',
            textContent: htmlToText(post.title)
        })),
        element('p', { textContent: previewText(post, after) })
    );
}

async function loadFeed({ source, container, name, url, after }) {
    const box = document.getElementById(container);
    try {
        const { items } = await fetchFeed(source);
        box.replaceChildren(...items.slice(0, 3).map((post) => postCard(post, after)));
    } catch (error) {
        console.error(`Failed to load ${name} posts:`, error);
        box.replaceChildren(element('p', { className: 'posts-note' }, 'Unable to load posts. ',
            element('a', { href: url, target: '_blank', rel: 'noopener noreferrer', textContent: `Visit ${name} directly` })));
    }
}

// ============================================
// MENU KEY (small screens)
// ============================================

function initMenu() {
    const toggle = document.getElementById('menuToggle');
    const menu = document.getElementById('menu');
    // Closed menus are display: none, so their links can't take focus
    const setOpen = (open) => {
        menu.classList.toggle('open', open);
        toggle.setAttribute('aria-expanded', String(open));
    };

    toggle.addEventListener('click', () => setOpen(!menu.classList.contains('open')));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && menu.classList.contains('open')) {
            setOpen(false);
            toggle.focus();
        }
    });
}

// ============================================
// SECTION POSITION: nav key, disc and fader
// ============================================

function initPosition() {
    const root = document.documentElement;
    const disc = document.querySelector('.disc-face');
    const dialLinks = [...document.querySelectorAll('.dial-links a')];
    const links = [...document.querySelectorAll('.bar-menu a'), ...dialLinks];
    const sections = dialLinks.map((a) => document.querySelector(a.hash));
    let current = null;

    const turnTo = (index) => disc.style.setProperty('--turn', `${index < 0 ? -90 : dialLinks[index].dataset.angle}deg`);

    function update() {
        const max = root.scrollHeight - innerHeight;
        root.style.setProperty('--scroll', max > 0 ? Math.min(scrollY / max, 1).toFixed(4) : 0);

        let index = sections.findLastIndex((s) => s.getBoundingClientRect().top < innerHeight * 0.4);
        if (max > 0 && scrollY >= max - 2) index = sections.length - 1;
        if (index === current) return;
        current = index;
        links.forEach((a) => {
            if (index >= 0 && a.hash === `#${sections[index].id}`) a.setAttribute('aria-current', 'true');
            else a.removeAttribute('aria-current');
        });
        turnTo(index);
    }

    let queued = false;
    const queue = () => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => { queued = false; update(); });
    };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    update();

    dialLinks.forEach((a, i) => {
        ['pointerenter', 'focus'].forEach((type) => a.addEventListener(type, () => turnTo(i)));
        ['pointerleave', 'blur'].forEach((type) => a.addEventListener(type, () => turnTo(current)));
    });
}

// ============================================
// HERO DISPLAYS: New York time
// ============================================

function initClock() {
    const day = document.getElementById('lcdDay');
    const time = document.getElementById('lcdTime');
    const bar = document.getElementById('lcdBar');
    const sun = document.querySelector('.sun');
    const arc = document.querySelector('.arc');
    const format = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/New_York', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    });
    bar.append(...Array.from({ length: 12 }, () => document.createElement('i')));

    function tick() {
        const parts = Object.fromEntries(format.formatToParts(new Date()).map((p) => [p.type, p.value]));
        const hours = Number(parts.hour) + Number(parts.minute) / 60;
        day.textContent = parts.weekday;
        time.textContent = `${parts.hour}:${parts.minute}`;
        [...bar.children].forEach((el, i) => el.classList.toggle('on', i * 2 < hours));
        // The lamp crosses the skyline once by day and once by night
        const point = arc.getPointAtLength(arc.getTotalLength() * (((hours + 18) % 12) / 12));
        sun.setAttribute('cx', point.x);
        sun.setAttribute('cy', point.y);
    }
    tick();
    setInterval(tick, 10000);
}

// ============================================
// INIT
// ============================================

initMenu();
initPosition();
initClock();
FEEDS.forEach(loadFeed);

// Refresh expired feeds when the visitor comes back to the tab
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) FEEDS.filter((f) => !getCachedFeed(f.source)).forEach(loadFeed);
});
