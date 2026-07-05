import { defineConfig } from "wxt";

export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifest: {
    name: "SimpleGesture",
    description: "右ドラッグのマウスジェスチャでタブを操作します。",
    permissions: ["sessions", "storage", "tabs"]
  }
});
