export const ACTIONS = {
  back: "戻る",
  forward: "進む",
  reload: "再読み込み",
  scrollToTop: "ページの最上部に移動",
  scrollToBottom: "ページの最下部に移動",
  closeCurrentTab: "現在のタブを閉じる",
  restoreLastClosedTab: "直前に閉じたタブを復元"
} as const;

export type ActionId = keyof typeof ACTIONS;

export function isActionId(value: unknown): value is ActionId {
  return typeof value === "string" && Object.hasOwn(ACTIONS, value);
}
