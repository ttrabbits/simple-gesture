import {
  isCloseCurrentTabMessage,
  isRestoreLastClosedTabMessage
} from "../lib/messages";

export default defineBackground(() => {
  browser.runtime.onMessage.addListener((message, sender) => {
    if (isCloseCurrentTabMessage(message) && sender.tab?.id !== undefined) {
      return browser.tabs.remove(sender.tab.id);
    }

    if (isRestoreLastClosedTabMessage(message)) {
      return browser.sessions.restore().then(() => undefined);
    }
  });
});
