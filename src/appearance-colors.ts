// The editor accepts opaque six-digit sRGB. Include the WCAG offset here
// so dividing any two results gives their contrast (lighter first).
export function luminance(value: string): number {
  return [1,3,5].reduce((sum,i,j) => {
    const c = parseInt(value.slice(i,i+2),16) / 255;
    return sum + [0.2126,0.7152,0.0722][j] * (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
  }, .05);
}

export type Scheme = "light" | "dark";

// An outline sits against the ink itself. Keep the user's ink on both
// sides of the threshold, including when the canvas and ink are identical.
export function titlebarEdge(ink: string, canvas: string, minimum: number): Scheme | undefined {
  const ratio = luminance(ink) / luminance(canvas);
  if (Math.max(ratio, 1 / ratio) < minimum) return schemeFor(ink) === "light" ? "dark" : "light";
}

export function schemeFor(background: string, draggingFrom?: Scheme): Scheme {
  const l = luminance(background);
  const black = l / .05, white = 1.05 / l;
  // Ignore one-step jitter around #757575 / #767676 only while dragging.
  if (draggingFrom && Math.abs(black - white) < .1) return draggingFrom;
  return black > white ? "light" : "dark";
}
