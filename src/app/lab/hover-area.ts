type Box = { left: number; right: number; top: number; bottom: number };
type Point = [number, number];

const turn = (o: Point, a: Point, b: Point) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

/** The outline stretched around both boxes, so the straight path from one to the other is inside it. */
function outline(points: Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: Point[]) => {
    const out: Point[] = [];
    for (const p of list) {
      while (out.length > 1 && turn(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

/** Whether the pointer is on the button, on its menu, or on the way between them (with some slack at the edges). */
export function nearMenu(x: number, y: number, button: Box, menu: Box, slack = 16): boolean {
  const corners = [button, menu].flatMap((r): Point[] => [
    [r.left - slack, r.top - slack], [r.right + slack, r.top - slack],
    [r.right + slack, r.bottom + slack], [r.left - slack, r.bottom + slack],
  ]);
  const ring = outline(corners);
  return ring.every((a, i) => turn(a, ring[(i + 1) % ring.length], [x, y]) >= 0);
}
