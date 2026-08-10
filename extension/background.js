const API_URL = "http://127.0.0.1:8010/api/v1/events";
const API_KEY = "visualai-development-key";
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

async function saveLocalEvent(event) {
  const { activityEvents = [] } = await chrome.storage.local.get({
    activityEvents: []
  });

  const updatedEvents = [
    ...activityEvents.filter((item) => item.id !== event.id),
    event
  ].slice(-MAX_LOCAL_EVENTS);

  await chrome.storage.local.set({
    activityEvents: updatedEvents
  });
}

async function uploadEvent(event) {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-Key": API_KEY
    },
    body: JSON.stringify({
      eventType: event.eventType,
      pageUrl: event.pageUrl,
      pageTitle: event.pageTitle,
      timestamp: event.timestamp,
      tabId: event.tabId,
      metadata: event.metadata
    })
  });

  if (!response.ok) {
    const errorText = await response.text();

    throw new Error(
      `Backend returned ${response.status}: ${errorText}`
    );
  }

  return response.json();
}

async function processActivityEvent(payload, tabId) {
  const localEvent = {
    ...payload,
    id: crypto.randomUUID(),
    tabId,
    receivedAt: new Date().toISOString(),
    syncStatus: "pending"
  };

  await saveLocalEvent(localEvent);

  try {
    const savedEvent = await uploadEvent(localEvent);

    const syncedEvent = {
      ...localEvent,
      serverId: savedEvent.id,
      syncStatus: "synced",
      syncedAt: new Date().toISOString()
    };

    await saveLocalEvent(syncedEvent);

    return {
      success: true,
      eventId: savedEvent.id
    };
  } catch (error) {
    const failedEvent = {
      ...localEvent,
      syncStatus: "pending",
      syncError: error.message
    };

    await saveLocalEvent(failedEvent);

    console.error("Activity sync failed:", error);

    return {
      success: false,
      reason: "backend_unavailable"
    };
  }
}

chrome.runtime.onMessage.addListener(
  (message, sender, sendResponse) => {
    if (message.type === "ACTIVITY_EVENT") {
      chrome.storage.local
        .get({ isMonitoring: false })
        .then(({ isMonitoring }) => {
          if (!isMonitoring) {
            return {
              success: false,
              reason: "monitoring_paused"
            };
          }

          return processActivityEvent(
            message.payload,
            sender.tab?.id ?? null
          );
        })
        .then(sendResponse)
        .catch((error) => {
          console.error("Failed to process activity:", error);

          sendResponse({
            success: false,
            reason: "processing_error"
          });
        });

      return true;
    }

    if (message.type === "MONITORING_STATE_CHANGED") {
      console.log(
        `Monitoring ${message.isMonitoring ? "started" : "paused"}`
      );
    }
  }
);
