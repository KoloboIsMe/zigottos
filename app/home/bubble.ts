/** Tailles « loupe » : chacune a son filtre SVG (voir LensFilters et bubbles.css). */
export const LENS_SIZES = [40, 52, 64] as const;
const SMALL_SIZES = { min: 10, max: 32 };
const LENS_SHARE = 0.3;

export type BubbleSpec = {
  id: number;
  size: number;
  lens: boolean;
  x: number;
  sway: number;
  duration: number;
  delay: number;
};

const between = (min: number, max: number) => min + Math.random() * (max - min);

/** Plus la bulle est grosse, plus elle monte lentement : de 7 s (10 px) à 15 s (64 px). */
const riseDuration = (size: number) => 7 + ((size - 10) / 54) * 8;

export function createBubble(id: number, delay: number): BubbleSpec {
  const lens = Math.random() < LENS_SHARE;
  const size = lens
    ? LENS_SIZES[Math.floor(Math.random() * LENS_SIZES.length)]
    : Math.round(between(SMALL_SIZES.min, SMALL_SIZES.max));
  return { id, size, lens, delay, x: between(2, 95), sway: between(-24, 24), duration: riseDuration(size) };
}
