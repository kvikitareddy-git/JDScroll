// The browser extension and the offline demo share this reader.
const JDReader = (() => {
  const headingSelector = 'h1,h2,h3,h4,h5,h6,[role="heading"]';
  const regionSelector = [
    '.jobs-description__container', '.jobs-description', '.jobs-box__html-content',
    '.description__text', '.jobs-description-content__text', '[data-testid="job-description"]',
    '[data-test-job-description]', '[componentkey*="jobdescription" i]'
  ].join(',');
  const textSelector = '#job-details,.show-more-less-html__markup,[data-testid="expandable-text-box"],.jobs-description-content__text';
  const moreSelector = [
    '[data-testid="expandable-text-button"]', '.jobs-description__footer-button',
    '.show-more-less-html__button--more', '.inline-show-more-text__button',
    'button', '[role="button"]'
  ].join(',');
  const forbidden = 'nav,aside,form,[role="menu"],[role="menubar"],[role="listbox"],[contenteditable="true"],[inert],[hidden]';
  const normalize = s => (s || '').replace(/[\u200b-\u200f\ufeff]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  const isHeading = el => /^about (?:the|this) job$|^job description$/.test(normalize(el.textContent));
  const visible = el => el && !el.closest(forbidden) && !el.parentElement?.closest('[aria-hidden="true"]')
    && el.getClientRects().length > 0 && getComputedStyle(el).visibility === 'visible'
    && (typeof el.checkVisibility !== 'function' || el.checkVisibility({ opacityProperty: true }));

  // Do not look past the next section heading or into a neighbouring card.
  function inDescription(el, title) {
    if (!title) return true;
    if (el.closest('header,footer,[role="toolbar"]') && !el.closest('.jobs-description__footer-button')) return false;
    if (!(title.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)) return false;
    if (title.closest('section,article') !== el.closest('section,article')) return false;
    const parent = title.closest('section,article') || title.closest('main,[role="main"]');
    for (const other of parent?.querySelectorAll(headingSelector) || []) {
      if (other === title || other.contains(title) || title.contains(other)) continue;
      if ((title.compareDocumentPosition(other) & 4) && (other.compareDocumentPosition(el) & 4)
          && !other.closest(textSelector)) return false;
    }
    return true;
  }

  function canOpen(el) {
    if (!visible(el) || el.matches(':disabled,[aria-disabled="true"],[aria-expanded="true"],[aria-haspopup]:not([aria-haspopup="false"]),[form],[download]')) return false;
    if (el.closest('a[href]:not([href="#"]),[role="menuitem"],[aria-haspopup="menu"]')) return false;
    if (!el.matches('button,[role="button"],[data-testid="expandable-text-button"]')) return false;
    const label = normalize(el.getAttribute('aria-label'));
    const text = normalize(el.innerText || el.textContent);
    const more = /^(?:(?:\.{2,}|…)\s*)?(?:(?:read|see|show|view) )?more(?: (?:of )?(?:(?:the|this) )?(?:job )?description| about (?:the|this) job)?[.…]*$/;
    const descriptive = /^(?:expand|show (?:the )?full|read (?:the )?full) (?:job )?description$/;
    if (label && !more.test(label) && !descriptive.test(label) && !/^(?:see|show|read) more (?:text|content)$/.test(label)) return false;
    if (text && !more.test(text) && !descriptive.test(text)) return false;
    if (!text && !descriptive.test(label) && !more.test(label)) return false;
    if ((text || label) === 'more' && !el.closest('[data-testid="expandable-text-box"],.jobs-description__footer-button,.inline-show-more-text,.show-more-less-html')
        && !el.matches('[data-testid="expandable-text-button"],[aria-expanded="false"]')) return false;
    return true;
  }

  function locate() {
    const titles = [...document.querySelectorAll(headingSelector)].filter(isHeading);
    if (!titles.some(visible)) {
      // Some versions render the heading as plain text instead of an h2.
      for (const el of document.querySelectorAll('main p,main span,main div,[role="main"] p,[role="main"] span')) {
        if (el.childElementCount === 0 && isHeading(el)) titles.push(el);
      }
    }
    for (const title of titles) {
      if (!visible(title)) continue;
      let scope = title.parentElement;
      for (let i = 0; scope && i < 6 && !scope.matches('main,body,html,[role="main"]'); i++, scope = scope.parentElement) {
        const inside = el => inDescription(el, title) && visible(el);
        const box = [...scope.querySelectorAll(textSelector)].find(inside);
        const button = [...scope.querySelectorAll(moreSelector)].find(el => inDescription(el, title) && canOpen(el));
        if (box || button) {
          // A classic #job-details div may have a separate expansion footer.
          const footer = scope.closest('.jobs-description__container,.jobs-description,.description__text');
          const extra = !button && footer && [...footer.querySelectorAll(moreSelector)]
            .find(el => inDescription(el, title) && canOpen(el));
          const content = box || (button.closest('p')?.innerText.length > 65 ? button.closest('p') : scope);
          return { title, scope: extra ? footer : scope, content, button: button || extra };
        }
        if (scope.matches('section,article')) break;
      }
      const card = title.closest('section,article');
      if (card && card.querySelectorAll(headingSelector).length === 1) {
        return { title, scope: card, content: card };
      }
    }
    // Older layouts have stable description classes, including signed-out job pages.
    const content = [...document.querySelectorAll('#job-details,.jobs-description-content__text,.description__text .show-more-less-html__markup')].find(visible);
    if (!content) return null;
    const scope = content.closest('.jobs-description__container,.jobs-description,.description__text') ||
        content.closest(regionSelector) || content;
    const button = [...scope.querySelectorAll(moreSelector)].find(canOpen);
    return { scope, content, button };
  }

  function create(jobKey) {
    let settings, key = '', timer, host, lastText, previousContent, collapsed = false;
    let held = false, attempts = new WeakMap(), total = 0;
    const observer = new MutationObserver(schedule);
    function removeStrip() {
      host?.remove();
      host = previousContent = lastText = undefined;
    }
    function schedule() {
      if (!timer) timer = setTimeout(scan, 90);
    }
    function reset() {
      removeStrip();
      held = false;
      attempts = new WeakMap();
      total = 0;
    }
    function route() {
      const next = jobKey();
      if (key !== next) {
        reset();
        key = next;
      }
      observer.disconnect();
      if (key && (settings.expand || settings.strip)) {
        observer.observe(document.documentElement, {
          subtree: true, childList: true, characterData: true, attributes: true,
          attributeFilter: ['hidden','class','aria-expanded','aria-hidden','disabled','aria-disabled','data-testid']
        });
        schedule();
      } else removeStrip();
    }
    function scan() {
      timer = 0;
      if (jobKey() !== key) return route();
      if (!key || document.hidden || (!settings.expand && !settings.strip)) return;
      const result = locate();
      if (!result) return removeStrip();
      const { content, title, button } = result;
      if (button && settings.expand && !held && total < 4) {
        const prior = attempts.get(button);
        if (!prior || (prior.count === 1 && performance.now() >= prior.retryAfter)) {
          attempts.set(button, { count: prior ? 2 : 1, retryAfter: performance.now() + 700 });
          total++;
          button.click();
          // One delayed retry covers controls that appeared before the page was ready.
          if (!prior) setTimeout(schedule, 750);
          schedule();
          return;
        }
      }
      if (!settings.strip) return removeStrip();
      const text = content.innerText;
      if (previousContent === content && text === lastText && (!host || host.isConnected)) return;
      removeStrip();
      previousContent = content;
      lastText = text;
      const groups = JDLines.find(text);
      if (!groups.length) return;
      host = JDStrip.build(groups, collapsed, value => { collapsed = value; });
      if (title) {
        const anchor = title.closest('h1,h2,h3,h4,h5,h6,p,[role="heading"]') || title;
        anchor.after(host);
      } else content.before(host);
    }
    // A user who deliberately folds the description gets the final say for this job.
    function onClick(event) {
      if (!event.isTrusted || !key) return;
      const target = event.target.closest?.(moreSelector);
      if (!target) return;
      const block = locate();
      if (!block?.scope.contains(target)) return;
      const text = normalize(target.innerText || target.getAttribute('aria-label'));
      if (/^(?:(?:read|show|see) )?less$|^collapse (?:job )?description$/.test(text)) held = true;
    }
    function start(options) {
      if (!settings) {
        window.navigation?.addEventListener('currententrychange', route);
        window.addEventListener('popstate', route);
        window.addEventListener('pageshow', route);
        document.addEventListener('visibilitychange', route);
        document.addEventListener('click', onClick, true);
      }
      if (options.expand && !settings?.expand) reset();
      settings = { ...options };
      route();
    }
    return { start, refresh: route };
  }
  return { create };
})();
