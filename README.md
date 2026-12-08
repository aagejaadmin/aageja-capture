# AaGeJa Capture Service

Server side of the **Screenshot Library Builder** agent. Signs in to a product's web environment, walks through it (or captures a list of pages) at one exact size, masks email addresses and phone numbers, and keeps the library (images with embedded metadata, `library.json`, and a zip of everything) for 24 hours on links anyone with the link can open.

Separate from content-api so a browser's memory use never touches content production.

## Fewer repeats, pages that did not load, and a browser sites accept (1.14.0)

- **The browser:** the full Chromium (Playwright's `chromium` channel) with the flag that tells pages the browser is automated turned off. 1.13.0 used Playwright's headless build with that flag on, and Cloudflare's check on Make's sign-in page refused it (1 Dec 2026). `CAPTURE_HEADED=1` runs the browser with a window on a virtual screen (Xvfb), closer still to a person's browser. If the virtual screen or the full Chromium cannot start, the service falls back and says so in its log.
- **Repeats:** a menu, list or panel opened on top of a page, and a dialog, are judged by their own content. Exactly the same content as one already captured, on any page, is not kept again: for a dialog its name, controls and words; for something opened on a page, the headings, controls and text on screen that were not on screen before the click, with nothing taken away. Times in words ("an hour ago") count as the same. A walk screenshot that is the same picture as one already kept of the same page address (fewer than 0.05% of the pixels of a quarter-size grey copy differ by more than 24 grey levels) is not kept, but what is on it is still opened. A tab, or a page whose content changed, is judged as in 1.13.0.
- **Pages that did not load:** a page with no text of its own and no large picture is given up to 19 seconds. If a loading sign is still showing then (bars 2 pixels high included), it is not kept and nothing on it is opened; the report names it and the requests the browser refused while it was open. A page that is only sparse is kept, as before.
- **Error pages:** "encountered an error" is an error message, and a page that is little more than one (120 characters of its own text or fewer) is not kept wherever the message sits.
- **Refused requests** are listed with the reason: the rule, the word, and for GraphQL the operation names (never the body or its values).
- **Picture links for live captures:** each screen in `/capture/status` has a `shot_url`, as documents have since 1.12.0, so the agent can describe live screenshots from the picture (agent config v1.7.0).

**1.14.3:** while a capture is queued, running or waiting for sign-in, `/capture/status` answers only the status, `status_line`, `progress`, the counts, `sign_in_url` and `error`: a few hundred bytes instead of the whole record (up to about 700 KB near 100 screenshots), which made the agent's Next on Still Capturing spin. Once the capture is captured, failed or done, the answer is the whole record, as before.

**1.14.2:** in a GraphQL operation name sent without its query text, like, follow, vote, rate, favorite and bookmark (and their un- forms) count only as the name's first word (`LikePost`, `unfollowTraining` are still refused); inside a name they describe something else, as in Sigma's `WorkbookScheduledMaterializationsWorkbookLikeV2`, which loads a data model. Every other write word counts anywhere in a name. A page whose biggest bold text is the site's error message is not kept (Sigma's "We've encountered an error!").

## The user signs in themselves (1.13.0)

- **What:** `/capture/start` with `"sign_in": "self"` and no username or password. The service opens the environment address, and the user signs in on the platform's own page, shown live from the capture's browser (`signin.js`), then clicks Done. The capture carries on in that browser. Covers verification codes, phone approvals, single sign-on and "Just a moment…" checks.
- **While it waits:** `/capture/status` answers `status: "sign_in"`, a `status_line` with the minutes left, and `sign_in_url`. The link carries a random 128-bit key and works only while that capture waits for sign-in; it stops at Done, at the time limit, or when the run ends. The key and the live picture are kept in memory only, never in `job.json` or on disk.
- **The page:** a note on what is and is not kept, the live picture (a JPEG of the page each time the page asks, at most four a second), and Done. Clicks, typed keys, pasted text and scrolling go to the page in order. Done passes once no password box or verification-code box shows.
- **Time limit:** `SIGNIN_WAIT_MINUTES` (default 10). Then the run stops: "No one signed in within 10 minutes. Run the agent again." The 45-minute walk counts from Done.
- **No picture of a sign-in page:** no debug picture is taken during the user's sign-in, and a sign-in page met later is never captured. If the user's sign-in ends during the capture, the run stops with what it has; a walk keeps its Continue link, and the Continue run asks the user to sign in again.
- **Not shown:** a sign-in that opens a new window (it is closed, as always; the page says so). Password-manager autofill does not reach the live picture; copy and paste does.
- Library Ready's "Change the sandbox password" step shows only when a password was entered.

**1.14.1:** the sign-in page tells the user to go back to the agent and click **Next** (the agent's button), not Continue. Text only.

## Screenshots from documents (1.11.0)

**1.12.0:** each documents screen in `/capture/status` has a `shot_url` the agent's Analyze Image block opens, so descriptions are written from the picture, not only from the text read on it. Live captures are unchanged.

**1.12.1:** images stored in the PDF as JPEG are kept. Each is turned into a PNG, so every screenshot in a library is a PNG with its metadata. Before this, every JPEG image was skipped.

- **What:** `/capture/start` with `documents` (up to 10 links to PDF files the agent uploaded) takes the screenshots out of the files instead of capturing a live product. No environment address, no sign-in. `documents.js` does the work; the description step, `library.json`, the zip and the catalog are the same as for a live capture.
- **Which images:** each embedded image whose shorter side is at least 100 pixels, each identical image once, not one that repeats on more than 3 pages (a logo or banner) or fills the whole page (a cover). Each keeps its own size: `library.json` says `"image_size": "original"`. At most 100 a run: a file that would go over waits for the next run, and the Library Ready screen names it.
- **Names:** the folder is the document's title (the PDF's own title, else the file name); the screen is the heading just above the image (text larger than the body text, not a running header). `source_path` is "<title>, page <n>".
- **Text and hiding:** tesseract reads each image at twice its size. What it reads is the screen's labels for the description step. The images are already published in the document, so emails and phone numbers stay as the document shows them; only the user's own Words to Hide are covered with a grey box, where they can be read.
- **Kept:** nothing of the files. The links live in memory only (like a password) and the downloaded files are deleted when the job ends. Files: public `https` only, at most 60 MB, must be a PDF.
- **Library Ready:** Finished (or Not finished, with the files left for the next run), what each file gave, the download and catalog, upload the folder. No sandbox password step. The catalog shows each image at its own size, no wider than the page.
- **Live captures** are unchanged: on the stand-in app the same requests, screenshots (pixel for pixel), metadata, `library.json`, texts and catalog as 1.10.0, also with a documents job running beside them.

## Finished or not, and listed pages in turn (1.10.0)

- **Verdict:** the Library Ready screen, and the PDF's report, start with "Finished." or "Not finished." Not finished says why the run stopped, what is left (the pages listed with nothing opened yet and those partly opened, or, on a walk, how many links and buttons are left and the areas with most) and the one next step: paste the Continue link into Continue From. It replaces "To capture more".
- **Listed pages take turns:** the next screen opened comes from the listed page that has had the fewest opened, so a run that stops at its limit has opened something on every page. Within a page, and on a walk, nearest screens come first, as before.
- **Continue:** a Continue run walks as the earlier run did (listed pages: no links followed) and starts with the pages that have had the least opened.
- **Report:** lists each page listed with what was opened and what was not; on a walk, what is left by area.
- `CAPTURE_WALK_SECONDS` shortens the 45-minute limit on a test machine only.

## Repeats, folders, names and failing clicks (1.9.0)

Each rule reads what any website has (menus, tabs, breadcrumbs, headings), never one product's names or addresses.

- **Repeats:** a breadcrumb trail ("Home / … / the page you came from": an element whose class, id or label says breadcrumb, small and with no headings, tables or forms in it) is left out when screens are compared, so the same screen reached from two pages is kept once.
- **Folders:** the menu group the highlighted menu item sits in: the label of the menu button (a button, `role=button`, `summary`, or a control with `aria-expanded` or `aria-haspopup`) just before the box that holds the item, the outermost one, and only when that box holds fewer links than the whole menu (a ☰ button before the whole menu does not count). Without one, the highlighted item, as before.
- **Names:** screens in one folder that would share a name also get their chosen tab (`role=tab` with `aria-selected`): "Inventory" becomes "AI systems" in the Inventory folder; "Security" becomes "Security – Design-time". A name used once is not changed. An earlier run's names (Continue) count but are not changed.
- **Error pages** also include "You don't have access", "Access not available" and "Permission denied"; headings inside web components are read.
- **Failing clicks:** on one screen, after 3 clicks in a row fail, its other clicks (never its navigation menu) are left for Continue, and the report names the screen. When 6 of the last 10 screens tried failed, the run stops and says so. A control that is no longer there (the page changed) is not a failure.

## Where the capture starts (1.8.0)

- **The URL entered** is where it starts. If it is the site's root, or its sign-in page (the sign-in form is at that address, or the address is named login, sign-in, sso or auth), the capture starts from the page reached after sign-in, as before. Any other URL is a page inside the product: it is opened again after sign-in, so a site that sends every user to its own home page does not decide where the capture starts. Listed menu paths start from that page too.
- **Its folder:** with no pages listed, a capture that starts at the URL entered takes only addresses under that URL's folder (`/app/x/` for `/app/x/home`). Links outside it are not followed and a click that leads outside it is not captured; the report counts them. If the URL opened somewhere else (the site sent it on), there is no limit. A Continue run keeps the first run's folder. The first screen is named by its highlighted menu item, else its heading.
- **Web components:** the walk's control list, each screen's name, headings, labels and controls, what tells screens apart, and the loading check also look inside open shadow roots. A control inside one is clicked again by a CSS path through each host (`host > child`), which Playwright follows. On a page with no shadow roots every result is the same as in 1.7.2. From 1.8.1 the path uses an element's id attribute only: ServiceNow's components report an id with no attribute behind it, which no path can match.
- **Menu groups:** in the navigation, a control that opens a group of menu items (`data-has-children`) is opened like a menu button, so Menus and links finds a side menu's pages.
- **Dialogs** count as open only when they are on screen: a side panel kept off to the right of the page does not hide the page behind it.
- **Tabs that load a page** under the same heading as the page they sit on are named "<page> – <tab>" ("Security – Design-time"), like tabs that do not.

## Many customers at once (1.7.0)

- Up to `CAPTURE_CONCURRENCY` captures (default 10) run at the same time, each in its own browser with its own sign-in. A capture beyond that waits its turn; its status says how many are ahead (`status_line`).
- Measured on a 2-vCPU test machine with the Larkspur stand-in: 4 captures at once peaked at 1.7 GB for the service and its browsers; 6 captures with 4 slots all finished with identical screenshots. A real product's pages are heavier: check Railway's memory graph on the first busy day.
- Each job is written to its own folder (`job.json`) when it is queued, starts, finishes and is saved. With a Railway volume attached, libraries, their links and their Continue links survive a redeploy for their 24 hours. A capture running during a redeploy is reported as interrupted ("run the agent again"); the password is never written down, so it cannot carry on.

## The walk (1.5.0)

- **No pages listed:** the service walks the product from the page after sign-in, nearest screens first, up to 100 screenshots and 45 minutes. The same screen for another record (`/users/123`, `/users/456`, `?id=5`) is captured once.
- **`click_level`** says what it clicks:
  - `links` (default): menu items, tabs and links. Navigation menus (☰, "Admin ▾", menus that open on hover) are opened to find their links.
  - `buttons`: also buttons, ⋯ menus, dropdowns, accordions and wizard steps. Each dialog and form is captured, then left without saving. A button that changes data (Delete, Send, Save…) is clicked with every request but a plain read refused, and page loads refused: if it opens an "Are you sure?" box, the box is captured and Cancel pressed; if it acts at once, nothing reaches the site.
  - `all`: also presses buttons that change data, after every other screen is captured. The browser then refuses nothing but addresses off the public internet, and answers the site's own "Are you sure?" yes.
  - At every level: never signs out, pays, or acts as another user.
- **Pages listed** with `buttons` or `all`: it opens what is on each listed page (buttons, tabs, dialogs) and follows no links.
- The controls on each screen come from `discover_controls.js`, the platform-module-capture skill's script, with the additions marked in it. What may be clicked, and how screens are told apart, is in `walk.js`.
- The run report says what it clicked, why it stopped, how many links and buttons it found but did not try, what it did not click and why, and what it opened but did not keep.
- **Not kept (1.6.0):** a page that shows the site's error message ("An error occurred while processing your request", "Page not found", "Access denied"…, tested on its title and headings; nothing on it is opened), and a page that is the same as a screen already captured (the same title, headings, labels, controls and text on screen, numbers aside: Home and Welcome). A listed page that shows the error message goes in Not captured.
- **Never written (1.7.0):** below `all`, the browser refuses any request that would write data, whatever sent it: DELETE, PUT, PATCH, or a POST whose address (`unfollowTrainingBFF`, `PostChangesV4`, `…/Actions/Execute`), GraphQL mutation, ASP.NET event or JSON action says so. Reads sent as POST (search, GraphQL queries, tracking) go through. Follow, Like, Rate and other toggles, links with no address that run code, and pressed/not-pressed buttons are judged as buttons that change data. The report lists every refused request first, then the others.
- **Not clicked (1.6.1, 1.7.0):** sorting, paging, carousel and calendar controls (they show the same screen); from 1.7.0 also a table's column headings, a filter panel's sections and calendar views (Day view, Week view, Agenda view). The same button on each item of a list ("Actions: <course>", "Approve <name>") is opened for the first item only. A link's query settings are checked only for strong words (delete, approve, send…), so Cornerstone's `…/UserTranscript/MainView.aspx?Reset=true` is followed; the path and route names are checked for all of them.
- **Areas (1.7.0):** a page's folder is the site's own area: the active menu item, else the navigation menu section its link sat in ("Learning" for Learning > Training Plans), else the first menu step. An action word ("Open: …") and dates are dropped. A screen opened from another is named by what was clicked ("Day view", "Bio – Transcript").
- **Names (1.6.1):** a page's visible heading; if it has none, its tab title, unless the title is only the site's tagline (Cornerstone's "Realize Your Potential"); then the biggest bold text near the top. "Still loading" is reported only while a loading sign (a spinner, a busy region) is on screen.
- **Continue (1.6.0):** a walk stops at 100 screenshots (or 45 minutes). `continue_from` = the earlier run's library link: the next run signs in again, carries on with the screens the earlier run found but did not open, skips what it captured, and saves one library holding both runs. Within the earlier library's 24 hours; same environment; Pages blank; the first run's clicking choice is used. `CAPTURE_MAX_SCREENS` lowers the limit on a test machine only.

## The library

- Every library is kept by this service for 24 hours (`RETENTION_HOURS`), then deleted. The links carry a 128-bit random token and stop working when the time is up.
- **Library link:** `…/library/<token>/library.json`. Shown to the customer only as the **Continue link** when a walk left links and buttons not tried yet: it lasts 24 hours, too short for storyboards. Storyboards read the customer's own copy (next point).
- **Download:** `…/library/<token>/screenshots.zip`: the images in their folders, `library.json`, `screenshot-catalog.pdf` and a `READ ME.txt`.
- **Library Ready (1.6.0):** the summary is short: the download and how to put it in the customer's own folder, the PDF, when the links stop, counts of what was not captured or needs checking, and the Continue link. The screenshots and the full report are in the PDF; they are on the screen only if the PDF could not be made.
- **Catalog (1.6.0):** `…/library/<token>/screenshots.pdf`: every screenshot with its name and description, then how the capture went. Made from a smaller JPEG copy of each screenshot.
- **To keep the screenshots,** the customer unzips the download and uploads it to a folder anyone can open by link: a Google Drive folder shared as "Anyone with the link" (Viewer), a public GitHub repository, a public Amazon S3 or Google Cloud Storage bucket, or a public web folder. In `library.json` each image's link is relative to the file (`home/x.png`), so it still works there. Then they paste that folder's link (Google Drive or GitHub) or the link to its `library.json` (anywhere else) into the Storyboard and Lab Guide Developer.
- Google Drive works from content-api v3.19 (1.13.1 READ ME). SharePoint and OneDrive cannot be used yet.
- No account or key of AaGeJa's touches a customer's storage, with one exception: content-api's Google API key lists a Google Drive folder the customer has shared by link, and reads nothing else. (Saving straight to GitHub, S3 or Google Cloud Storage was built and is kept on the `capture-storage-options` branch, not deployed.)

## Railway

- Deploys from this repo with the `Dockerfile` (Playwright's own image; its tag must match `playwright` in `package.json`). From 1.11.0 the image also installs `poppler-utils` and `tesseract-ocr` (Ubuntu packages) for documents.
- Variables:
  - `CAPTURE_KEY`: required. A long random string. The agent sends it as `X-AaGeJa-Key`.
  - `RETENTION_HOURS`: optional. Defaults to 24. How long a job and its library are kept.
  - `CAPTURE_ALLOW_LOCAL`: never set on Railway. Set to `1` only on a test machine, to allow `http://` and local addresses.
  - `CAPTURE_CONCURRENCY`: optional. Defaults to 10. Captures that run at the same time.
  - `SIGNIN_WAIT_MINUTES`: optional. Defaults to 10. How long a capture waits for a user who signs in themselves (1.13.0).
  - `CAPTURE_HEADED`: optional. `1` runs the browser with a window on a virtual screen (Xvfb) (1.14.0). Leave unset unless a site's bot check still refuses the browser.
  - `WORK_DIR`: optional. Defaults to `<volume>/capture` when a volume is attached, else `/tmp/capture`.
  - `GITHUB_TOKEN`: no longer used from 1.3.0. Delete it.
- Railway does not redeploy on a variable change by itself. Click the "Changes" badge to deploy.
- **Attach a volume** (any mount path, for example `/data`). Railway then sets `RAILWAY_VOLUME_MOUNT_PATH` and the service keeps its jobs there; `/health` shows `"storage":"volume"`. Without one (`"storage":"temporary"`) a redeploy clears every library. With a volume, a redeploy has a short outage (Railway runs one deployment at a time on a volume) and cuts off captures that are running: deploy when `/health` shows `"running":0`.

## Routes

| Route | Key | What it does |
|---|---|---|
| `GET /health` | no | Status |
| `POST /capture/start` | yes | `{ product, client, environment_url, username, password, targets, click_level, continue_from, mask_words }` → `{ job_id, status_url }`. Username and password: both, or neither for an address that opens without signing in. `sign_in`: `self` (1.13.0) with no username or password, for the user to sign in themselves. `targets` blank: walk the product. `click_level`: `links` (default), `buttons` or `all`. Documents (1.11.0): `{ product, client, documents, mask_words }`, `documents` an array of up to 10 PDF links (or one per line); the environment fields are not read. |
| `GET /capture/status/:id` | yes | While queued, running or waiting for sign-in: `status`, `status_line`, `progress` and the counts only (1.14.3). Once finished: `screens[]`, `ai_input` (page text for the description step), `report_md`, `not_captured[]`. With `sign_in` self: `sign_in_url` while `status` is `sign_in` (1.13.0). |
| `GET /capture/image/:id/:folder/:file` | yes | A captured image, for preview |
| `GET /shot/:id/:token/:folder/:file` | no | A capture's screenshot (1.12.0; live captures too from 1.14.0), by the capture's own random picture token, for the agent's description step (Analyze Image cannot send a key). Given as each screen's `shot_url` in `/capture/status`. Works only while the capture is `captured`: it stops once the library is saved, or when the capture expires. |
| `GET /signin/:id/:key` and `/frame`, `POST /input`, `POST /done` | no | The page where the user signs in themselves (1.13.0), by the sign-in link's own key. Works only while that capture waits for sign-in. |
| `POST /capture/finalize/:id` | yes | Body: the description step's output as plain text, or `{ descriptions }` → `{ library_url, download_url, expires, summary_md, images[] }` |
| `GET /library/:token/library.json`, `/screenshots.zip`, `/screenshots.pdf`, `/<folder>/<file>.png` | no | The library, until it expires. Nothing else is served. |

- `targets` is one page per line: a full web address, a path starting with `/`, or a menu path such as `Admin > Users`. Blank: the walk.

## Rules the code enforces

- **Credentials:** optional (an address that opens without signing in needs none). When given, they arrive with each run, are used in the browser only, and are never written, logged or returned. A key in the address's query string is never written to the library: it records page paths only. The agent tells the person running it that the password stays in MindStudio's run history and to change it after the capture. With `sign_in` self no credentials reach the service at all: what the user types on the live sign-in page goes to the page as key presses and is never written, logged or returned.
- **What it does on the site** depends on `click_level` (The walk, above). Below `all`:
  - Menu steps, links and web addresses containing words that change data (delete, save, submit, sign out and similar) are refused before anything is clicked.
  - After sign-in, the browser refuses every request that would write data (The walk, Never written), and form posts that load a new page when the service did not start them.
  - Pages still make their own background requests while loading, as they do for anyone viewing them. Every refused request, then every other one that is not a plain read, is listed in the run report.
  - New windows are closed.
- **Public addresses only:** the environment must be a named site on the public internet, and the browser refuses any request to this machine, private networks or cloud-internal names.
- **Same site only:** web addresses on another site are refused.
- **Exact size:** every image is the requested size (default 1512×709), checked before it is kept.
- **Masking:** email addresses and phone numbers (10–15 digits) on screen are replaced before the screenshot, and so are the user's own words.
- **Nothing kept longer than 24 hours:** every job and library is deleted after 24 hours. The library records page paths only, never the environment address.
