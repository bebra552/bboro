const STATE_KEY = 'ysp-state-v1';
const RELOAD_DELAY_MS = 6000;

chrome.webNavigation.onErrorOccurred.addListener(async (details) => {
  if (details.frameId !== 0) return;
  const is429 = details.error === 'net::ERR_HTTP_RESPONSE_CODE_FAILURE' ||
                details.error === 'net::ERR_TOO_MANY_REQUESTS';
  if (!is429) return;
  const { [STATE_KEY]: state } = await chrome.storage.local.get(STATE_KEY);
  if (!state?.waitingCaptcha) return;
  setTimeout(() => chrome.tabs.reload(details.tabId), RELOAD_DELAY_MS);
});