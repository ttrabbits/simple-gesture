import { isActionId, type ActionId } from "./actions";

export const SETTINGS_STORAGE_KEY = "gestureSettings";
export const DIRECTIONS = ["U", "D", "L", "R"] as const;

export type Direction = (typeof DIRECTIONS)[number];

export interface GestureMapping {
  id: string;
  directions: Direction[];
  action: ActionId;
}

export interface GestureSettings {
  version: 1;
  mappings: GestureMapping[];
  trail: TrailSettings;
}

export interface TrailSettings {
  color: string;
  width: number;
}

export const DEFAULT_SETTINGS: GestureSettings = {
  version: 1,
  mappings: [
    {
      id: "default-close-current-tab",
      directions: ["D", "R"],
      action: "closeCurrentTab"
    }
  ],
  trail: {
    color: "#e53935",
    width: 4
  }
};

export async function loadSettings(): Promise<GestureSettings> {
  const stored = await browser.storage.sync.get(SETTINGS_STORAGE_KEY);
  return parseSettings(stored[SETTINGS_STORAGE_KEY]);
}

export async function saveSettings(settings: GestureSettings): Promise<void> {
  const validated = parseSettings(settings);
  await browser.storage.sync.set({ [SETTINGS_STORAGE_KEY]: validated });
}

export function parseSettings(value: unknown): GestureSettings {
  if (!isRecord(value) || value.version !== 1 || !Array.isArray(value.mappings)) {
    return structuredClone(DEFAULT_SETTINGS);
  }

  const mappings = value.mappings.filter(isGestureMapping);
  return {
    version: 1,
    mappings,
    trail: isTrailSettings(value.trail)
      ? value.trail
      : structuredClone(DEFAULT_SETTINGS.trail)
  };
}

export function directionLabel(direction: Direction): string {
  return {
    U: "↑",
    D: "↓",
    L: "←",
    R: "→"
  }[direction];
}

export function gestureKey(directions: Direction[]): string {
  return directions.join("");
}

function isGestureMapping(value: unknown): value is GestureMapping {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    Array.isArray(value.directions) &&
    value.directions.length >= 1 &&
    value.directions.length <= 3 &&
    value.directions.every(isDirection) &&
    isActionId(value.action)
  );
}

function isDirection(value: unknown): value is Direction {
  return typeof value === "string" && DIRECTIONS.includes(value as Direction);
}

function isTrailSettings(value: unknown): value is TrailSettings {
  return (
    isRecord(value) &&
    typeof value.color === "string" &&
    /^#[0-9a-f]{6}$/i.test(value.color) &&
    typeof value.width === "number" &&
    Number.isFinite(value.width) &&
    value.width >= 1 &&
    value.width <= 12
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
