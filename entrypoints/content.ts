const MIN_DIRECTION_DISTANCE = 24;
const MAX_DIRECTIONS = 3;
const MATCHED_GESTURES = new Set(["DR"]);

type Direction = "U" | "D" | "L" | "R";

interface Point {
  x: number;
  y: number;
}

export default defineContentScript({
  matches: ["<all_urls>"],
  runAt: "document_start",

  main() {
    let isRightDragging = false;
    let hasDragged = false;
    let suppressContextMenu = false;
    let lastDirectionPoint: Point | null = null;
    let directions: Direction[] = [];
    let points: Point[] = [];
    let canvas: HTMLCanvasElement | null = null;
    let context: CanvasRenderingContext2D | null = null;

    function createCanvas() {
      if (canvas) {
        return;
      }

      canvas = document.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true");
      Object.assign(canvas.style, {
        position: "fixed",
        inset: "0",
        width: "100vw",
        height: "100vh",
        pointerEvents: "none",
        zIndex: "2147483647"
      });

      (document.documentElement || document.body).appendChild(canvas);
      context = canvas.getContext("2d");
      resizeCanvas();
    }

    function resizeCanvas() {
      if (!canvas || !context) {
        return;
      }

      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(window.innerWidth * ratio);
      canvas.height = Math.round(window.innerHeight * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      redrawTrail();
    }

    function redrawTrail() {
      if (!context) {
        return;
      }

      context.clearRect(0, 0, window.innerWidth, window.innerHeight);
      const [firstPoint, ...remainingPoints] = points;
      if (!firstPoint || remainingPoints.length === 0) {
        return;
      }

      context.beginPath();
      context.moveTo(firstPoint.x, firstPoint.y);
      for (const point of remainingPoints) {
        context.lineTo(point.x, point.y);
      }
      context.lineWidth = 4;
      context.lineCap = "round";
      context.lineJoin = "round";
      context.strokeStyle = "#e53935";
      context.shadowColor = "rgba(229, 57, 53, 0.35)";
      context.shadowBlur = 4;
      context.stroke();
    }

    function removeCanvas() {
      canvas?.remove();
      canvas = null;
      context = null;
    }

    function getDirection(from: Point, to: Point): Direction | null {
      const dx = to.x - from.x;
      const dy = to.y - from.y;

      if (Math.hypot(dx, dy) < MIN_DIRECTION_DISTANCE) {
        return null;
      }

      if (Math.abs(dx) >= Math.abs(dy)) {
        return dx > 0 ? "R" : "L";
      }
      return dy > 0 ? "D" : "U";
    }

    function recordDirection(point: Point) {
      if (!lastDirectionPoint || directions.length >= MAX_DIRECTIONS) {
        return;
      }

      const direction = getDirection(lastDirectionPoint, point);
      if (!direction) {
        return;
      }

      const previousDirection = directions.at(-1);
      if (direction !== previousDirection) {
        directions.push(direction);
      }
      lastDirectionPoint = point;
    }

    function resetGesture() {
      isRightDragging = false;
      hasDragged = false;
      lastDirectionPoint = null;
      directions = [];
      points = [];
      removeCanvas();
    }

    document.addEventListener(
      "mousedown",
      (event) => {
        if (event.button !== 2) {
          return;
        }

        isRightDragging = true;
        hasDragged = false;
        suppressContextMenu = false;
        directions = [];
        const startPoint = { x: event.clientX, y: event.clientY };
        points = [startPoint];
        lastDirectionPoint = startPoint;
      },
      true
    );

    document.addEventListener(
      "mousemove",
      (event) => {
        if (!isRightDragging || (event.buttons & 2) === 0) {
          return;
        }

        const point = { x: event.clientX, y: event.clientY };
        points.push(point);

        if (!hasDragged) {
          const start = points[0];
          if (!start) {
            return;
          }
          hasDragged =
            Math.hypot(point.x - start.x, point.y - start.y) >=
            MIN_DIRECTION_DISTANCE;
          if (hasDragged) {
            suppressContextMenu = true;
            createCanvas();
          }
        }

        if (hasDragged) {
          recordDirection(point);
          redrawTrail();
          event.preventDefault();
        }
      },
      true
    );

    document.addEventListener(
      "mouseup",
      (event) => {
        if (event.button !== 2 || !isRightDragging) {
          return;
        }

        const gesture = directions.join("");
        const shouldExecute = hasDragged && MATCHED_GESTURES.has(gesture);
        resetGesture();

        if (shouldExecute) {
          void browser.runtime.sendMessage({
            type: "mouse-gesture",
            gesture
          });
        }
      },
      true
    );

    document.addEventListener(
      "contextmenu",
      (event) => {
        // macOS版Chromeでは、右ボタンを押した直後（ドラッグ判定前）に
        // contextmenu が発火することがあるため、右ボタン押下中も抑止する。
        if (!isRightDragging && !suppressContextMenu) {
          return;
        }

        event.preventDefault();
        event.stopImmediatePropagation();
        suppressContextMenu = false;
      },
      true
    );

    window.addEventListener("blur", () => {
      suppressContextMenu = false;
      resetGesture();
    });
    window.addEventListener("resize", resizeCanvas);
  }
});
