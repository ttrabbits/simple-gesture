import { beforeEach, describe, expect, it } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import {
  DEFAULT_SETTINGS,
  exportSettingsJson,
  importSettingsJson,
  loadSettings,
  parseSettings,
  saveSettings
} from "./settings";

describe("gesture settings", () => {
  beforeEach(() => {
    fakeBrowser.reset();
  });

  it("uses defaults when no settings have been saved", async () => {
    await expect(loadSettings()).resolves.toEqual(DEFAULT_SETTINGS);
  });

  it("adds default trail settings to data saved by an older version", () => {
    const settings = parseSettings({
      version: 1,
      mappings: [
        {
          id: "legacy",
          directions: ["D", "R"],
          action: "closeCurrentTab"
        }
      ]
    });

    expect(settings.trail).toEqual(DEFAULT_SETTINGS.trail);
    expect(settings.mappings).toHaveLength(1);
  });

  it("round-trips valid settings through sync storage", async () => {
    const settings = {
      version: 1 as const,
      mappings: [
        {
          id: "restore",
          directions: ["U"] as const,
          action: "restoreLastClosedTab" as const
        }
      ],
      trail: {
        color: "#3366ff",
        width: 7
      }
    };

    await saveSettings({
      ...settings,
      mappings: settings.mappings.map((mapping) => ({
        ...mapping,
        directions: [...mapping.directions]
      }))
    });

    await expect(loadSettings()).resolves.toEqual(settings);
  });

  it("replaces invalid trail settings with defaults", () => {
    const settings = parseSettings({
      version: 1,
      mappings: [],
      trail: {
        color: "red",
        width: 100
      }
    });

    expect(settings.trail).toEqual(DEFAULT_SETTINGS.trail);
  });
});


describe("settings JSON transfer", () => {
  const settings = {
    version: 1 as const,
    mappings: [
      { id: "back", directions: ["L" as const], action: "back" as const },
      { id: "restore", directions: ["R" as const, "L" as const], action: "restoreLastClosedTab" as const }
    ],
    trail: { color: "#3366ff", width: 7 }
  };

  it("round-trips all mappings and trail settings", () => {
    expect(importSettingsJson(exportSettingsJson(settings))).toEqual(settings);
  });

  it("accepts a storage backup and an older backup without trail settings", () => {
    expect(importSettingsJson(JSON.stringify({ gestureSettings: settings }))).toEqual(settings);
    expect(importSettingsJson(JSON.stringify({ version: 1, mappings: settings.mappings }))).toEqual({
      ...settings,
      trail: DEFAULT_SETTINGS.trail
    });
  });

  it.each([
    "not JSON",
    "null",
    JSON.stringify({ ...settings, version: 2 }),
    JSON.stringify({ ...settings, mappings: [{ ...settings.mappings[0], action: "unknown" }] }),
    JSON.stringify({ ...settings, mappings: [{ ...settings.mappings[0], directions: [] }] }),
    JSON.stringify({ ...settings, trail: { color: "red", width: 7 } }),
    JSON.stringify({ ...settings, trail: { color: "#3366ff", width: 20 } }),
    JSON.stringify({ ...settings, mappings: [settings.mappings[0], { ...settings.mappings[0], id: "different" }] }),
    JSON.stringify({ ...settings, mappings: [settings.mappings[0], { ...settings.mappings[0], directions: ["U"] }] })
  ])("rejects invalid or duplicate settings instead of silently resetting them: %s", (json) => {
    expect(() => importSettingsJson(json)).toThrow(/JSON|重複/);
  });
});
