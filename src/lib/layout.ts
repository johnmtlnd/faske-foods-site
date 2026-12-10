/** Positions for the collage compositions: [x, y, width, height?] in % of the Figma frame, desktop then mobile. */
type Box = [number, number, number, number?];
export const pos = (d: Box, m: Box, extra = '') => {
  const [x, y, w, h] = d;
  const [mx, my, mw, mh] = m;
  let s = `--x:${x}%;--y:${y}%;--w:${w}%;--mx:${mx}%;--my:${my}%;--mw:${mw}%`;
  if (h != null) s += `;--h:${h}%`;
  if (mh != null) s += `;--mh:${mh}%`;
  return extra ? `${extra};${s}` : s;
};
