const DOUBLE_RIGHT_CLICK_DELAY = 350;
const DOUBLE_RIGHT_CLICK_DISTANCE = 8;

export interface Point {
  x: number;
  y: number;
}

export interface RightClick {
  point: Point;
  timestamp: number;
}

export function isDoubleRightClick(
  previous: RightClick | null,
  point: Point,
  timestamp = Date.now()
): boolean {
  if (!previous) {
    return false;
  }

  return (
    timestamp - previous.timestamp <= DOUBLE_RIGHT_CLICK_DELAY &&
    timestamp >= previous.timestamp &&
    Math.hypot(point.x - previous.point.x, point.y - previous.point.y) <=
      DOUBLE_RIGHT_CLICK_DISTANCE
  );
}
