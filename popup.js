const FIELD_MAP_KEY = "wrike_autofill_fields";
const container = document.getElementById("fields-container");
const addBtn    = document.getElementById("add-btn");
const saveBtn   = document.getElementById("save-btn");
const status    = document.getElementById("status");

function normalizeKey(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

function createRow(key = "", value = "") {
  const row = document.createElement("div");
  row.className = "field-row";

  const keyInput = document.createElement("input");
  keyInput.placeholder = "Field label (e.g. name, email)";
  keyInput.value = key;

  const valInput = document.createElement("input");
  valInput.placeholder = "Value to pre-fill";
  valInput.value = value;

  const removeBtn = document.createElement("button");
  removeBtn.className = "remove-btn";
  removeBtn.textContent = "✕";
  removeBtn.addEventListener("click", () => row.remove());

  row.appendChild(keyInput);
  row.appendChild(valInput);
  row.appendChild(removeBtn);
  container.appendChild(row);
}

chrome.storage.sync.get([FIELD_MAP_KEY], result => {
  const saved = result[FIELD_MAP_KEY] || {};
  const entries = Object.entries(saved);
  if (entries.length === 0) {
    createRow("name", "");
    createRow("email", "");
  } else {
    entries.forEach(([k, v]) => createRow(k, v));
  }
});

addBtn.addEventListener("click", () => createRow());

saveBtn.addEventListener("click", () => {
  const rows = container.querySelectorAll(".field-row");
  const fields = {};
  rows.forEach(row => {
    const inputs = row.querySelectorAll("input");
    const key = normalizeKey(inputs[0].value.trim());
    const val = inputs[1].value;
    if (key) fields[key] = val;
  });
  chrome.storage.sync.set({ [FIELD_MAP_KEY]: fields }, () => {
    status.textContent = "✓ Saved! Reload the Wrike tab to apply.";
    setTimeout(() => (status.textContent = ""), 3000);
  });
});