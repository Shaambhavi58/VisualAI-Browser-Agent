const toggleButton = document.getElementById("toggleButton");
const analyzeButton = document.getElementById("analyzeButton");
const analysisStatus = document.getElementById("analysisStatus");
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

function showAnalysisStatus(message, isError = false) {
  analysisStatus.hidden = false;
  analysisStatus.textContent = message;
  analysisStatus.style.borderColor = isError
    ? "#ef4444"
    : "#334155";
}

chrome.storage.local.get(
  { isMonitoring: false },
  ({ isMonitoring }) => {
    updateInterface(isMonitoring);
  }
);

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

analyzeButton.addEventListener("click", async () => {
  analyzeButton.disabled = true;
  analyzeButton.textContent = "Analyzing screen...";
  showAnalysisStatus("Capturing the visible browser tab...");

  try {
    const response = await chrome.runtime.sendMessage({
      type: "CAPTURE_AND_ANALYZE"
    });

    if (!response?.success) {
      throw new Error(
        response?.error || "Screen analysis failed"
      );
    }

    const analysis = response.analysis;

    showAnalysisStatus(
      `${analysis.summary}\n\nActivity: ${analysis.activity}`
    );
  } catch (error) {
    showAnalysisStatus(error.message, true);
  } finally {
    analyzeButton.disabled = false;
    analyzeButton.textContent = "Analyze current screen";
  }
});
