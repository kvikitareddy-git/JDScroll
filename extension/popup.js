(async () => {
  const messages = {
    disconnected: ['No connection to this tab', 'Open LinkedIn Jobs and refresh once. If this stays, check JDScroll’s site access in Chrome.', true],
    outside: ['LinkedIn is connected', 'Go to Jobs and select a listing. JDScroll skips regular feed posts.'],
    loading: ['Connecting…', 'Waiting for the page to load.'],
    waiting: ['Waiting for a job', 'Select a listing. If “About the job” is already visible, this layout may be different.', true],
    paused: ['Both features are off', 'Enable a switch below to start.'],
    manual: ['Auto-expand is off', 'Open the description yourself or turn on Auto-expand.'],
    opening: ['Opening the description…', 'Checking the “more” button.'],
    folded: ['Description folded', 'Open it again manually or select another job to resume.'],
    stuck: ['“More” is still visible', 'The button did not respond. Try opening it manually on this listing.', true],
    strip: ['Reading strip visible', 'Look under “About the job” for matching lines.'],
    found: ['Description detected', 'No collapsed button detected. The strip only shows matching lines when enabled.'],
    unmatched: ['Job section detected', 'No matching “more” control found. The text may already be open or the layout may differ.']
  };
  async function checkTab() {
    let state = 'disconnected';
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const response = await chrome.tabs.sendMessage(tab.id, { type: 'jdscroll-status' }, { frameId: 0 });
      if (Object.hasOwn(messages, response?.state)) state = response.state;
    } catch {
      // Chrome has no receiver on unrelated tabs or tabs opened before installation.
    }
    const [title, tip, action = false] = messages[state];
    document.getElementById('health').dataset.action = String(action);
    document.getElementById('status').textContent = title;
    document.getElementById('tip').textContent = tip;
  }

  const keys = { expand: true, strip: true };
  const values = await chrome.storage.local.get(keys);
  for (const key of Object.keys(keys)) {
    const input = document.getElementById(key);
    input.checked = values[key];
    input.disabled = false;
    input.addEventListener('change', async () => {
      await chrome.storage.local.set({ [key]: input.checked });
      setTimeout(checkTab, 250);
    });
  }
  await checkTab();
  // The browser closes the popup and clears this timer when focus leaves it.
  setInterval(checkTab, 1500);
})();
