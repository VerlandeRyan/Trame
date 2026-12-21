/** WCAG contrast between two `#rrggbb` colours, used to keep hover colours readable. */

/** Linear value of one 0–255 colour channel. */
function toLinearChannel(value: number): number {
  const scaled = value / 255
  return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4
}

/** Relative luminance of a `#rrggbb` colour. */
function relativeLuminance(hex: string): number {
  const [red, green, blue] = channelsOf(hex)
  return (
    0.2126 * toLinearChannel(red) + 0.7152 * toLinearChannel(green) + 0.0722 * toLinearChannel(blue)
  )
}

/** The three 0–255 channels of a `#rrggbb` colour. */
function channelsOf(hex: string): [number, number, number] {
  /** 0–255 value of the two hex digits at `start`. */
  const channel = (start: number) => Number.parseInt(hex.slice(start, start + 2), 16)
  return [channel(1), channel(3), channel(5)]
}

/** `#rrggbb` result of `color-mix(in srgb, first weight, second)`, `weight` from 0 to 1. */
export function mixColors(first: string, second: string, weight: number): string {
  const secondChannels = channelsOf(second)
  return `#${channelsOf(first)
    .map((channel, index) => Math.round(channel * weight + secondChannels[index]! * (1 - weight)))
    .map((channel) => channel.toString(16).padStart(2, '0'))
    .join('')}`
}

/** Contrast ratio from 1 to 21; 4.5 is the AA threshold for body text. */
export function contrastRatio(foreground: string, background: string): number {
  const [lighter, darker] = [relativeLuminance(foreground), relativeLuminance(background)].sort(
    (a, b) => b - a,
  )
  return (lighter! + 0.05) / (darker! + 0.05)
}
