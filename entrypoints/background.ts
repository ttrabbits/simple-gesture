export default defineBackground(() => {
  browser.runtime.onMessage.addListener((message, sender) => {
    if (
      !isGestureMessage(message) ||
      message.gesture !== "DR" ||
      sender.tab?.id === undefined
    ) {
      return;
    }

    return browser.tabs.remove(sender.tab.id);
  });
});

interface GestureMessage {
  type: "mouse-gesture";
  gesture: string;
}

function isGestureMessage(message: unknown): message is GestureMessage {
  if (typeof message !== "object" || message === null) {
    return false;
  }

  const candidate = message as Partial<GestureMessage>;
  return (
    candidate.type === "mouse-gesture" &&
    typeof candidate.gesture === "string"
  );
}
