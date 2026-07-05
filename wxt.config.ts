import { defineConfig } from "wxt";

export default defineConfig({
  manifest: {
    name: "SimpleGesture",
    description: "右ドラッグのマウスジェスチャでタブを操作します。",
    permissions: ["tabs"]
  }
});
