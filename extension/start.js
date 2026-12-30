(() => {
  // LinkedIn can move from the feed to Jobs without reloading the document.
  const settings = { expand: true, strip: true };
  const reader = JDReader.create(() => {
    const url = new URL(location.href);
    if (!/^\/jobs(?:\/|$)/.test(url.pathname)) return "";
    return url.searchParams.get("currentJobId") || url.pathname;
  });
  chrome.runtime?.onMessage?.addListener((message, sender, respond) => {
    if (message?.type !== 'jdscroll-status' || sender.id !== chrome.runtime.id) return;
    respond({ state: reader.status() });
  });
  chrome.storage.local.get(settings).then(saved => {
    Object.assign(settings, saved);
    reader.start(settings);
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      for (const key of Object.keys(settings)) {
        if (changes[key]) settings[key] = changes[key].newValue ?? true;
      }
      reader.start(settings);
    });
  });
})();
