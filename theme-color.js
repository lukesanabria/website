// ============================================
// SITE COLOR PICKER
// ============================================
// Loaded synchronously in <head> so a saved color is applied before first
// paint (no flash of the default palette). The picked color supplies the
// hue; lightness is fixed per token so text stays readable whatever is chosen.

const THEME_COLOR_KEY = 'themeColor';

function hexToHsl(hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const l = (max + min) / 2;
    if (max === min) return [0, 0, l * 100];
    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h;
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    return [h * 60, s * 100, l * 100];
}

// Returns "r g b" so Tailwind's `rgb(var(--x) / <alpha-value>)` keeps working.
function hslToRgbTriplet(h, s, l) {
    s /= 100; l /= 100;
    const k = n => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
    return `${f(0)} ${f(8)} ${f(4)}`;
}

function applyThemeColor(hex) {
    const root = document.documentElement.style;
    if (!hex) {
        ['--ivory', '--charcoal', '--charcoal-deep', '--warm-gray'].forEach(v => root.removeProperty(v));
        return;
    }
    const [h, s] = hexToHsl(hex);
    root.setProperty('--ivory', hslToRgbTriplet(h, Math.min(s, 70), 95));
    root.setProperty('--charcoal', hslToRgbTriplet(h, Math.min(s, 40), 17));
    root.setProperty('--charcoal-deep', hslToRgbTriplet(h, Math.min(s, 40), 10));
    root.setProperty('--warm-gray', hslToRgbTriplet(h, Math.min(s, 15), 55));
}

function getSavedThemeColor() {
    try { return localStorage.getItem(THEME_COLOR_KEY); } catch { return null; }
}

applyThemeColor(getSavedThemeColor());

function initColorPicker() {
    const input = document.getElementById('colorPicker');
    const reset = document.getElementById('colorReset');
    if (!input) return;

    const saved = getSavedThemeColor();
    if (saved) input.value = saved;
    reset?.classList.toggle('hidden', !saved);

    input.addEventListener('input', () => {
        applyThemeColor(input.value);
        try { localStorage.setItem(THEME_COLOR_KEY, input.value); } catch {}
        reset?.classList.remove('hidden');
        document.dispatchEvent(new CustomEvent('themecolorchange'));
    });

    reset?.addEventListener('click', () => {
        applyThemeColor(null);
        try { localStorage.removeItem(THEME_COLOR_KEY); } catch {}
        input.value = '#2c2c2c';
        reset.classList.add('hidden');
        document.dispatchEvent(new CustomEvent('themecolorchange'));
    });
}

document.addEventListener('DOMContentLoaded', initColorPicker);
