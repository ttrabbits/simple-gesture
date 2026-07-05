import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { loadSettings } from "../../lib/settings";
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
