// WCAG contrast of computed colors, for play functions that measure what the
// browser paints.

export type Channels = [number, number, number];

// Paints the colors over each other, as the browser does, and reads the result.
export function paint(colors: string[]): Channels {
  const context = document.createElement('canvas').getContext('2d');
  if (!context) throw new Error('No canvas to measure the colors on');
  for (const color of colors) {
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
  }
  const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

export function contrast(one: Channels, other: Channels) {
  const luminance = (channels: Channels) => {
    const [r, g, b] = channels.map((channel) => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    }) as Channels;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [dark = 0, light = 0] = [luminance(one), luminance(other)].sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
}
