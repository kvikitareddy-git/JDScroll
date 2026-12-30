# JDScroll

**Open a job and start reading.** JDScroll expands **About the job** on supported LinkedIn Jobs pages in desktop Chrome and Edge. A small reading strip brings the employer’s wording about experience, work mode and shifts to the top.

![JDScroll offline demo showing an expanded QA Engineer role with experience, hybrid work and working hours](docs/reader.png)

## Try it offline

Download the project using **Code → Download ZIP**, extract it and open [demo/index.html](demo/index.html) in a browser. No installation, login or build step is needed for the demo. All screenshots here use fictional listings.

1. Switch **Extension off** to see the shortened preview. Switch it back on and watch the rest of the description appear.
2. Select **Data Analyst** and choose **Show 1 more**. The job requires one year of SQL experience and prefers two years of Power BI experience. Both lines keep those qualifications in context.
3. Select **Support Associate**. The strip updates with the new role’s shift details. Use **Show less** to fold the job yourself.

| Original preview | Toolbar settings |
| --- | --- |
| ![The QA job cuts off at the more button](docs/preview.png) | <img src="docs/settings.png" width="300" alt="Separate switches for automatic expansion and the reading strip"> |

## Install on a laptop or desktop

> **Before using it on LinkedIn**
>
> LinkedIn restricts extensions that change its pages or automate activity. Using JDScroll on the site may put your account at risk. Review [LinkedIn’s rules](https://www.linkedin.com/legal/user-agreement) first. The offline demo works independently of LinkedIn.

1. Keep the extracted project in a permanent folder.
2. Open `chrome://extensions` in Chrome or `edge://extensions` in Edge.
3. Turn on **Developer mode** and choose **Load unpacked**.
4. Select the [extension](extension) folder that contains `manifest.json`.
5. Refresh any open LinkedIn tabs. Open **Jobs** and select a listing.

Choose **JDScroll** in the browser’s extensions menu to change either switch. Turn off **Reading strip** if you just want full descriptions. Turning off **Auto-expand** leaves the current description as it is and stops future clicks. To uninstall, choose **Remove** on the extensions page and reload LinkedIn.

## Check the connection

Open the toolbar popup **from the tab with your job listing**. Version 1.1 shows which part of the page it can detect.

| Popup message | What to do |
| --- | --- |
| No connection to this tab | Refresh the LinkedIn tab. Under your browser’s extension settings, check that JDScroll can run on www.linkedin.com. |
| LinkedIn is connected | Select a job inside LinkedIn Jobs. Feed posts are skipped. |
| Waiting for a job | Open a listing. If you already see the description, the page may use an unsupported layout. |
| Reading strip visible | Look below **About the job**. Collapse the strip at any time. |
| “More” is still visible | Expand this job manually. JDScroll limits retries if the button does not respond. |

**Upgrading from version 1.0**

Replace the contents of the existing extension folder with the latest files, click the extension’s reload icon in Chrome or Edge, then refresh LinkedIn. Keep only one version enabled.

## Why show the original lines?

A single number can hide the difference between a requirement and a preference. JDScroll keeps the original sentences together. Open the strip to see more matches or collapse it to make room for the full description. A missing row means the text matcher found no clear match.

<img src="docs/excerpts.png" width="665" alt="A Data Analyst example with both the required SQL experience and the preferred Power BI experience shown">

## How it works

- [Page detection](extension/start.js) handles switching from the feed to Jobs without a full reload. Chrome grants the content script access to `https://www.linkedin.com/*` for that reason. The reader is active only on Jobs routes.
- [The reader](extension/reader.js) watches for a new description using a MutationObserver. It checks the heading, location, visibility and wording of the control. It skips menus, forms and navigation links. Retries are limited, and manually folding a description pauses expansion for that job.
- [The text matcher](extension/lines.js) uses local English-language rules. [The strip](extension/strip.js) displays matched excerpts as text inside a shadow root, keeping its styles separate from the page.
- The extension saves two on/off values in local browser storage. While the popup is open, the reader returns a short status code to the popup on the same device. It has no backend, analytics or external API calls. It does not save job text, apply for jobs or send messages. LinkedIn can still observe activity on its own pages.

## Testing

The browser tests load the same content scripts, in manifest order, against local HTML fixtures. Playwright intercepts test page requests and simulates Chrome storage and tab messaging. The tests cover late content, job changes, manual collapse, unrelated controls, retry limits, text handling and the settings popup.

With Python 3.10 or newer, run these commands from the project root.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/test_reader.py
```

## Limitations

This is an independent prototype tested on fixtures and the offline demo. Live LinkedIn layouts, language settings and browser policies can differ. An unfamiliar control may stay collapsed, and keyword matching can miss a detail or pick an unrelated sentence. Check the full description before relying on a match. The LinkedIn mobile app is outside the scope of this extension.

## License

JDScroll is available under the [MIT License](LICENSE). Copyright © 2026 K. Vikita Reddy.
