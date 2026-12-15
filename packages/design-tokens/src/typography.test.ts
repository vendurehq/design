import { describe, expect, test } from 'bun:test';
import { fontFamily, fontWeight } from './tokens/typography.ts';

const fontsCss = await Bun.file(new URL('./css/fonts.css', import.meta.url)).text();
const interCss = await Bun.file(
  Bun.resolveSync('@fontsource-variable/inter/index.css', import.meta.dir),
).text();

// Inter's hhea ascent and descent over its em, from the Fontsource files.
const INTER_ASCENT = 1984 / 2048;
const INTER_DESCENT = 494 / 2048;

const faces = [...fontsCss.matchAll(/@font-face\s*{([^}]*)}/g)]
  .map(([, body = '']) => {
    const get = (name: string) =>
      body.match(new RegExp(`(?:^|;)\\s*${name}:\\s*([^;]+);`))?.[1]?.replace(/\s+/g, ' ') ?? '';
    return {
      family: get('font-family'),
      weight: get('font-weight'),
      src: get('src'),
      sizeAdjust: Number.parseFloat(get('size-adjust')) / 100,
      ascent: Number.parseFloat(get('ascent-override')) / 100,
      descent: Number.parseFloat(get('descent-override')) / 100,
      lineGap: get('line-gap-override'),
      unicodeRange: get('unicode-range'),
    };
  })
  .filter((face) => face.family === '"Inter Fallback"');

function codePoints(range: string): Set<number> {
  const points = new Set<number>();
  for (const part of range.split(',')) {
    const [from = '', to = from] = part.trim().replace(/^U\+/i, '').split('-');
    for (let c = Number.parseInt(from, 16); c <= Number.parseInt(to, 16); c++) points.add(c);
  }
  return points;
}

describe('the Inter fallback', () => {
  test('comes after Inter and before the system font in every Inter stack', () => {
    for (const key of ['sans', 'heading', 'body'] as const) {
      expect(fontFamily[key].split(', ')).toEqual([
        '"Inter Variable"',
        '"Inter"',
        '"Inter Fallback"',
        'system-ui',
        'sans-serif',
      ]);
    }
  });

  test('has one face for each font weight token, bold cuts from 600', () => {
    expect(faces.map((face) => face.weight)).toEqual(Object.values(fontWeight));
    for (const face of faces) {
      const names = [...face.src.matchAll(/local\("([^"]+)"\)/g)].map(([, name]) => name ?? '');
      expect(names.length).toBeGreaterThan(0);
      for (const name of names) expect(/bold/i.test(name)).toBe(Number(face.weight) >= 600);
    }
  });

  test('lists no Arial for weight 500, which Arial has no cut for', () => {
    // This checks the lists only. What a browser draws when no 500 font is installed
    // is not tested here.
    const regular = ['Liberation Sans', 'LiberationSans', 'Arimo', 'NimbusSans-Regular'];
    const bold = [
      'Arial Bold',
      'Arial-BoldMT',
      'Liberation Sans Bold',
      'LiberationSans-Bold',
      'Arimo Bold',
      'Arimo-Bold',
      'Nimbus Sans Bold',
      'NimbusSans-Bold',
    ];
    const names = Object.fromEntries(
      faces.map((face) => [
        face.weight,
        [...face.src.matchAll(/local\("([^"]+)"\)/g)].map(([, name]) => name ?? ''),
      ]),
    );
    expect(names).toEqual({
      '400': ['Arial', 'ArialMT', ...regular],
      '500': regular,
      '600': bold,
      '700': bold,
    });
  });

  test('keeps the line height and the baseline of Inter at every whole pixel size', () => {
    expect(faces).not.toHaveLength(0);
    // Browsers round the ascent and the descent to whole pixels.
    for (const { sizeAdjust, ascent, descent, lineGap } of faces) {
      expect(lineGap).toBe('0%');
      // At 16px and 48px the ascent of Inter ends in half a pixel, which rounds
      // up. Chrome loses a little when it scales, so ours needs a margin.
      expect(sizeAdjust * ascent).toBeGreaterThan(INTER_ASCENT + 0.0003);
      for (let size = 10; size <= 60; size++) {
        expect(Math.round(size * sizeAdjust * ascent)).toBe(Math.round(size * INTER_ASCENT));
        expect(Math.round(size * sizeAdjust * descent)).toBe(Math.round(size * INTER_DESCENT));
      }
    }
  });

  test('draws only characters that Inter covers', () => {
    const inter = new Set(
      [...interCss.matchAll(/unicode-range:\s*([^;]+);/g)].flatMap(([, range = '']) => [
        ...codePoints(range),
      ]),
    );
    expect(faces).not.toHaveLength(0);
    for (const face of faces) {
      const own = codePoints(face.unicodeRange);
      expect([...own].filter((c) => !inter.has(c))).toEqual([]);
      for (const c of 'Aąéőțжή€') expect(own.has(c.codePointAt(0) ?? 0)).toBe(true);
      // Inter's files declare these, but have no glyph for them.
      for (const c of '‰‡‌‍') expect(own.has(c.codePointAt(0) ?? 0)).toBe(false);
    }
  });
});
