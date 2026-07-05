chrome.runtime.onMessage.addListener((message, sender) => {
  if (message?.type !== "mouse-gesture" || message.gesture !== "DR") {
    return;
  }

  if (sender.tab?.id !== undefined) {
    chrome.tabs.remove(sender.tab.id);
  }
});
