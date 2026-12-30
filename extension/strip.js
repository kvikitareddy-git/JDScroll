// Only fixed UI strings enter the template. All employer text is assigned as text.
const JDStrip = (() => {
  const css = `
    :host { all:initial; display:block; width:100%; box-sizing:border-box; margin:14px 0 18px;
      --ink:#142e2b; --soft:#38625d; --edge:#c6dfd9; --paper:#f3faf7; --accent:#086459; --rule:#d9ebe5;
      font: 14px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif; color:var(--ink); text-align:left; }
    @media(prefers-color-scheme:dark) {
      :host { --ink:#e4f4ee; --soft:#a3cfc4; --edge:#355d55; --paper:#132e2a; --accent:#94e7c9; --rule:#284741; }
    }
    details { background:var(--paper); border:1px solid var(--edge); border-radius:12px; }
    summary { display:flex; align-items:center; cursor:pointer; list-style:none; gap:8px; padding:11px 15px;
      color:var(--accent); font-weight:700; border-radius:12px; }
    summary::-webkit-details-marker { display:none }
    summary span { font-size:12px; color:var(--soft); margin-left:auto; font-weight:500; }
    summary:after { content:""; width:6px; height:6px; border-right:1.6px solid; border-bottom:1.6px solid;
      transform:rotate(45deg); margin:-3px 2px 0 6px }
    details[open] summary:after { transform:rotate(225deg); margin-top:3px; }
    dl { margin:0; padding:0 15px 4px; }
    div { display:grid; grid-template-columns:100px 1fr; gap:8px; align-items:baseline; border-top:1px solid var(--rule); padding:9px 0; }
    dt { color:var(--soft); font-size:13px; font-weight:600; }
    dd { margin:0; min-width:0; overflow-wrap:anywhere; }
    p { margin:0; white-space:pre-line; }
    button { font:inherit; font-size:12px; font-weight:650; padding:3px 0; margin:1px 0 0; border:0; background:none;
      color:var(--accent); cursor:pointer; text-decoration:underline; text-underline-offset:2px; }
    :focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
    @media(max-width:520px) { div { grid-template-columns:1fr; gap:2px; } summary span {display:none} }
  `;
  function build(groups, collapsed, onToggle) {
    const host = document.createElement('div');
    host.dataset.jdscroll = '';
    const root = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = css;
    const details = document.createElement('details');
    details.open = !collapsed;
    details.addEventListener('toggle', () => onToggle(!details.open));
    const head = document.createElement('summary');
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('width','19');
    icon.setAttribute('height','19');
    icon.setAttribute('viewBox','0 0 20 20');
    icon.setAttribute('aria-hidden','true');
    const path = document.createElementNS(icon.namespaceURI, 'path');
    path.setAttribute('d','M2.5 3.5h15M2.5 8h11M2.5 12.5l7.5 5 7.5-5');
    path.setAttribute('fill','none');
    path.setAttribute('stroke','currentColor');
    path.setAttribute('stroke-linecap','round');
    path.setAttribute('stroke-width','2');
    icon.append(path);
    const caption = document.createElement('span');
    caption.textContent = 'From this description';
    head.append(icon, 'JDScroll', caption);
    const list = document.createElement('dl');
    for (const {name, quotes} of groups) {
      const row = document.createElement('div');
      const label = document.createElement('dt');
      label.textContent = name;
      const value = document.createElement('dd');
      const quote = document.createElement('p');
      quote.textContent = quotes[0];
      value.append(quote);
      if (quotes.length > 1) {
        const button = document.createElement('button');
        button.type = 'button';
        const original = 'Show ' + (quotes.length - 1) + ' more';
        button.textContent = original;
        button.setAttribute('aria-expanded','false');
        button.addEventListener('click', () => {
          const show = button.getAttribute('aria-expanded') === 'false';
          quote.textContent = show ? quotes.join('\n') : quotes[0];
          button.setAttribute('aria-expanded', String(show));
          button.textContent = show ? 'Show fewer' : original;
        });
        value.append(button);
      }
      row.append(label, value);
      list.append(row);
    }
    details.append(head, list);
    root.append(style, details);
    return host;
  }
  return { build };
})();
