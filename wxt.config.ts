import { defineConfig } from "wxt";

export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifest: {
    name: "SimpleGesture",
    description: "右ドラッグのマウスジェスチャでタブを操作します。",
    icons: {
      16: "icons/icon-16.png",
      32: "icons/icon-32.png",
      48: "icons/icon-48.png",
      128: "icons/icon-128.png"
    },
    permissions: ["sessions", "storage", "tabs"]
  }
});
