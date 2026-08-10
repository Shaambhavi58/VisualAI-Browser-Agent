const toggleButton = document.getElementById("toggleButton");
const statusText = document.getElementById("statusText");
const statusDot = document.getElementById("statusDot");

function updateInterface(isMonitoring) {
  statusText.textContent = isMonitoring ? "Active" : "Paused";
  statusDot.classList.toggle("active", isMonitoring);
  toggleButton.classList.toggle("active", isMonitoring);
  toggleButton.textContent = isMonitoring
    ? "Pause monitoring"
    : "Start monitoring";
}

chrome.storage.local.get({ isMonitoring: false }, ({ isMonitoring }) => {
  updateInterface(isMonitoring);
});

toggleButton.addEventListener("click", async () => {
  const { isMonitoring } = await chrome.storage.local.get({
    isMonitoring: false
  });

  const nextState = !isMonitoring;

  await chrome.storage.local.set({
    isMonitoring: nextState
  });

  updateInterface(nextState);

  chrome.runtime.sendMessage({
    type: "MONITORING_STATE_CHANGED",
    isMonitoring: nextState
  });
});
