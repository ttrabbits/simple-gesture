export interface CloseCurrentTabMessage {
  type: "close-current-tab";
}

export interface RestoreLastClosedTabMessage {
  type: "restore-last-closed-tab";
}

export function isCloseCurrentTabMessage(
  message: unknown
): message is CloseCurrentTabMessage {
  return (
    typeof message === "object" &&
    message !== null &&
    "type" in message &&
    message.type === "close-current-tab"
  );
}

export function isRestoreLastClosedTabMessage(
  message: unknown
): message is RestoreLastClosedTabMessage {
  return (
    typeof message === "object" &&
    message !== null &&
    "type" in message &&
    message.type === "restore-last-closed-tab"
  );
}
