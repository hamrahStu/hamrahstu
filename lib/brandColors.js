/**
 * University descriptions arrive as HTML with their own inline text colours
 * (bright blue, orange, red). This swaps them for the HD Education palette at
 * display time; the stored data is not changed. Greys, black, white and
 * background highlights are left alone.
 */

const NAVY = '#072c50';
const RED = '#d62839';
const DARK_RED = '#b81d2f';

/** Returns [hue 0–360, saturation 0–1], or null for a format we don't know. */
function hueAndSaturation(value) {
  const v = value.trim().toLowerCase();
  if (v === 'red') return [0, 1];

  const hsl = v.match(/^hsl\(\s*([\d.]+)\s*,\s*([\d.]+)%/);
  if (hsl) return [Number(hsl[1]), Number(hsl[2]) / 100];

  let rgb = v.match(/^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/)?.slice(1).map(Number);
  const hex = v.match(/^#([0-9a-f]{6})\b/)?.[1];
  if (hex) rgb = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  if (!rgb) return null;

  const [r, g, b] = rgb.map((n) => n / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (!d) return [0, 0];
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, d / (1 - Math.abs(max + (max - d) - 1))];
}

function toBrand(value) {
  const hs = hueAndSaturation(value);
  if (!hs || hs[1] < 0.3) return value;
  const [hue] = hs;
  if (hue >= 190 && hue <= 270) return NAVY;
  if (hue >= 15 && hue <= 45) return RED;
  if (hue < 15 || hue > 340) return DARK_RED;
  return value;
}

export function brandColors(html) {
  if (!html) return html;
  return html.replace(/style="[^"]*"/g, (style) =>
    // the look-behind skips background-color and border-color
    style.replace(/(?<![-\w])(color\s*:\s*)([^;"]+)/g, (_, prop, value) => prop + toBrand(value))
  );
}
