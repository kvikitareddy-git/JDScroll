"""Browser tests on local HTML fixtures. No network or LinkedIn account needed."""
import json
import os
from pathlib import Path
import unittest

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
EXT = ROOT / "extension"
MANIFEST = json.loads((EXT / "manifest.json").read_text())
STORAGE = """window.chrome = window.chrome || {};
chrome.runtime = { id: 'fixture', onMessage: {addListener(fn) { window.answer = fn; }} };
window.getStatus = () => {
  let reply;
  window.answer({type:'jdscroll-status'}, {id:'fixture'}, r=>{reply=r});
  return reply;
};
chrome.storage = {
  local: {
    get: async defaults => ({...defaults, ...window.saved}),
    set: async values => {
      window.saved = {...window.saved, ...values};
      window.onSettings?.(Object.fromEntries(Object.entries(values).map(
        ([key, newValue]) => [key, {newValue}])), 'local');
    }
  },
  onChanged: {addListener(fn) {window.onSettings=fn;}}
};"""
BUTTON = '''<button data-testid="expandable-text-button" aria-expanded="false"
  onclick="this.textContent='Show less'; this.setAttribute('aria-expanded','true');
  this.parentElement.querySelector('p').hidden=false;">… more</button>'''
FIXTURE = f"""<section><h2>About the job</h2>
<div data-testid="expandable-text-box">Join our product team
<p hidden>Hybrid role. Night shifts. 0–2 years of testing experience.</p>
{BUTTON}</div></section>"""


class TestReader(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch(
            executable_path=os.getenv("CHROMIUM_BIN"),
            args=json.loads(os.getenv("CHROMIUM_ARGS", "[]")))
        cls.context = cls.browser.new_context(color_scheme="light")
        cls.context.route("**/www.linkedin.com/**", lambda route: route.fulfill(
            content_type="text/html", body="<!doctype html><html><body><main></main></body></html>"))

    @classmethod
    def tearDownClass(cls):
        cls.context.close()
        cls.browser.close()
        cls.pw.stop()

    def setUp(self):
        self.page = self.context.new_page()
        self.page.set_default_timeout(2200)
        self.errors = []
        self.page.on("pageerror", lambda err: self.errors.append(str(err)))

    def tearDown(self):
        self.page.close()
        self.assertEqual(self.errors, [])

    def load(self, html, path="/jobs/view/555", saved=None):
        p = self.page
        p.goto("https://www.linkedin.com" + path)
        p.locator("main").evaluate("(el,html)=>el.innerHTML=html", html)
        p.evaluate("prefs => window.saved = prefs", saved or {})
        p.add_script_tag(content=STORAGE)
        for script in MANIFEST["content_scripts"][0]["js"]:
            p.add_script_tag(path=EXT / script)

    def test_manifest(self):
        self.assertEqual(MANIFEST["manifest_version"], 3)
        self.assertEqual(MANIFEST["permissions"], ["storage"])
        self.assertEqual(MANIFEST["content_scripts"][0]["matches"], ["https://www.linkedin.com/*"])
        for file in [*MANIFEST["icons"].values(), MANIFEST["action"]["default_popup"],
                     *MANIFEST["content_scripts"][0]["js"]]:
            self.assertTrue((EXT / file).is_file(), file)

    def test_opens_and_extracts(self):
        self.load(FIXTURE)
        p = self.page
        p.locator("[data-jdscroll] dl").wait_for()
        self.assertEqual(p.locator("[data-jdscroll] dd").all_inner_texts(),
                         ["0–2 years of testing experience.", "Hybrid role.", "Night shifts."])
        self.assertEqual(p.locator("button").inner_text(), "Show less")
        self.assertEqual(p.evaluate("window.scrollY"), 0)

    def test_legacy_footer_and_signed_out_layout(self):
        self.load('''<div class="description__text"><div class="show-more-less-html__markup">
          Entry-level opportunity.</div><button class="show-more-less-html__button--more"
          onclick="this.remove()">Show more</button></div>''')
        self.page.locator("[data-jdscroll] dl").wait_for()
        self.assertEqual(self.page.locator("button").count(), 0)

    def test_aria_hidden_inline_control_and_plain_heading(self):
        self.load('''<section><p><span>About the job</span></p>
          <p data-testid="expandable-text-box">Remote work is possible.
          <span aria-hidden="true" data-testid="expandable-text-button"
          onclick="this.remove()"><span>...</span> more</span></p></section>''')
        self.page.locator("[data-jdscroll] dl").wait_for()
        self.assertEqual(self.page.locator('[data-testid="expandable-text-button"]').count(), 0)

    def test_delayed_job_and_same_tab_navigation(self):
        p = self.page
        self.load(FIXTURE, "/feed/")
        p.wait_for_timeout(250)
        self.assertEqual(p.locator("button").inner_text(), "… more")
        p.evaluate("history.pushState({}, '', '/jobs/search/?currentJobId=11')")
        p.locator("[data-jdscroll] dl").wait_for()
        p.evaluate("history.replaceState({}, '', '/jobs/search/?currentJobId=12')")
        p.locator("main").evaluate("e => e.replaceChildren()")
        p.wait_for_timeout(260)
        p.locator("main").evaluate("(el,s)=>el.innerHTML=s", FIXTURE.replace("Hybrid", "On-site"))
        p.locator("[data-jdscroll] dl").wait_for()
        self.assertEqual(p.locator("[data-jdscroll]").count(), 1)
        self.assertIn("On-site", p.locator("dl").inner_text())
        self.assertNotIn("Hybrid", p.locator("dl").inner_text())
        p.evaluate("history.pushState({}, '', '/feed/')")
        p.locator("[data-jdscroll]").wait_for(state="detached")

    def test_ignores_menus_forms_and_other_sections(self):
        self.load('''<section><h2>About the job</h2>
        <div data-testid="expandable-text-box">
          <button aria-haspopup="menu">More</button><button aria-label="More actions">… more</button>
          <button>Apply</button><button>Save</button><button>Show less</button>
          <button aria-expanded="true">See more</button><button disabled>Show more</button>
          <button hidden>show more</button><form><button>Read more</button></form>
          <a role="button" href="/jobs/">Show more</a></div></section>
        <section><h2>About the company</h2><button>Show more</button></section>''')
        p = self.page
        p.evaluate("""window.clicks=0;document.addEventListener('click', e => {
          e.preventDefault();window.clicks++;
        },true)""")
        p.wait_for_timeout(420)
        self.assertEqual(p.evaluate("window.clicks"), 0)
        self.assertEqual(p.locator("[data-jdscroll]").count(), 0)

    def test_unresponsive_control_has_bounded_retry(self):
        self.load('''<section><h2>About the job</h2><div id="job-details">
          <button data-count="0" onclick="this.dataset.count++">Show more</button></div></section>''')
        self.page.wait_for_timeout(1300)
        self.assertEqual(self.page.locator("button").get_attribute("data-count"), "2")

    def test_switches_independent(self):
        self.load(FIXTURE, saved={"expand": False})
        p = self.page
        p.wait_for_timeout(260)
        self.assertEqual(p.locator("button").inner_text(), "… more")
        p.evaluate("chrome.storage.local.set({strip:false,expand:true})")
        p.get_by_text("Show less").wait_for()
        self.assertEqual(p.locator("[data-jdscroll]").count(), 0)
        p.evaluate("chrome.storage.local.set({strip:true})")
        p.locator("[data-jdscroll] dl").wait_for()
        p.evaluate("chrome.storage.local.set({strip:false})")
        p.locator("[data-jdscroll]").wait_for(state="detached")

    def test_demo_user_collapse_and_next_job(self):
        p = self.page
        p.goto((ROOT / 'demo/index.html').as_uri())
        p.get_by_text("Show less").click()
        p.wait_for_timeout(1050)
        self.assertTrue(p.get_by_text("… more").is_visible())
        p.get_by_role("button", name="Data Analyst", exact=False).click()
        p.get_by_text("Show 1 more").click()
        self.assertIn("Two years of experience", p.locator("dl").inner_text())
        self.assertNotIn("Shifts", p.locator("dl").inner_text())
        p.get_by_text("Show fewer").click()
        p.locator("summary").click()
        self.assertFalse(p.locator("dl").is_visible())

    def test_text_is_safe_and_no_empty_strip(self):
        self.load('''<section><h2>About the job</h2><div id="job-details">
          We have 30 years of experience. You will support remote servers.
          We are making a shift to cloud technology.</div></section>''')
        p = self.page
        p.wait_for_timeout(300)
        self.assertEqual(p.locator("[data-jdscroll]").count(), 0)
        p.locator("#job-details").evaluate("""el=>el.textContent='Work from home. <img onerror=alert(1)> Night shift.'""")
        p.locator("dl").wait_for()
        self.assertEqual(p.locator("dl img").count(), 0)
        self.assertIn("<img", p.locator("dl").inner_text())

    def test_popup(self):
        p = self.page
        p.add_init_script(STORAGE)
        p.goto((EXT / "popup.html").as_uri())
        self.assertTrue(p.locator("#expand").is_checked())
        p.locator("#strip").click()
        self.assertEqual(p.evaluate("window.saved"), {"strip": False})


    def test_more_inside_button_layout_with_label(self):
        self.load('''<section><h2>About the job</h2><div data-testid="expandable-text-box">
          A great opportunity for freshers.
          <button data-testid="expandable-text-button" aria-label="Click to expand text"
            aria-hidden="true" onclick="this.remove()"><span>…</span> more</button></div></section>''')
        self.page.locator("button").wait_for(state="detached",timeout=700)

    def test_more_in_plain_span(self):
        self.load('''<section><h2>About the job</h2><div data-testid="expandable-text-box">
          Join our tech team as it grows.
          <span id="link" onclick="this.remove()"><span>…</span> more</span></div></section>''')
        self.page.locator("#link").wait_for(state="detached",timeout=700)

    def test_embedded_job(self):
        self.load('''<div><h2>About the job</h2>
        <section><div data-testid="expandable-text-box"><p>We are hiring.</p>
        <button data-testid="expandable-text-button" onclick="this.remove()">… more</button></div></section></div>''')
        self.page.locator('button').wait_for(state="detached",timeout=700)

    def test_no_heading_element_or_main(self):
        self.load('<div><div><span>About the job</span></div><div data-testid="expandable-text-box">Ready for a hybrid role? <button data-testid="expandable-text-button" onclick="this.remove()">… more</button></div></div>')
        self.page.evaluate("""document.querySelector('main').replaceWith(...document.querySelector('main').childNodes)""")
        self.page.locator("button").wait_for(state="detached",timeout=700)

    def test_leave_other_hidden_and_menu_controls_alone(self):
        self.load('''<section><h2>About the job</h2>
        <div data-testid="expandable-text-box"><button aria-label="More actions"><span>… more</span></button>
        <a href="/jobs/"><span>… more</span></a><span hidden>… more</span>
        <button aria-disabled="true"><span>… more</span></button></div>
        <section><h3>About the company</h3><div data-testid="expandable-text-box">
        <button data-testid="expandable-text-button">… more</button></div></section></section>''')
        self.page.evaluate("window.clicks=0;document.addEventListener('click', e=>{e.preventDefault();window.clicks++},true)")
        self.page.wait_for_timeout(380)
        self.assertEqual(self.page.evaluate("window.clicks"),0)


    def test_status_reports_codes_only(self):
        self.load(FIXTURE, "/feed/")
        p = self.page
        self.assertEqual(p.evaluate("getStatus()"), {"state": "outside"})
        p.evaluate("history.pushState({}, '', '/jobs/view/18')")
        p.locator("[data-jdscroll] dl").wait_for()
        self.assertEqual(p.evaluate("getStatus()"), {"state": "strip"})
        p.locator("main").evaluate("e=>e.replaceChildren()")
        self.assertEqual(p.evaluate("getStatus()"), {"state": "waiting"})

    def test_popup_without_tab_connection(self):
        p = self.page
        p.add_init_script(STORAGE)
        p.goto((EXT / "popup.html").as_uri())
        p.get_by_text('No connection to this tab').wait_for()
        self.assertIn('refresh',p.locator('#tip').inner_text())

    def test_popup_with_connected_tab(self):
        p = self.page
        p.add_init_script(STORAGE + """
          chrome.tabs={query:async()=>[{id:7}],sendMessage:async(id,msg,opt)=>
            ({state:id===7 && msg.type==='jdscroll-status' && opt.frameId===0?'strip':'waiting'})};
        """)
        p.goto((EXT / "popup.html").as_uri())
        p.get_by_text('Reading strip visible').wait_for()
        self.assertIn('About the job',p.locator('#tip').inner_text())


if __name__ == "__main__":
    unittest.main(verbosity=2)
