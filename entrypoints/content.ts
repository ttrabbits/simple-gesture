import type { ActionId } from "../lib/actions";
import {
  isDoubleRightClick,
  type Point,
  type RightClick
} from "../lib/gesture-input";
import {
  gestureKey,
  loadSettings,
  parseSettings,
  SETTINGS_STORAGE_KEY,
  type Direction
} from "../lib/settings";

const MIN_DIRECTION_DISTANCE = 24;
const MAX_DIRECTIONS = 3;

export default defineContentScript({
  matches: ["<all_urls>"],
  runAt: "document_start",

  async main(ctx) {
    let settings = await loadSettings();
    let isRightDragging = false;
    let hasDragged = false;
    let suppressContextMenu = false;
    let lastDirectionPoint: Point | null = null;
    let directions: Direction[] = [];
    let points: Point[] = [];
    let canvas: HTMLCanvasElement | null = null;
    let context: CanvasRenderingContext2D | null = null;
    let lastPlainRightClick: RightClick | null = null;
    let allowContextMenu = false;

    function sendMessage(message: object) {
      if (!ctx.isValid) {
        return;
      }

      void browser.runtime.sendMessage(message).catch((error: unknown) => {
        if (ctx.isValid) {
          console.error("SimpleGesture failed to execute an action.", error);
        }
      });
    }

    function executeAction(action: ActionId) {
      switch (action) {
        case "back":
          window.history.back();
          break;
        case "forward":
          window.history.forward();
          break;
        case "reload":
          window.location.reload();
          break;
        case "scrollToTop":
          window.scrollTo({ top: 0, behavior: "smooth" });
          break;
        case "scrollToBottom":
          window.scrollTo({
            top: document.scrollingElement?.scrollHeight ?? 0,
            behavior: "smooth"
          });
          break;
        case "closeCurrentTab":
          sendMessage({ type: "close-current-tab" });
          break;
        case "restoreLastClosedTab":
          sendMessage({ type: "restore-last-closed-tab" });
          break;
      }
    }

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
      context.lineWidth = settings.trail.width;
      context.lineCap = "round";
      context.lineJoin = "round";
      context.strokeStyle = settings.trail.color;
      context.shadowColor = `${settings.trail.color}59`;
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

    ctx.addEventListener(
      document,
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
        allowContextMenu = isDoubleRightClick(
          lastPlainRightClick,
          startPoint
        );
        points = [startPoint];
        lastDirectionPoint = startPoint;
      },
      { capture: true }
    );

    ctx.addEventListener(
      document,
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
      { capture: true }
    );

    ctx.addEventListener(
      document,
      "mouseup",
      (event) => {
        if (event.button !== 2 || !isRightDragging) {
          return;
        }

        const wasDragged = hasDragged;
        const endPoint = { x: event.clientX, y: event.clientY };
        const mapping = wasDragged
          ? settings.mappings.find(
              (candidate) =>
                gestureKey(candidate.directions) === gestureKey(directions)
            )
          : undefined;

        lastPlainRightClick = wasDragged
          ? null
          : {
              point: endPoint,
              timestamp: Date.now()
            };
        resetGesture();

        if (mapping) {
          executeAction(mapping.action);
        }
      },
      { capture: true }
    );

    ctx.addEventListener(
      document,
      "contextmenu",
      (event) => {
        if (allowContextMenu && !hasDragged) {
          allowContextMenu = false;
          return;
        }

        // macOS版Chromeでは、右ボタンを押した直後（ドラッグ判定前）に
        // contextmenu が発火することがあるため、右ボタン押下中も抑止する。
        if (!isRightDragging && !suppressContextMenu) {
          return;
        }

        event.preventDefault();
        event.stopImmediatePropagation();
        suppressContextMenu = false;
      },
      { capture: true }
    );

    ctx.addEventListener(window, "blur", () => {
      suppressContextMenu = false;
      resetGesture();
    });
    ctx.addEventListener(window, "resize", resizeCanvas);

    const handleStorageChange: Parameters<
      typeof browser.storage.onChanged.addListener
    >[0] = (changes, areaName) => {
      if (areaName === "sync" && SETTINGS_STORAGE_KEY in changes) {
        settings = parseSettings(changes[SETTINGS_STORAGE_KEY]?.newValue);
      }
    };

    browser.storage.onChanged.addListener(handleStorageChange);
    ctx.onInvalidated(() => {
      browser.storage.onChanged.removeListener(handleStorageChange);
      resetGesture();
    });
  }
});
