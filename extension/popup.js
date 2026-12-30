(async () => {
  const keys = { expand: true, strip: true };
  const values = await chrome.storage.local.get(keys);
  for (const key of Object.keys(keys)) {
    const input = document.getElementById(key);
    input.checked = values[key];
    input.disabled = false;
    input.addEventListener('change', () => chrome.storage.local.set({ [key]: input.checked }));
  }
})();
