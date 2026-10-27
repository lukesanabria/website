// Vercel serverless function: fetches a newsletter RSS feed server-side and returns JSON.
// Usage: GET /api/feed?source=ff | tim
// Replaces the rss2json proxy, which started serving a Cloudflare challenge to browser fetches.
// Response shape mirrors rss2json ({ status, items: [{ title, link, pubDate, description, content }] })
// so script.js didn't need to change how it reads posts.

const FEEDS = {
    ff: 'https://fantasyfutbol.substack.com/feed',
    tim: 'https://rss.beehiiv.com/feeds/wWbdOQdMnB.xml'
};

const MAX_ITEMS = 10;

function decodeEntities(text) {
    return text
        .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
        .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&');
}

// Returns the text of the first <tag>…</tag> in xml, unwrapping CDATA when present.
function getTag(xml, tag) {
    const match = xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`));
    if (!match) return '';
    const value = match[1].trim();
    const cdata = value.match(/^<!\[CDATA\[([\s\S]*?)\]\]>$/);
    return cdata ? cdata[1] : decodeEntities(value);
}

function parseItems(xml) {
    const items = xml.match(/<item[\s>][\s\S]*?<\/item>/g) || [];
    return items.slice(0, MAX_ITEMS).map(item => ({
        title: getTag(item, 'title'),
        link: getTag(item, 'link'),
        pubDate: getTag(item, 'pubDate'),
        description: getTag(item, 'description'),
        content: getTag(item, 'content:encoded')
    }));
}

module.exports = async (req, res) => {
    const feedUrl = FEEDS[req.query.source];
    if (!feedUrl) {
        res.status(400).json({ status: 'error', message: 'Unknown feed source' });
        return;
    }

    try {
        const response = await fetch(feedUrl, {
            headers: { 'User-Agent': 'lukesanabria.com feed reader' }
        });
        if (!response.ok) throw new Error(`Upstream responded ${response.status}`);

        const items = parseItems(await response.text());
        if (items.length === 0) throw new Error('No items found in feed');

        // Cache at Vercel's edge for an hour, serve stale for a day while revalidating
        res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
        res.status(200).json({ status: 'ok', items });
    } catch (error) {
        console.error(`Error fetching ${req.query.source} feed:`, error);
        res.status(502).json({ status: 'error', message: 'Failed to fetch feed' });
    }
};
