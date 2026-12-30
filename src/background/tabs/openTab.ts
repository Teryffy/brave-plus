/** Opens a tab next to the tab that triggered the action (keeps Smart Tab Return accurate). */
export async function openTabNextTo(
  url: string,
  sender?: chrome.runtime.MessageSender,
  active = true,
): Promise<chrome.tabs.Tab> {
  const tab = sender?.tab;
  return chrome.tabs.create({
    url,
    active,
    ...(tab?.id !== undefined && { openerTabId: tab.id }),
    ...(tab && { index: tab.index + 1, windowId: tab.windowId }),
  });
}
