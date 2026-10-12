import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from "../../lib/settings";
import { App } from "./App";

describe("settings page", () => {
  beforeEach(() => {
    fakeBrowser.reset();
  });

  it("shows the default gesture and available actions", async () => {
    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "ジェスチャ設定" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "直前に閉じたタブを復元" })
    ).toBeInTheDocument();
    expect(screen.getByLabelText("ラインの色")).toHaveValue("#e53935");
  });

  it("saves changed trail settings to sync storage", async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("heading", { name: "ジェスチャ設定" });

    const width = screen.getByRole("slider", { name: "ラインの太さ" });
    fireEvent.change(width, { target: { value: "8" } });
    await user.click(screen.getByRole("button", { name: "設定を保存" }));

    expect(await screen.findByText("設定を保存しました。")).toBeInTheDocument();
    await expect(loadSettings()).resolves.toMatchObject({
      trail: {
        width: 8
      }
    });
  });
});


describe("JSON transfer on the settings page", () => {
  beforeEach(() => fakeBrowser.reset());
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const imported = {
    version: 1 as const,
    mappings: [
      { id: "custom", directions: ["U" as const], action: "restoreLastClosedTab" as const }
    ],
    trail: { color: "#3366ff", width: 7 }
  };

  it("previews an imported file without overwriting storage until Save", async () => {
    const user = userEvent.setup();
    await saveSettings(DEFAULT_SETTINGS);
    render(<App />);
    await screen.findByRole("heading", { name: "ジェスチャ設定" });
    await user.upload(screen.getByLabelText("設定JSONファイル"), new File(
      [JSON.stringify(imported)], "settings.json", { type: "application/json" }
    ));
    await screen.findByText(/設定JSONを読み込みました/);
    expect(screen.getByLabelText("ラインの色")).toHaveValue("#3366ff");
    expect(screen.getByRole("slider", { name: "ラインの太さ" })).toHaveValue("7");
    expect(screen.getByLabelText("方向 1")).toHaveValue("U");
    await expect(loadSettings()).resolves.toEqual(DEFAULT_SETTINGS);
    await user.click(screen.getByRole("button", { name: "設定を保存" }));
    await screen.findByText("設定を保存しました。");
    await expect(loadSettings()).resolves.toEqual(imported);
  });

  it("keeps the current screen and storage when an imported file is invalid", async () => {
    const user = userEvent.setup();
    await saveSettings(imported);
    render(<App />);
    await screen.findByRole("heading", { name: "ジェスチャ設定" });
    await user.upload(screen.getByLabelText("設定JSONファイル"), new File(
      ['{"version":1,"mappings":[{"action":"invalid"}]}'], "bad.json", { type: "application/json" }
    ));
    await screen.findByText(/対応する設定JSONではありません/);
    expect(screen.getByLabelText("方向 1")).toHaveValue("U");
    expect(screen.getByLabelText("ラインの色")).toHaveValue("#3366ff");
    await expect(loadSettings()).resolves.toEqual(imported);
  });

  it("downloads JSON including unsaved edits", async () => {
    const user = userEvent.setup();
    const createObjectURL = vi.fn<(blob: Blob) => string>(() => "blob:settings");
    const revokeObjectURL = vi.fn<() => void>();
    vi.stubGlobal("URL", class extends URL {
      static createObjectURL = createObjectURL;
      static revokeObjectURL = revokeObjectURL;
    });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    render(<App />);
    await screen.findByRole("heading", { name: "ジェスチャ設定" });
    fireEvent.change(screen.getByRole("slider", { name: "ラインの太さ" }), { target: { value: "8" } });
    await user.click(screen.getByRole("button", { name: "JSONをエクスポート" }));
    const blob = createObjectURL.mock.calls[0]?.[0] as unknown as Blob;
    const text = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.addEventListener("load", () => resolve(String(reader.result)), { once: true });
      reader.readAsText(blob);
    });
    expect(JSON.parse(text)).toEqual({ ...DEFAULT_SETTINGS, trail: { ...DEFAULT_SETTINGS.trail, width: 8 } });
    expect(click).toHaveBeenCalledOnce();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:settings");
    await expect(loadSettings()).resolves.toEqual(DEFAULT_SETTINGS);
  });
});
