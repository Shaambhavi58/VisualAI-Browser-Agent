const MAX_LOCAL_EVENTS = 500;

chrome.runtime.onInstalled.addListener(async () => {
  const currentState = await chrome.storage.local.get([
    "isMonitoring",
    "activityEvents"
  ]);

  await chrome.storage.local.set({
    isMonitoring: currentState.isMonitoring ?? false,
    activityEvents: currentState.activityEvents ?? []
  });

  console.log("VisualAI Browser Agent installed");
});

async function storeActivityEvent(event) {
  const { activityEvents = [] } = await chrome.storage.local.get({
    activityEvents: []
  });

  activityEvents.push({
    ...event,
    id: crypto.randomUUID(),
    receivedAt: new Date().toISOString()
  });

  const limitedEvents = activityEvents.slice(-MAX_LOCAL_EVENTS);

  await chrome.storage.local.set({
    activityEvents: limitedEvents
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "ACTIVITY_EVENT") {
    chrome.storage.local
      .get({ isMonitoring: false })
      .then(({ isMonitoring }) => {
        if (!isMonitoring) {
          sendResponse({ success: false, reason: "monitoring_paused" });
          return;
        }

        return storeActivityEvent({
          ...message.payload,
          tabId: sender.tab?.id ?? null
        }).then(() => {
          sendResponse({ success: true });
        });
      })
      .catch((error) => {
        console.error("Failed to store activity event:", error);
        sendResponse({ success: false, reason: "storage_error" });
      });

    return true;
  }

  if (message.type === "MONITORING_STATE_CHANGED") {
    console.log(
      `Monitoring ${message.isMonitoring ? "started" : "paused"}`
    );
  }
});
