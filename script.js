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
    const more = element('p', { className: 'more', textContent: 'Read More →' });
    more.setAttribute('aria-hidden', 'true'); // the title is the link, stretched over the post
    return element('article', { className: 'post' },
        element('time', { textContent: date }),
        element('h4', {}, element('a', {
            href: /^https?:/.test(post.link) ? post.link : '#writing',
            target: '_blank',
            rel: 'noopener noreferrer',
            textContent: htmlToText(post.title)
        })),
        element('p', { textContent: previewText(post, after) }),
        more
    );
}

async function loadFeed({ source, container, name, url, after }) {
    const box = document.getElementById(container);
    try {
        const { items } = await fetchFeed(source);
        box.replaceChildren(...items.slice(0, 3).map((post) => postCard(post, after)));
    } catch (error) {
        console.error(`Failed to load ${name} posts:`, error);
        box.replaceChildren(element('p', { className: 'note' }, 'Unable to load posts. ',
            element('a', { href: url, target: '_blank', rel: 'noopener noreferrer', textContent: `Visit ${name} directly` })));
    }
}

// ============================================
// MENU (small screens)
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
// HEADER: current section, name once the headline has gone
// ============================================

function initHeader() {
    const top = document.querySelector('.top');
    const title = document.querySelector('h1');
    const links = [...document.querySelectorAll('.links a')];
    const sections = links.map((a) => document.querySelector(a.hash));

    function update() {
        top.classList.toggle('moved', scrollY > 8);
        top.classList.toggle('named', title.getBoundingClientRect().bottom < top.offsetHeight);

        let current = sections.findLastIndex((s) => s.getBoundingClientRect().top < innerHeight * 0.4);
        if (scrollY > 0 && scrollY >= document.documentElement.scrollHeight - innerHeight - 2) current = sections.length - 1;
        links.forEach((a, i) => {
            if (i === current) a.setAttribute('aria-current', 'true');
            else a.removeAttribute('aria-current');
        });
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
}

// ============================================
// SKYLINE: the sun follows New York time
// ============================================

function initSun() {
    const svg = document.querySelector('.skyline');
    const sun = svg.querySelector('.sun');
    const arc = document.querySelector('.arc');
    const format = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    });

    function place() {
        const parts = Object.fromEntries(format.formatToParts(new Date()).map((p) => [p.type, Number(p.value)]));
        const hours = parts.hour + parts.minute / 60;
        // Crosses once by day and once by night, 6 to 6
        const progress = ((hours + 18) % 12) / 12;

        // Small screens crop the drawing; keep the sun inside what is visible
        const { width, height } = svg.viewBox.baseVal;
        const scale = Math.max(svg.clientWidth / width, svg.clientHeight / height);
        const visible = svg.clientWidth / scale - 40;
        const x = (width - visible) / 2 + visible * progress;

        let from = 0, to = arc.getTotalLength(), point;
        for (let i = 0; i < 12; i++) {
            const mid = (from + to) / 2;
            point = arc.getPointAtLength(mid);
            if (point.x < x) from = mid; else to = mid;
        }
        sun.setAttribute('cx', point.x);
        sun.setAttribute('cy', point.y);
    }
    place();
    setInterval(place, 60000);
    addEventListener('resize', place);
}

// ============================================
// INIT
// ============================================

initMenu();
initHeader();
initSun();
FEEDS.forEach(loadFeed);

// Refresh expired feeds when the visitor comes back to the tab
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) FEEDS.filter((f) => !getCachedFeed(f.source)).forEach(loadFeed);
});
