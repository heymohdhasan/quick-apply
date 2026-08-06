const DEFAULT_SETTINGS = { backendUrl: "https://quick-apply-wask.onrender.com" };

function getProfile() {
  return chrome.storage.local.get("profile").then((r) => r.profile || null);
}

function setProfile(profile) {
  return chrome.storage.local.set({ profile });
}

function clearProfile() {
  return chrome.storage.local.remove("profile");
}

function getAdditionalInfo() {
  return chrome.storage.local.get("additionalInfo").then((r) => {
    const stored = r.additionalInfo;
    return Array.isArray(stored) ? stored : [];
  });
}

function setAdditionalInfo(entries) {
  return chrome.storage.local.set({ additionalInfo: entries });
}

async function upsertAdditionalInfo(question, answer) {
  const entries = await getAdditionalInfo();
  const normalizedQuestion = question.trim().toLowerCase();
  const existingIndex = entries.findIndex(
    (e) => e.question.trim().toLowerCase() === normalizedQuestion
  );

  if (existingIndex >= 0) {
    entries[existingIndex] = { question, answer };
  } else {
    entries.push({ question, answer });
  }

  await setAdditionalInfo(entries);
  return entries;
}

function getSettings() {
  return chrome.storage.local.get("settings").then((r) => ({
    ...DEFAULT_SETTINGS,
    ...(r.settings || {}),
  }));
}

function setSettings(settings) {
  return chrome.storage.local.set({ settings });
}
