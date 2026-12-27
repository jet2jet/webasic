// For a full circle, the two midpoint tests simplify by dividing out radius squared.
// Computing one quadrant avoids the extra boundary pixels produced by sampling angles.
export function circle(
  cx: number,
  cy: number,
  radius: number,
  put: (x: number, y: number) => void
): void {
  let x = radius,
    y = 0;
  let horizontal = 3 - 2 * radius,
    vertical = 3 - 4 * radius;
  while (x >= 0) {
    put(cx + x, cy + y);
    put(cx - x, cy + y);
    put(cx + x, cy - y);
    put(cx - x, cy - y);
    const moveDown = vertical < 0;
    if (horizontal >= 0) {
      x--;
      horizontal -= 4 * x;
      vertical -= 4 * x - 2;
    }
    if (moveDown) {
      y++;
      horizontal += 4 * y + 2;
      vertical += 4 * y;
    }
  }
}
