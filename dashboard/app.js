const API_URL = "http://127.0.0.1:8010/api/v1/events";
const API_KEY = "visualai-development-key";

const tableBody = document.getElementById("activityTable");
const filter = document.getElementById("eventFilter");
const refreshButton = document.getElementById("refreshButton");
const connectionDot = document.getElementById("connectionDot");
const connectionText = document.getElementById("connectionText");

let allEvents = [];

function setConnection(connected) {
  connectionDot.classList.toggle("connected", connected);
  connectionText.textContent = connected
    ? "Backend connected"
    : "Backend unavailable";
}

function updateMetrics(events, total) {
  document.getElementById("totalEvents").textContent = total;

  document.getElementById("pageViews").textContent =
    events.filter((event) => event.event_type === "page_view").length;

  document.getElementById("clickEvents").textContent =
    events.filter((event) => event.event_type === "click").length;

  document.getElementById("scrollEvents").textContent =
    events.filter((event) => event.event_type === "scroll").length;
}

function createCell(text, className = "") {
  const cell = document.createElement("td");
  const element = document.createElement("span");

  element.textContent = text;

  if (className) {
    element.className = className;
  }

  cell.appendChild(element);
  return cell;
}

function renderEvents(events) {
  tableBody.replaceChildren();

  if (!events.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 4;
    cell.className = "empty-state";
    cell.textContent = "No matching activity events found.";

    row.appendChild(cell);
    tableBody.appendChild(row);
    return;
  }

  for (const event of events) {
    const row = document.createElement("tr");

    row.appendChild(
      createCell(event.event_type, "event-badge")
    );

    const pageCell = document.createElement("td");
    const title = document.createElement("span");
    const url = document.createElement("span");

    title.className = "page-title";
    title.textContent = event.page_title || "Untitled page";

    url.className = "page-url";
    url.textContent = event.page_url;

    pageCell.append(title, url);
    row.appendChild(pageCell);

    row.appendChild(
      createCell(
        JSON.stringify(event.metadata || {}),
        "metadata"
      )
    );

    row.appendChild(
      createCell(
        new Date(event.event_timestamp).toLocaleString()
      )
    );

    tableBody.appendChild(row);
  }
}

function applyFilter() {
  const selectedType = filter.value;

  const filteredEvents = selectedType
    ? allEvents.filter(
        (event) => event.event_type === selectedType
      )
    : allEvents;

  renderEvents(filteredEvents);
}

async function loadActivity() {
  refreshButton.disabled = true;
  refreshButton.textContent = "Refreshing...";

  try {
    const response = await fetch(
      `${API_URL}?limit=200&offset=0`,
      {
        headers: {
          "X-API-Key": API_KEY
        }
      }
    );

    if (!response.ok) {
      throw new Error(`Backend returned ${response.status}`);
    }

    const data = await response.json();

    allEvents = data.events;
    updateMetrics(allEvents, data.total);
    applyFilter();
    setConnection(true);
  } catch (error) {
    setConnection(false);
    tableBody.innerHTML = "";

    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 4;
    cell.className = "empty-state error";
    cell.textContent = `Unable to load events: ${error.message}`;

    row.appendChild(cell);
    tableBody.appendChild(row);
  } finally {
    refreshButton.disabled = false;
    refreshButton.textContent = "Refresh data";
  }
}

filter.addEventListener("change", applyFilter);
refreshButton.addEventListener("click", loadActivity);

loadActivity();
setInterval(loadActivity, 15000);
