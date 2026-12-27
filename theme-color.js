// ============================================
// THEME: dark mode + site color picker
// ============================================
// Shared by index.html and places.html. Loaded synchronously in <head> so a
// saved theme and color apply before first paint (no flash).
//
// Grey is the default for everyone: the device's own dark setting is ignored on
// purpose, and only a choice saved with the switch shows the black version.
//
// The picked color does two things: it becomes the accent, and it lightly
// tints the metal finish. Surface and text tokens
// in style.css have a fixed OKLCH lightness and only take the hue and a capped
// chroma from here, so text contrast holds whatever is chosen. With nothing
// saved, none of these properties are set and the metal is neutral grey.

const THEME_KEY = 'theme';
const THEME_COLOR_KEY = 'themeColor';
const DEFAULT_ACCENT = '#f26105';

const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch {} },
    remove(key) { try { localStorage.removeItem(key); } catch {} }
};

function hexToOklch(hex) {
    const n = parseInt(hex.slice(1), 16);
    const [r, g, b] = [n >> 16 & 255, n >> 8 & 255, n & 255].map((v) => {
        v /= 255;
        return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    return [L, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360];
}

function applyThemeColor(hex) {
    const root = document.documentElement.style;
    if (!/^#[0-9a-f]{6}$/i.test(hex || '')) {
        ['--tint-h', '--tint-c', '--accent', '--go', '--on-go'].forEach((v) => root.removeProperty(v));
        return;
    }
    const [l, c, h] = hexToOklch(hex);
    const hue = h.toFixed(1), chroma = c.toFixed(3);
    root.setProperty('--tint-h', hue);
    root.setProperty('--tint-c', Math.min(c * 0.18, 0.024).toFixed(4));
    root.setProperty('--accent', `oklch(${Math.min(Math.max(l, 0.4), 0.85).toFixed(3)} ${chroma} ${hue})`);
    // The filled key: keep its face clearly light or clearly dark so the label always reads
    const dark = l < 0.62;
    root.setProperty('--go', `oklch(${(dark ? Math.min(Math.max(l, 0.3), 0.53) : Math.min(Math.max(l, 0.67), 0.88)).toFixed(3)} ${chroma} ${hue})`);
    root.setProperty('--on-go', dark ? '#fff' : '#190d05');
}

const isDarkTheme = () => document.documentElement.classList.contains('dark');

function applyTheme(dark) {
    document.documentElement.classList.toggle('dark', dark);
    document.getElementById('darkModeToggle')?.setAttribute('aria-checked', String(dark));
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#1e1f20' : '#cbcbcb');
    // Colors the blank canvas shown before the stylesheet arrives
    document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', dark ? 'dark' : 'light');
    document.dispatchEvent(new CustomEvent('themechange'));
}

document.documentElement.classList.add('js');
applyTheme(store.get(THEME_KEY) === 'dark');
applyThemeColor(store.get(THEME_COLOR_KEY));

function initThemeControls() {
    const toggle = document.getElementById('darkModeToggle');
    toggle?.setAttribute('aria-checked', String(isDarkTheme()));
    toggle?.addEventListener('click', () => {
        applyTheme(!isDarkTheme());
        store.set(THEME_KEY, isDarkTheme() ? 'dark' : 'light');
    });

    const input = document.getElementById('colorPicker');
    const reset = document.getElementById('colorReset');
    if (!input) return;

    const saved = store.get(THEME_COLOR_KEY);
    input.value = saved || DEFAULT_ACCENT;
    reset.hidden = !saved;

    input.addEventListener('input', () => {
        applyThemeColor(input.value);
        store.set(THEME_COLOR_KEY, input.value);
        reset.hidden = false;
    });
    reset.addEventListener('click', () => {
        applyThemeColor(null);
        store.remove(THEME_COLOR_KEY);
        input.value = DEFAULT_ACCENT;
        reset.hidden = true;
        input.focus();
    });
}

document.addEventListener('DOMContentLoaded', initThemeControls);
