const noProfileEl = document.getElementById("no-profile");
const readyEl = document.getElementById("ready");
const fillBtn = document.getElementById("fill-btn");
const statusIconEl = document.getElementById("status-icon");
const statusTextEl = document.getElementById("status-text");
const skippedListEl = document.getElementById("skipped-list");
const reviewSuggestionsBtn = document.getElementById("review-suggestions-btn");
const reviewPanelEl = document.getElementById("review-panel");
const reviewListEl = document.getElementById("review-list");
const saveSuggestionsBtn = document.getElementById("save-suggestions-btn");
const closeReviewBtn = document.getElementById("close-review-btn");

let lastSuggestions = {};

function showStatus(message, kind) {
  statusTextEl.textContent = message;
  statusIconEl.className = `status-icon ${kind || "idle"}`;
}

function showSkipped(skipped) {
  if (!skipped || !skipped.length) {
    skippedListEl.classList.add("hidden");
    skippedListEl.innerHTML = "";
    return;
  }
  skippedListEl.innerHTML = skipped
    .map((s) => `<li>${s.id}: ${s.reason}</li>`)
    .join("");
  skippedListEl.classList.remove("hidden");
}

function showReviewButton(suggestions) {
  lastSuggestions = suggestions || {};
  const count = Object.keys(lastSuggestions).length;
  if (!count) {
    reviewSuggestionsBtn.classList.add("hidden");
    return;
  }
  reviewSuggestionsBtn.textContent = `Review suggestions (${count})`;
  reviewSuggestionsBtn.classList.remove("hidden");
}

function renderReviewPanel() {
  reviewListEl.innerHTML = Object.entries(lastSuggestions)
    .map(
      ([id, s], index) => `
      <div class="review-row" data-id="${id}" data-index="${index}">
        <label>
          <input type="checkbox" class="review-checkbox" checked />
          ${escapeHtml(s.label)}
        </label>
        <input type="text" class="review-value" value="${escapeHtml(s.value)}" />
      </div>`
    )
    .join("");
  reviewPanelEl.classList.remove("hidden");
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

document.querySelectorAll(".open-settings-link").forEach((btn) => {
  btn.addEventListener("click", () => {
    chrome.runtime.openOptionsPage();
  });
});

reviewSuggestionsBtn.addEventListener("click", () => {
  renderReviewPanel();
});

closeReviewBtn.addEventListener("click", () => {
  reviewPanelEl.classList.add("hidden");
});

saveSuggestionsBtn.addEventListener("click", async () => {
  const rows = Array.from(reviewListEl.querySelectorAll(".review-row"));
  let savedCount = 0;

  for (const row of rows) {
    const checkbox = row.querySelector(".review-checkbox");
    if (!checkbox.checked) continue;

    const id = row.dataset.id;
    const question = lastSuggestions[id]?.label;
    const answer = row.querySelector(".review-value").value.trim();
    if (!question || !answer) continue;

    await upsertAdditionalInfo(question, answer);
    savedCount++;
  }

  reviewPanelEl.classList.add("hidden");
  reviewSuggestionsBtn.classList.add("hidden");
  showStatus(`Saved ${savedCount} answer(s) to Additional Info.`, "success");
});

async function init() {
  const profile = await getProfile();
  if (!profile) {
    noProfileEl.classList.remove("hidden");
    readyEl.classList.add("hidden");
  } else {
    noProfileEl.classList.add("hidden");
    readyEl.classList.remove("hidden");
  }
}

fillBtn.addEventListener("click", async () => {
  fillBtn.disabled = true;
  showSkipped(null);
  showReviewButton(null);
  reviewPanelEl.classList.add("hidden");

  try {
    const profile = await getProfile();
    if (!profile) {
      showStatus("No resume uploaded — go to Settings.", "error");
      return;
    }

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    showStatus("Scanning page…", "running");
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
    } catch (e) {
      showStatus("Can't run on this page.", "error");
      return;
    }

    const scanResponse = await chrome.tabs.sendMessage(tab.id, { type: "SCAN_FORM" });
    const fields = scanResponse?.fields || [];
    if (!fields.length) {
      showStatus("No form fields detected on this page.", "error");
      return;
    }

    showStatus(`Generating answers for ${fields.length} field(s)…`, "running");
    const settings = await getSettings();
    const additionalInfo = await getAdditionalInfo();
    const { answers, suggestions } = await postJSON(`${settings.backendUrl}/api/generate-answers`, {
      fields,
      profile: { ...profile, additional_info: additionalInfo },
    });

    showStatus("Filling form…", "running");
    const fillResponse = await chrome.tabs.sendMessage(tab.id, { type: "FILL_FIELDS", answers });

    const total = fields.length;
    const filled = fillResponse?.filled || 0;
    const skipped = fillResponse?.skipped || [];
    showStatus(`Filled ${filled}/${total} fields${skipped.length ? ` — ${skipped.length} skipped, please review` : ""}.`, "success");
    showSkipped(skipped);
    showReviewButton(suggestions);
  } catch (e) {
    showStatus(e.message || "Something went wrong.", "error");
  } finally {
    fillBtn.disabled = false;
  }
});

init();
