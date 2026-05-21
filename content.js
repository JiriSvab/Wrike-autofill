// content.js - Fixed auto-filler for Wrike Angular forms

const FIELD_MAP_KEY = "wrike_autofill_fields";

function getLabelForInput(input) {
  // Method 1: Standard label[for=id] association
  if (input.id) {
    const label = document.querySelector(`label[for="${input.id}"]`);
    if (label) return label.textContent.trim();
  }
  // Method 2: aria-labelledby
  const labelledBy = input.getAttribute('aria-labelledby');
  if (labelledBy) {
    const el = document.getElementById(labelledBy);
    if (el) return el.textContent.trim();
  }
  // Method 3: aria-label directly
  const ariaLabel = input.getAttribute('aria-label');
  if (ariaLabel) return ariaLabel.trim();
  // Method 4: placeholder
  if (input.placeholder) return input.placeholder.trim();
  return null;
}

function normalizeKey(text) {
  // "Name *" -> "name", "Email *" -> "email"
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

function setNativeValue(input, value) {
  // Trigger Angular/React change detection properly
  const proto = input.tagName === 'TEXTAREA'
    ? window.HTMLTextAreaElement.prototype
    : window.HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  if (setter) {
    setter.call(input, value);
  } else {
    input.value = value;
  }
  input.dispatchEvent(new Event('input',  { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
  // Angular also listens for these:
  input.dispatchEvent(new KeyboardEvent('keydown',  { bubbles: true }));
  input.dispatchEvent(new KeyboardEvent('keyup',    { bubbles: true }));
}

function fillInputs(savedFields) {
  const inputs = document.querySelectorAll('input[type="text"], input[type="email"], input:not([type]), textarea');
  inputs.forEach(input => {
    // Skip hidden / reCAPTCHA fields
    if (input.name === 'g-recaptcha-response') return;
    if (input.type === 'hidden') return;

    const rawLabel = getLabelForInput(input);
    if (!rawLabel) return;

    const key = normalizeKey(rawLabel);
    if (savedFields[key] === undefined || savedFields[key] === '') return;

    const current = input.value || '';
    if (current.trim() !== '') return; // don't overwrite user input

    setNativeValue(input, savedFields[key]);
  });
}

function init() {
  chrome.storage.sync.get([FIELD_MAP_KEY], result => {
    const savedFields = result[FIELD_MAP_KEY] || {};
    if (Object.keys(savedFields).length === 0) return;

    // Fill immediately on load
    fillInputs(savedFields);

    // Re-fill when new form steps appear, but debounced to avoid quota hammering
    let debounceTimer = null;
    const observer = new MutationObserver(() => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => fillInputs(savedFields), 300);
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}