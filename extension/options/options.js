const backendUrlInput = document.getElementById("backend-url");
const saveSettingsBtn = document.getElementById("save-settings-btn");
const resumeFileInput = document.getElementById("resume-file");
const uploadBtn = document.getElementById("upload-btn");
const clearBtn = document.getElementById("clear-btn");
const statusIconEl = document.getElementById("status-icon");
const statusTextEl = document.getElementById("status-text");
const summarySection = document.getElementById("summary-section");
const summaryEl = document.getElementById("summary");
const additionalInfoListEl = document.getElementById("additional-info-list");
const addAdditionalInfoBtn = document.getElementById("add-additional-info-btn");

let additionalInfoEntries = [];

function showStatus(message, kind) {
  statusTextEl.textContent = message;
  statusIconEl.className = `status-icon ${kind || "idle"}`;
}

function renderSummary(profile) {
  if (!profile) {
    summarySection.classList.add("hidden");
    summaryEl.innerHTML = "";
    return;
  }

  const experienceHtml = (profile.experience || [])
    .map(
      (e) => `
      <div class="entry">
        <div class="entry-title">${escapeHtml(e.title)} @ ${escapeHtml(e.company)}</div>
        <div class="entry-sub">${escapeHtml(e.start_date || "")} - ${escapeHtml(e.current ? "Present" : e.end_date || "")}</div>
      </div>`
    )
    .join("");

  const educationHtml = (profile.education || [])
    .map(
      (e) => `
      <div class="entry">
        <div class="entry-title">${escapeHtml(e.degree || "")} ${escapeHtml(e.field || "")} — ${escapeHtml(e.school)}</div>
        <div class="entry-sub">${escapeHtml(e.start_date || "")} - ${escapeHtml(e.end_date || "")}</div>
      </div>`
    )
    .join("");

  const skillsHtml = (profile.skills || [])
    .map((s) => `<span class="chip">${escapeHtml(s)}</span>`)
    .join("");

  const linksHtml = (profile.links || [])
    .map((l) => `<span class="chip">${escapeHtml(l.label)}: ${escapeHtml(l.url)}</span>`)
    .join("");

  summaryEl.innerHTML = `
    <div class="entry"><strong>${escapeHtml(profile.name || "")}</strong></div>
    <div class="entry-sub">${escapeHtml(profile.email || "")} · ${escapeHtml(profile.phone || "")} · ${escapeHtml(profile.location || "")}</div>
    <p>${escapeHtml(profile.summary || "")}</p>
    <h3>Experience</h3>${experienceHtml || "<em>None</em>"}
    <h3>Education</h3>${educationHtml || "<em>None</em>"}
    <h3>Skills</h3>${skillsHtml || "<em>None</em>"}
    <h3>Links</h3>${linksHtml || "<em>None</em>"}
  `;
  summarySection.classList.remove("hidden");
}

function renderAdditionalInfoList() {
  additionalInfoListEl.innerHTML = additionalInfoEntries
    .map(
      (entry, index) => `
      <div class="qa-row" data-index="${index}">
        <button type="button" class="icon qa-remove" title="Remove">×</button>
        <input type="text" class="qa-question" placeholder="Question (e.g. Notice period)" value="${escapeHtml(entry.question)}" />
        <input type="text" class="qa-answer" placeholder="Answer (e.g. 30 days)" value="${escapeHtml(entry.answer)}" />
        <span class="qa-saved-flash">Saved</span>
      </div>`
    )
    .join("");
}

function persistAdditionalInfo() {
  additionalInfoEntries = additionalInfoEntries.filter((e) => e.question.trim() || e.answer.trim());
  return setAdditionalInfo(additionalInfoEntries);
}

function flashSaved(row) {
  const flashEl = row.querySelector(".qa-saved-flash");
  if (!flashEl) return;
  flashEl.classList.add("show");
  setTimeout(() => flashEl.classList.remove("show"), 1200);
}

additionalInfoListEl.addEventListener("change", async (e) => {
  const row = e.target.closest(".qa-row");
  if (!row) return;
  const index = Number(row.dataset.index);
  if (e.target.classList.contains("qa-question")) {
    additionalInfoEntries[index].question = e.target.value;
  } else if (e.target.classList.contains("qa-answer")) {
    additionalInfoEntries[index].answer = e.target.value;
  }
  await persistAdditionalInfo();
  flashSaved(row);
});

additionalInfoListEl.addEventListener("click", (e) => {
  if (!e.target.classList.contains("qa-remove")) return;
  const row = e.target.closest(".qa-row");
  const index = Number(row.dataset.index);
  additionalInfoEntries.splice(index, 1);
  renderAdditionalInfoList();
  persistAdditionalInfo();
});

addAdditionalInfoBtn.addEventListener("click", () => {
  additionalInfoEntries.push({ question: "", answer: "" });
  renderAdditionalInfoList();
  additionalInfoListEl.querySelector(".qa-row:last-child .qa-question")?.focus();
});

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

async function init() {
  const settings = await getSettings();
  backendUrlInput.value = settings.backendUrl;

  const profile = await getProfile();
  renderSummary(profile);

  additionalInfoEntries = await getAdditionalInfo();
  renderAdditionalInfoList();
}

saveSettingsBtn.addEventListener("click", async () => {
  await setSettings({ backendUrl: backendUrlInput.value.trim() });
  showStatus("Settings saved.", "success");
});

uploadBtn.addEventListener("click", async () => {
  const file = resumeFileInput.files[0];
  if (!file) {
    showStatus("Choose a resume file first.", "error");
    return;
  }

  showStatus("Uploading and parsing resume… this can take ~10-20s.", "running");
  uploadBtn.disabled = true;

  try {
    const settings = await getSettings();
    const formData = new FormData();
    formData.append("file", file);
    const data = await postFormData(`${settings.backendUrl}/api/parse-resume`, formData);
    await setProfile(data.profile);
    renderSummary(data.profile);
    showStatus("Resume parsed and saved.", "success");
  } catch (e) {
    showStatus(e.message || "Failed to parse resume.", "error");
  } finally {
    uploadBtn.disabled = false;
  }
});

clearBtn.addEventListener("click", async () => {
  await clearProfile();
  renderSummary(null);
  showStatus("Profile cleared.", "success");
});

init();
