const SENSITIVE_INPUT_TYPES = new Set([
  "password",
  "email",
  "tel",
  "number",
  "date",
  "month",
  "week",
  "time",
  "datetime-local"
]);

let lastScrollEventAt = 0;

function createSelector(element) {
  if (!(element instanceof Element)) {
    return "unknown";
  }

  if (element.id) {
    return `#${element.id}`;
  }

  const tagName = element.tagName.toLowerCase();
  const safeClasses = Array.from(element.classList)
    .filter((className) => /^[a-zA-Z0-9_-]+$/.test(className))
    .slice(0, 2);

  return safeClasses.length
    ? `${tagName}.${safeClasses.join(".")}`
    : tagName;
}

function getSafeElementText(element) {
  if (!(element instanceof HTMLElement)) {
    return null;
  }

  if (
    element.matches(
      "input, textarea, select, [contenteditable='true'], [contenteditable='']"
    )
  ) {
    return null;
  }

  return element.innerText?.trim().replace(/\s+/g, " ").slice(0, 80) || null;
}

async function sendActivity(type, metadata = {}) {
  const { isMonitoring = false } = await chrome.storage.local.get({
    isMonitoring: false
  });

  if (!isMonitoring) {
    return;
  }

  chrome.runtime.sendMessage({
    type: "ACTIVITY_EVENT",
    payload: {
      eventType: type,
      pageUrl: window.location.href,
      pageTitle: document.title,
      timestamp: new Date().toISOString(),
      metadata
    }
  });
}

sendActivity("page_view", {
  referrer: document.referrer || null
});

document.addEventListener(
  "click",
  (event) => {
    const target = event.target instanceof Element
      ? event.target.closest("button, a, input, select, textarea, [role='button']")
      : null;

    if (!target) {
      return;
    }

    const inputType =
      target instanceof HTMLInputElement
        ? target.type.toLowerCase()
        : null;

    sendActivity("click", {
      element: createSelector(target),
      tagName: target.tagName.toLowerCase(),
      inputType,
      text: getSafeElementText(target)
    });
  },
  true
);

document.addEventListener(
  "change",
  (event) => {
    const target = event.target;

    if (
      !(
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
      )
    ) {
      return;
    }

    const inputType =
      target instanceof HTMLInputElement
        ? target.type.toLowerCase()
        : target.tagName.toLowerCase();

    sendActivity("form_interaction", {
      element: createSelector(target),
      inputType,
      sensitive:
        target instanceof HTMLInputElement &&
        SENSITIVE_INPUT_TYPES.has(inputType),
      valueCaptured: false
    });
  },
  true
);

window.addEventListener(
  "scroll",
  () => {
    const currentTime = Date.now();

    if (currentTime - lastScrollEventAt < 1500) {
      return;
    }

    lastScrollEventAt = currentTime;

    const documentHeight =
      document.documentElement.scrollHeight - window.innerHeight;

    const scrollPercentage =
      documentHeight > 0
        ? Math.round((window.scrollY / documentHeight) * 100)
        : 0;

    sendActivity("scroll", {
      scrollPercentage: Math.min(100, Math.max(0, scrollPercentage))
    });
  },
  { passive: true }
);

document.addEventListener("visibilitychange", () => {
  sendActivity(
    document.hidden ? "page_hidden" : "page_visible"
  );
});

