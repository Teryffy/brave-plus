import {
  errorMessage,
  type BackgroundRequest,
  type BackgroundResult,
  type BackgroundType,
  type Envelope,
} from '@/shared/messages';

type Handler<K extends BackgroundType> = (
  payload: BackgroundRequest<K>['payload'],
  sender: chrome.runtime.MessageSender,
) => BackgroundResult<K> extends undefined
  ? Promise<void> | void
  : Promise<BackgroundResult<K>> | BackgroundResult<K>;

type ErasedHandler = (
  payload: BackgroundRequest['payload'],
  sender: chrome.runtime.MessageSender,
) => unknown;

export type Handlers = { [K in BackgroundType]: Handler<K> };

function isBackgroundRequest(message: unknown): message is BackgroundRequest {
  return (
    typeof message === 'object' &&
    message !== null &&
    'type' in message &&
    !('target' in message) &&
    typeof message.type === 'string'
  );
}

export function registerMessageRouter(handlers: Handlers): void {
  chrome.runtime.onMessage.addListener((message: unknown, sender, sendResponse) => {
    if (!isBackgroundRequest(message) || sender.id !== chrome.runtime.id) return false;
    const handler = handlers[message.type] as ErasedHandler | undefined;
    if (!handler) return false;

    void (async () => {
      let response: Envelope<unknown>;
      try {
        const data = await handler(message.payload, sender);
        response = { ok: true, data };
      } catch (error) {
        response = { ok: false, error: errorMessage(error) };
      }
      sendResponse(response);
    })();
    return true; // keep the channel open for the async response
  });
}
