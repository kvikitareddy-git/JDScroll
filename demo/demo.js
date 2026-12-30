// Fictional examples. The page swaps one job pane in place, just like a search UI.
const jobs = [
  {
    role: 'QA Engineer', company: 'Maplework', city: 'Bengaluru',
    start: 'Help us test the checkout experience for independent shops. You’ll plan test cases, reproduce bugs and work with developers',
    end: ' to verify fixes before each release.',
    details: ['We welcome applicants with 0–2 years of testing experience.',
      'Hybrid, with two days a week in the office.',
      'Working hours are 9:30 am to 6:30 pm IST.',
      'You’ll use SQL to check order data and document regression tests in Jira.']
  },
  {
    role: 'Data Analyst', company: 'Orbitfield', city: 'Pune',
    start: 'Our operations team uses weekly reports to plan deliveries. You’ll clean order data, investigate delays and build',
    end: ' dashboards that show which routes need attention.',
    details: ['At least 1 year of experience with SQL is required.',
      'This position is fully remote within India.',
      'Two years of experience with Power BI is preferred.',
      'You’ll present the findings to the operations team each Friday.']
  },
  {
    role: 'Support Associate', company: 'Petalway', city: 'Hyderabad',
    start: 'Join our customer support team to help merchants set up their first online store. You’ll respond to customers by chat',
    end: ' and guide them through payments and returns.',
    details: ['Freshers are welcome to apply.', 'This is an on-site role in Hyderabad.',
      'The team works rotational shifts, including weekends.',
      'Training includes practice with support tickets and live product walkthroughs.']
  }
];
let current = 0;
const enabled = document.getElementById('enabled');
const reader = JDReader.create(() => 'sample-' + current);
const nav = document.querySelector('nav');
const box = document.querySelector('[data-testid="expandable-text-box"]');
function render() {
  const job = jobs[current];
  document.getElementById('role').textContent = job.role;
  document.getElementById('company').textContent = job.company + ' · ' + job.city;
  [...nav.children].forEach((el, i) => el.setAttribute('aria-pressed', String(i === current)));
  function draw(open) {
    const p = document.createElement('p');
    p.textContent = job.start + (open ? job.end : '');
    const action = document.createElement('button');
    action.dataset.testid = 'expandable-text-button';
    action.textContent = open ? 'Show less' : '… more';
    action.setAttribute('aria-expanded', String(open));
    action.addEventListener('click', () => draw(!open));
    box.replaceChildren(p);
    if (open) {
      for (const line of job.details) {
        const block = document.createElement('p');
        block.textContent = line;
        box.append(block);
      }
      box.append(action);
    } else p.append(' ', action);
  }
  draw(false);
  enabled.nextElementSibling.textContent = enabled.checked ? 'Extension on' : 'Extension off';
  reader.start({ expand: enabled.checked, strip: enabled.checked });
}
jobs.forEach((job, i) => {
  const btn = document.createElement('button');
  btn.className = 'job';
  const icon = document.createElement('span');
  icon.className = 'icon';
  icon.setAttribute('aria-hidden','true');
  icon.textContent = job.company[0];
  const label = document.createElement('span');
  label.textContent = job.role;
  const caption = document.createElement('small');
  caption.textContent = job.company + ' · ' + job.city;
  label.append(caption);
  btn.append(icon, label);
  btn.addEventListener('click', () => {
    if (current !== i) { current = i; render(); }
  });
  nav.append(btn);
});
enabled.addEventListener('change', render);
render();
