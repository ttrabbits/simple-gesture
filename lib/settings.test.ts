import { beforeEach, describe, expect, it } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import {
  DEFAULT_SETTINGS,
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
