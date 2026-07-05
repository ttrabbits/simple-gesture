import { isCloseCurrentTabMessage } from "../lib/messages";

export default defineBackground(() => {
  browser.runtime.onMessage.addListener((message, sender) => {
    if (!isCloseCurrentTabMessage(message) || sender.tab?.id === undefined) {
      return;
    }

    return browser.tabs.remove(sender.tab.id);
  });
});
