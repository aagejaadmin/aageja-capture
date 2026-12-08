#!/usr/bin/env node
/**
 * AaGeJa Capture Service — v1.14.3 (December 2026)
 *
 * v1.14.3 — the progress check answers in a few lines while a capture runs
 *   - While a capture is queued, running or waiting for sign-in,
 *     /capture/status answers only what the agent's waiting screens show:
 *     the status, status_line, progress, the counts, sign_in_url and the
 *     error. Until 1.14.2 every check sent the whole record (every screen's
 *     page text, the request log; up to about 700 KB near 100 screenshots),
 *     and the agent's Next on Still Capturing spun on each check. Once a
 *     capture is captured, failed or done, the answer is the whole record,
 *     as before. Nothing else changes. server.js briefJob.
 *
 * v1.14.2 — Sigma's data model pages load; an error page in big text is caught
 *   - In a GraphQL operation name sent without its query text, a toggle word
 *     (like, follow, vote, rate, favorite, bookmark and their un- forms)
 *     counts only as the name's first word: LikePost, unfollowTraining are
 *     still refused. Sigma loads a data model with
 *     WorkbookScheduledMaterializationsWorkbookLikeV2 and
 *     WorkbookTranslationQueryWorkbookLikeV2; 1.14.0 refused them and Sigma
 *     showed its error page (run of 8 Dec 2026, 10 requests refused). Every
 *     other write word counts anywhere in a name, as before. capture.js
 *     writesData.
 *   - A page whose biggest bold text is the site's error message is not kept
 *     (Sigma's "We've encountered an error!" is not a heading, and a grid of
 *     "Error" cells behind it made the page too long for the 1.14.0 check;
 *     that page was kept as the run's only screenshot). Walk and listed pages.
 *
 * v1.14.1 — the sign-in page says Next
 *   - The sign-in page told the user to go back to the agent and click
 *     Continue; the agent's button is labelled Next (Screenshot Library
 *     Builder config v1.7.1). The five messages in signin.js now say Next:
 *     after Done, on a page whose sign-in already ended or timed out, and
 *     on a link that has ended. Text only; nothing else changes.
 *
 * v1.14.0 — fewer repeats, pages that did not load, and a browser sites accept
 *   - The browser is the full Chromium with the flag that tells pages it is
 *     automated turned off (Cloudflare's check on Make's sign-in page refused
 *     1.13.0's headless build, 1 Dec 2026). CAPTURE_HEADED=1 runs it with a
 *     window on a virtual screen (Xvfb). capture.js launchBrowser.
 *   - Repeats (Sigma run, 1 Dec 2026: the same menu or panel captured again
 *     on each page). A menu, list or panel opened on top of a page, and a
 *     dialog, are judged by their own content: exactly the same content as
 *     one already captured, on any page, is not kept again: what was not on
 *     screen before the click (its headings, controls and text) must match
 *     exactly. Times in words ("an hour ago") count as the same. A walk
 *     screenshot that is the same picture as one already kept of the same
 *     page address is not kept, but what is on it is still opened. Nothing
 *     else is dropped: a tab, or a page whose content changed, is judged as
 *     in 1.13.0.
 *   - A page that is still loading after up to 19 seconds (no text of its
 *     own, no large picture, a loading sign still showing, thin bars
 *     included) is not kept; the report names it and the requests refused
 *     while it was open. A page that is only sparse is kept, as in 1.13.0.
 *     A page that is little more than an error message is caught wherever
 *     the message sits ("We've encountered an error!").
 *   - Each refused request is listed with the reason: the rule, the word,
 *     and for GraphQL the operation names (never the body or its values).
 *   - Live captures get shot_url picture links, as documents do, so the
 *     agent can describe live screenshots from the picture (config v1.7.0).
 *
 * v1.13.1 — Google Drive in the READ ME
 *   - content-api v3.19 reads a Google Drive folder shared as "Anyone with
 *     the link". READ ME.txt now lists Google Drive first and says to paste
 *     the folder's link for Google Drive or GitHub. SharePoint and OneDrive
 *     still cannot be used. Text only; nothing else changes.
 *
 * v1.13.0 — "I'll sign in myself"
 *   - /capture/start with "sign_in": "self" (and no username or password):
 *     the user signs in on the platform's own page, shown live from the
 *     capture's browser, then clicks Done; the capture carries on in that
 *     browser. Covers verification codes, phone approvals, single sign-on and
 *     "Just a moment…" checks, which the service's own sign-in cannot do.
 *     signin.js waits and serves the page.
 *   - While it waits, status is "sign_in" and the status answer has
 *     sign_in_url: /signin/<job>/<key>, opened without the X-AaGeJa-Key
 *     header, with a random 128-bit key that works only while that capture
 *     waits for sign-in. The key and the live picture are kept in memory only.
 *   - SIGNIN_WAIT_MINUTES (default 10): with no Done by then, the run stops.
 *     The 45-minute walk counts from Done.
 *   - No debug picture is taken during the user's sign-in or of a sign-in
 *     page met later. If their sign-in ends during the capture, the run
 *     stops with what it has (a walk keeps its Continue link).
 *   - Library Ready's "Change the sandbox password" step shows only when a
 *     password was entered.
 *   - A capture that signs in with a username and password, or needs no
 *     sign-in, is otherwise unchanged; documents are unchanged.
 *
 * v1.12.1 — screenshots from documents: JPEG images are kept
 *   - pdftohtml writes an image stored in the PDF as JPEG out as a .jpg file,
 *     and 1.11.0–1.12.0 read every image as a PNG, so each JPEG was skipped:
 *     a PDF whose screenshots were all JPEG gave "No screenshots in this file."
 *     documents.js now reads a JPEG's size from the JPEG and turns each JPEG
 *     it keeps into a PNG first, so every screenshot in a library is still a
 *     PNG with its metadata. PNG images and live captures are unchanged.
 *
 * v1.12.0 — screenshots from documents get a link the description step can open
 *   - Each documents capture gets a random 128-bit picture token. /capture/status
 *     gives each of its screens a shot_url: /shot/<job>/<token>/<folder>/<file>,
 *     served without the X-AaGeJa-Key header, so the agent's Analyze Image block
 *     (which cannot send a header) can show the model the picture itself. The
 *     link works only while the capture waits for its descriptions: it stops
 *     once the library is saved, or when the capture expires. Asked for after the Sigma run (Nov 29, 2026):
 *     5 of 9 descriptions written from the text read on the images were wrong.
 *   - A live capture is unchanged: no token, no shot_url, the same status.
 *     (From 1.14.0 live captures get picture links too.)
 *
 * v1.11.0 — screenshots from documents
 *   - /capture/start with "documents" (up to 10 links to PDF files, uploaded
 *     in the agent) takes the screenshots out of the files instead of
 *     capturing a live product: no environment, no sign-in. documents.js
 *     does the work; the description step, the library, the zip and the
 *     catalog are the same as for a live capture. Asked for by two users who
 *     have help pages and release notes full of screenshots.
 *   - Each image keeps its own size (library.json image_size "original").
 *     Named from the heading above it, in a folder named for the document.
 *     The images are already published in the document, so only the user's
 *     own words to hide are covered (where they can be read); emails and
 *     phone numbers stay as the document shows them.
 *   - status_line says which file is being read. The Library Ready text for
 *     documents: Finished (or the files left for the next run, at 100
 *     screenshots), what each file gave, the download and the upload step;
 *     no sandbox password step. The catalog fits each image on its page.
 *   - A live capture is unchanged: the same requests, screenshots, library
 *     and texts as 1.10.0 on the stand-in app (compared file by file).
 *
 * v1.10.0 — the Library Ready screen says whether the library is finished
 *   - First on the screen, and first in the PDF's report: "Finished." (with
 *     what no run captures: buttons that change data, forms past their first
 *     step that needs data), or "Not finished." with why it stopped, what is
 *     left and the one next step: the Continue link. With pages listed it
 *     names the pages with nothing opened yet and the pages partly opened;
 *     on a walk, how many links and buttons are left and the areas with most.
 *     It replaces "To capture more". Asked for after a ServiceNow run of 9
 *     listed pages stopped at 45 minutes with nothing opened on the last 2,
 *     and the screen said only that 385 links and buttons were not tried.
 *   - Listed pages take turns: the next screen opened is the first waiting
 *     from the page that has had the fewest opened, so a run that stops at
 *     its limit has opened something on every page. Within a page, and on a
 *     walk, the order is as before. On the stand-in app (4 listed pages,
 *     a short time limit) 1.9.0 opened screens on the first 2 pages only;
 *     1.10.0 on all 4.
 *   - A Continue run walks as the earlier run did (a run of listed pages
 *     follows no links when it carries on) and starts with the pages that
 *     have had the least opened across the runs.
 *   - The report lists each page listed: everything opened, or how many
 *     opened and how many not yet; on a walk, what is left by area. A run of
 *     listed pages also says to use the Continue link.
 *   - CAPTURE_WALK_SECONDS: a test machine only, to try the time limit.
 *
 * v1.9.0 — a library that is easier to use, and a walk that stops wasting time
 *   Every rule reads what any website has (menus, tabs, breadcrumbs,
 *   headings), never one product's names or addresses.
 *   - The same screen reached from different pages is kept once: a
 *     breadcrumb trail ("Home / … / the page you came from") is left out when
 *     screens are compared. On AI Control Tower 10 of 82 screenshots were
 *     such repeats.
 *   - Folders follow the product's menu groups: the group the highlighted
 *     menu item sits in (Plan, Govern, Settings…), else the item itself, as
 *     before. A menu button just before the box holding the item names the
 *     group; a button before the whole menu (☰) does not.
 *   - Names: screens in one folder that share a name are named by their
 *     chosen tab as well ("Inventory" > "AI systems"). A name used once is not
 *     changed. A tab with the page's own name is not added twice.
 *   - Error pages also include "You don't have access", "Access not
 *     available" and "Permission denied", and headings inside web components
 *     are read.
 *   - Clicks that keep failing: after 3 failures in a row on one screen, its
 *     other clicks (not its menu) are left for Continue; when 6 of the last 10
 *     screens tried failed, the run stops and says so.
 *
 * v1.8.1 — controls inside ServiceNow's web components can be clicked
 *   - A control's CSS path uses an element's id attribute, never its id
 *     property (discover_controls.js, ADDITION 14). ServiceNow's components
 *     answer an id property with no attribute ("aiux-nav-sidebar-3"), so on
 *     the first real run of 1.8.0 the path to every side-menu group, the
 *     home page's tabs and the user menu matched nothing, and each click
 *     timed out ("locator.evaluate: Timeout"). Checked live on 1 Nov 2026:
 *     90 such components on AI Control Tower's home page.
 *   - The loading check ignores a loading sign inside a faded-out overlay
 *     (an ancestor at opacity 0): every screenshot of the first run was
 *     reported as "still loading after 12 seconds" because of one.
 *
 * v1.8.0 — start at the URL entered; screens inside web components
 *   - The URL entered is where the capture starts. A URL that is the site's
 *     root, or its sign-in page (the sign-in form is at that address, or the
 *     address is named login, sign-in, sso or auth), means the page reached
 *     after sign-in, as before. Any other URL (the site sent the browser
 *     elsewhere to sign in, or no sign-in was needed) is opened again after
 *     sign-in. A site that sends the user to its own home page after sign-in
 *     no longer decides where the capture starts. Listed menu paths start from that page too.
 *   - With no pages listed, a capture that starts at the URL entered takes
 *     only addresses under its folder: /app/x/ for /app/x/home. Links
 *     outside it are not followed, and a click that leads outside it is not
 *     captured; the report counts them. A URL that opened somewhere else (the
 *     site sent it on) is no limit. A Continue run keeps the first run's
 *     folder. That first screen is named by its highlighted menu item, else
 *     its heading, not "Home".
 *   - Web components: the walk's control list (discover_controls.js), the
 *     screen's name, headings, labels and controls (factsInPage), what tells
 *     screens apart (walk.js stateInPage, the same-content check) and the
 *     loading check also look inside open shadow roots. A control inside one
 *     is clicked again by a CSS path through each host ("host > child"),
 *     which Playwright follows. On a page with no shadow roots every result
 *     is the same as in 1.7.2.
 *   - In the navigation, a control that opens a group of menu items
 *     (data-has-children) opens the menu like a menu button, so Menus and
 *     links opens a side menu's groups to find their pages.
 *   - A menu step, or a control the walk clicks again, that is not on the
 *     page yet is looked for again for up to 10 (menu step) or 8 (walk)
 *     seconds: pages that draw their content a moment after loading (tabs
 *     on a web-component page) were reported as "Could not find".
 *   - Clean-up before each screenshot closes a pop-up only by a close button
 *     on screen: a close button in a panel kept off to the side no longer
 *     stops the real pop-up (a product tour) being closed.
 *   - A tab is judged by the words that stop a link (delete, archive, send…),
 *     not by every button word: "Post runtime" is a view, not a post. A
 *     click that loads a page (a tab with its own address, even the same
 *     one) has that page's pop-ups cleared before the next click or the
 *     screenshot, as a page opened by address does: a product tour that
 *     opens on every page load no longer hides the page from the walk.
 *   - A tab that loads its own page under the same heading as the page it
 *     sits on is named "<page> – <tab>", like a tab that does not.
 *   - A dialog counts as open only when it is on screen (discover_controls.js,
 *     walk.js stateInPage): a side panel kept off to the right of the page,
 *     marked as a dialog, no longer hides the whole page from the walk.
 *
 * v1.7.2 — the report names the clicking choice as the form does
 *   - "How the capture went" said Choose "Also open buttons and dialogs"; the
 *     form's choice is "Buttons and dialogs". Nothing else changes.
 *
 * v1.7.1 — a page's area is never the menu's own name
 *   - Cornerstone labels its whole menu "Navigation Menu", and 1.7.0 took that
 *     as the area of 86 of 100 pages. A list's own label now counts only
 *     when the list sits inside another list of the same menu; the area is
 *     the submenu the page sits in (Learning, Performance, Admin...).
 *     Checked on Cornerstone's live menu: 127 menu links in 17 areas.
 *
 * v1.7.0 — captures run side by side; libraries survive a redeploy
 *   - Up to CAPTURE_CONCURRENCY captures (default 10) run at the same time,
 *     each in its own browser, so one customer never waits for another's
 *     capture to finish. Beyond that number a capture waits its turn, and its
 *     status says how many are ahead of it (status_line).
 *   - Every job is written to its own folder (job.json) when it is queued,
 *     starts, finishes and is saved. On start-up the service reads them back:
 *     saved libraries, their links and their Continue links keep working
 *     until their 24 hours are up. A capture that was queued or running when
 *     the service stopped is reported as interrupted ("run the agent again"):
 *     the password is never written to disk, so it cannot be restarted.
 *   - WORK_DIR defaults to <Railway volume>/capture when a volume is attached
 *     (RAILWAY_VOLUME_MOUNT_PATH), so attaching the volume is the only setup.
 *     Without a volume nothing survives a redeploy, as before. /health says
 *     which: storage "volume" or "temporary".
 *   - /health reports running (a count), capacity and queued.
 *   - Nothing written below the "all" level (the 30 Oct Cornerstone Continue
 *     run unfollowed four playlists and liked posts at "buttons"): the browser
 *     refuses every request that would write data, whatever sent it
 *     (capture.js writesData); Follow, Like and other toggles, links with no
 *     address that run code, and pressed/not-pressed buttons are judged as
 *     buttons that change data (walk.js). The report lists every refused
 *     request first and no longer says no button changed data.
 *   - Not clicked: a table's column headings, a filter panel's sections and
 *     calendar views. Links with no address are grouped like buttons
 *     ("Actions: <course>" opened once).
 *   - Areas and names: a page's folder is the site's area (the active menu
 *     item, else its navigation menu section, else the first menu step),
 *     without "Open: …" or dates; a screen opened from another is named by
 *     what was clicked ("Day view", "Bio – Transcript"). Report labels are cut
 *     at a word and lose "(opens in a new window)".
 *
 * v1.6.3 — a shorter Library Ready screen
 *   - In the order a user acts on it: To capture more (with the Continue link,
 *     when the run stopped at its limit), the download and the catalog, the
 *     24-hour limit as "within 24 hours (by <time> UTC)", two next steps, and
 *     one line on anything not captured, not kept or to check.
 *
 * v1.6.2 — US spelling; a progress bar is not loading
 *   - US spelling in everything a user reads: "catalog" (the PDF in the zip
 *     is screenshot-catalog.pdf), "canceled".
 *   - A progress bar that shows a value (a course's "0%") is not a loading
 *     sign; only one with no value (still working) is.
 *
 * v1.6.1 — fixes from the first Cornerstone runs
 *   - Links: a link's query settings are checked only for strong words
 *     (delete, remove, approve, send, submit...); its path and route names
 *     for every data-changing word. Joined words in addresses are split
 *     (LaunchCourse). Cornerstone's View Transcript (…?Reset=true) is opened.
 *   - The same button on each item of a list or table ("Actions: <course>",
 *     "Follow: <playlist>", "Approve <name>") is opened for the first item
 *     only; the report lists the rest.
 *   - Sorting, paging, carousel and calendar controls are not clicked: they
 *     show the same screen. discover_controls.js marks a table's sort control.
 *   - Names: a heading hidden for screen readers is not used; a tab title that
 *     is only the site's tagline is not used; then the biggest bold text near
 *     the top is. A site name after " · ", " • " or " » " is dropped.
 *   - "Still loading" is reported only while a loading sign (a spinner, a busy
 *     region) is on screen; a carousel or a live feed is not loading.
 *   - A picture linking to the same place as a named link is not counted as a
 *     button with no name.
 *   - Continue: the combined PDF has the report of every run, and the Library
 *     Ready counts are for all runs. The download and PDF lines say they hold
 *     every run's screenshots and that this download replaces the earlier one.
 *
 * v1.6.0 — continue a walk, a PDF catalogue, plainer links
 *   - continue_from (new): the link of an earlier run's library, from a walk
 *     that stopped at its limit. The run signs in again (the sign-in is never
 *     kept), carries on with the screens the earlier run found but did not
 *     open, skips everything it already captured, and saves one library with
 *     the earlier run's screenshots and its own. Refused when pages are
 *     listed, when the link is for another environment, when it has expired,
 *     or when the earlier run left nothing to open. The clicking choice of the
 *     first run is used.
 *   - The screenshot catalogue: screenshots.pdf, every screenshot with its
 *     name and description, then how the capture went. On its own link and
 *     in the zip. Made from a smaller JPEG copy of each screenshot taken at
 *     capture, so it stays small enough to share.
 *   - The walk skips a page that shows the site's error message (not kept,
 *     nothing on it opened; listed in the report under Opened, but not
 *     kept) and a page that is the same as a screen already captured: the
 *     same title, headings, labels, controls and text on screen, numbers
 *     aside (Home and Welcome). Kept across Continue runs. A listed page
 *     that shows the error message goes in Not captured.
 *   - The Library Ready summary is short: the download first, with how to
 *     put it in the customer's own shared folder for the Storyboard and Lab
 *     Guide Developer (which reads it for every storyboard), the PDF, when
 *     the links stop, counts of what was not captured or needs checking,
 *     and the Continue link only when links and buttons were left. The
 *     24-hour library link is never offered for storyboards. The
 *     screenshots and the full report are in the PDF (on the screen only if
 *     the PDF could not be made).
 *   - What a walk left is counted as links and buttons not tried yet, not
 *     screens: many lead to screens already captured.
 *   - The READ ME names the Storyboard and Lab Guide Developer.
 *   - Fixed: in a walk, pages whose address carries a number (almost every
 *     page on some products) were named "<previous screen> detail". Every page
 *     is now named by its own heading.
 *
 * v1.5.0 — the walk: clicks through the product
 *   - targets may be blank: the service then walks the product from the page
 *     after sign-in, nearest screens first, up to 100 screenshots and 45
 *     minutes, and captures each screen it reaches. The same screen for
 *     another record (/users/123, /users/456) is captured once.
 *   - click_level (new) says what it clicks:
 *       links    menu items, tabs and links (the default)
 *       buttons  also buttons, ⋯ menus, dropdowns, accordions and wizard
 *                steps; each dialog and form is captured and left unsaved
 *       all      also buttons that change data (Save, Submit, Delete, Send
 *                and similar), pressed after everything else is captured.
 *                The browser then refuses nothing but addresses off the
 *                public internet, and answers the site's "Are you sure?" yes.
 *     At every level it never signs out, pays, or acts as another user.
 *   - With pages listed and the buttons or all level, it opens what is on
 *     each listed page (buttons, tabs, dialogs) and follows no links.
 *   - The run report says how the walk went: what it clicked, why it
 *     stopped, and what it did not click (would change data, never pressed,
 *     opens a new window, another site, buttons with no name).
 *   - The description step's answer is read even when it was cut off: every
 *     complete entry is kept.
 *   - Page titles are masked like the page text.
 *
 * v1.4.0 — signing in is optional
 *   - The username and password may both be left blank, for an address that
 *     opens the product without signing in (for example a link that carries
 *     its own access key). Then the service only opens the address. One
 *     without the other is refused.
 *   - With no username and password, an address that shows a sign-in page
 *     stops the run with "The address opened a sign-in page. Enter the
 *     username and password for the environment."
 *   - The saved library still records page paths only: a key in the
 *     address's query string is never written to library.json, the images'
 *     metadata or the run report.
 *
 * v1.3.0 — the library is kept here for 24 hours, nowhere else
 *   - Every library is kept by this service for RETENTION_HOURS (24) on links
 *     anyone with the link can open: library.json, each image, and a zip of
 *     everything. The links carry a 128-bit random token and stop working
 *     when the time is up. The customer downloads the zip and puts the
 *     screenshots in their own folder; the Storyboard and Lab Guide Developer reads a GitHub,
 *     S3, Google Cloud Storage or web folder.
 *   - library.json lists each image by a link relative to itself
 *     ("home/x.png"), so it still works after the folder is uploaded anywhere.
 *     The zip adds a READ ME saying how.
 *   - Saving to GitHub is removed, with the library_folder field and the
 *     GITHUB_TOKEN variable. No account or key of AaGeJa's touches a
 *     customer's storage. (The GitHub, S3 and Google Cloud Storage saving
 *     built for 1.3.0 is kept on the capture-storage-options branch.)
 *
 * v1.2.0
 *   - The sign-in comes with each run: /capture/start takes environment_url,
 *     username and password. The Connect page and the environment connection
 *     token are removed.
 *   - The library is saved to the customer's own GitHub folder:
 *     library_folder is a github.com folder link in a public repository the
 *     capture service's GitHub account can write to. Checked before anything
 *     is captured. The house-repository list is removed.
 *   - Captured images are deleted from this service once the library is saved.
 *   - The saved library and image metadata record no environment address;
 *     each screen keeps its page path only (source_path).
 *   - Addresses that are not on the public internet are refused, both as the
 *     environment and for any request a page makes.
 *   - Background requests the pages make while loading (anything other than
 *     a plain read) are recorded and listed in the run report.
 *   - Preview images need the key, like every other capture route.
 *   - Errors from GitHub and from the service itself reach the caller as a
 *     plain message; the detail goes to the log.
 *   - File names longer than 40 characters per part are cut at a word
 *     boundary (the cut never ran in earlier versions).
 *
 * v1.1.0 — what the Screenshot Library Builder agent needs
 *   - Connect page and environment connection token (removed in v1.2.0).
 *   - /capture/start takes library_folder, checked before the capture starts,
 *     not after it.
 *   - /capture/status adds ai_input (each screen's page text, for the one AI
 *     step that writes descriptions) and report_md (what was not captured and
 *     what to check, ready to display).
 *   - /capture/finalize takes the AI step's output as the whole body, as
 *     plain text, and saves to the folder given at start. A body that is not
 *     readable JSON still saves, with descriptions built from the screen name.
 *     The response adds summary_md, ready to display.
 *
 * v1.0.6
 *   - Before each shot, waits up to 12 seconds until no loading indicator is
 *     on screen (placeholder bars, shimmer, spinners, progress bars, busy
 *     regions) and the page text is unchanged across three checks a second
 *     apart. A page still loading after that is captured and flagged. Found
 *     on a training environment's page captured with grey placeholder bars.
 *
 * v1.0.5
 *   - Stray pop-ups are cleared once, before the first menu click. v1.0.4
 *     cleared them before the last click, which pressed Escape and closed the
 *     menu the previous step had opened, so second-level items were not found.
 *
 * v1.0.4
 *   - When the last menu step opens something without leaving the page (a
 *     menu, panel or tab), it stays open in the shot. Stray pop-ups are
 *     cleared before that last click instead of after it.
 *   - Up to 60 on-screen controls are recorded per image (was 30).
 *
 * v1.0.3
 *   - A safe step whose normal click times out (something on the page sits
 *     over it) is clicked directly instead. Found on a site's menu button.
 *
 * v1.0.2
 *   - A menu step that is not visible opens the site's collapsed menu
 *     controls (for example the three-line button) one at a time and looks
 *     again, so "Admin > Users" works on sites that hide their menu.
 *   - The page reached after sign-in is named "home"; a page title such as
 *     "Welcome - Site Name" names the screen by its first part; long names are
 *     cut at a word boundary.
 *
 * v1.0.1 — first run against a real site (a customer training environment)
 *   - "/" or the environment address means the page reached after sign-in.
 *     On sites whose root address is the sign-in page, it had led back there.
 *   - A form post that loads a new page is allowed while the service opens a
 *     listed page or clicks a safe menu step, and still refused when a page
 *     posts on its own. Older web apps move between pages with form posts.
 *     DELETE, PUT and PATCH stay refused at all times after sign-in.
 *   - Status adds trace (each page visited: site and path only), blocked
 *     (requests refused) and a screenshot of each page that failed, for
 *     preview only. None of these are saved to the library.
 *
 * The server side of the Screenshot Library Builder agent. Runs a browser
 * with no screen (Playwright), separate from content-api so a browser's
 * memory use can never touch the content production routes.
 *
 *   GET  /health                          Status
 *   POST /capture/start                   Start a job              (key)
 *   GET  /capture/status/:id              Progress and results     (key)
 *   GET  /capture/image/:id/:folder/:file A captured image, for preview (key)
 *   POST /capture/finalize/:id            Descriptions in -> metadata,
 *                                         library.json, zip        (key)
 *   GET  /library/:token/...              The library, for 24 hours: library.json,
 *                                         screenshots.zip and each image
 *   GET  /shot/:id/:token/:folder/:file   A documents capture's screenshot, for the
 *                                         description step, until the library is saved
 *
 * Start a job, then check back: a capture outlives any single HTTP request.
 * Up to CAPTURE_CONCURRENCY jobs run at once, each in its own browser; more
 * wait in order.
 *
 * Credentials. The username and password go into the browser and nowhere
 * else. They are not written to disk, not logged, not returned by any route,
 * and dropped when the job's browser closes.
 *
 * Environment variables:
 *   CAPTURE_KEY          Required. Callers send it as X-AaGeJa-Key. Unset
 *                        means every keyed route refuses.
 *   RETENTION_HOURS      Hours a job and its library are kept (default 24).
 *   WORK_DIR             Where jobs, images and libraries are kept (default
 *                        <RAILWAY_VOLUME_MOUNT_PATH>/capture when a Railway
 *                        volume is attached, otherwise /tmp/capture).
 *   CAPTURE_CONCURRENCY  Captures that run at the same time (default 10).
 *   CAPTURE_ALLOW_LOCAL  Set to 1 only on a test machine: allows http:// and
 *                        local addresses. Never set it on Railway.
 */

'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const dns = require('node:dns').promises;
const { runCapture, parseTargets, parseSize, isPrivateIp, isInternalName, ALLOW_LOCAL, CaptureError, LEVELS, MAX_SCREENS } = require('./capture');
const { buildCatalogue } = require('./pdf');
const { runDocuments, parseDocuments } = require('./documents');
const png = require('./png-meta');
const zip = require('./zip');
const { signInPageHtml, signInEndedHtml } = require('./signin');

const VERSION = '1.14.3';
const PORT = process.env.PORT || 3000;
const CAPTURE_KEY = process.env.CAPTURE_KEY || '';
const VOLUME = process.env.RAILWAY_VOLUME_MOUNT_PATH || '';
const WORK_DIR = process.env.WORK_DIR || (VOLUME ? path.join(VOLUME, 'capture') : '/tmp/capture');
// "volume" when jobs are kept on a disk that outlives a redeploy.
const STORAGE = VOLUME && path.resolve(WORK_DIR).startsWith(path.resolve(VOLUME)) ? 'volume' : 'temporary';
const RETENTION_HOURS = Number(process.env.RETENTION_HOURS) || 24;
const RETENTION_MS = RETENTION_HOURS * 3600 * 1000;
const CAPACITY = Math.max(1, Math.floor(Number(process.env.CAPTURE_CONCURRENCY) || 10));

fs.mkdirSync(WORK_DIR, { recursive: true });

const jobs = new Map();
const shares = new Map();   // library token -> job id
const queue = [];
const running = new Set();

// ── Helpers ────────────────────────────────────────────────────────────────

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Frame-Options': 'DENY',
};

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...SECURITY_HEADERS });
  res.end(JSON.stringify(body));
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(new CaptureError('Request body is too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function parseJson(raw) {
  try { return JSON.parse(raw); } catch (_) { throw new CaptureError('Request body is not valid JSON'); }
}

function keyOk(req) {
  if (!CAPTURE_KEY) return false;
  const got = Buffer.from(String(req.headers['x-aageja-key'] || ''));
  const want = Buffer.from(CAPTURE_KEY);
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}

function baseUrl(req) {
  const proto = (req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim();
  return proto + '://' + req.headers.host;
}

const today = () => new Date().toISOString().slice(0, 10);

/**
 * Accepts an array, { images: [...] }, or the same as text (with or without
 * code fences or words around it). Anything unreadable gives [] and every
 * screen falls back to a description built from its screen name.
 */
function parseDescriptions(v) {
  let x = v;
  if (typeof x === 'string') {
    const s = x.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    if (!s) return [];
    x = null;
    try { x = JSON.parse(s); } catch (_) {
      const a = s.indexOf('['), b = s.lastIndexOf(']');
      if (a > -1 && b > a) { try { x = JSON.parse(s.slice(a, b + 1)); } catch (_) { x = null; } }
    }
  }
  if (x && !Array.isArray(x)) x = x.images || x.screens || x.descriptions || [];
  if (Array.isArray(x)) return x;
  // An answer cut off part way (a long library): keep every complete entry.
  if (typeof v === 'string') {
    const out = [];
    for (const m of v.match(/\{[^{}]*"filename"[^{}]*\}/g) || []) { try { out.push(JSON.parse(m)); } catch (_) {} }
    return out;
  }
  return [];
}

const mdCell = (t) => String(t || '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim();

/** "Admin > Users", or just "Home" when module and screen are the same. */
const screenLabel = (s) => (s.module && s.screen && s.module.toLowerCase() !== s.screen.toLowerCase() ? s.module + ' > ' + s.screen : (s.screen || s.target));

/** Each screen's page text, for the AI step that writes descriptions. */
function aiInput(job) {
  return job.screens.map((s, i) => [
    (i + 1) + '. filename: ' + s.filename,
    '   screen: ' + screenLabel(s),
    ...(s.reached_by ? ['   reached by: ' + s.reached_by] : []),
    '   page title: ' + (s.page_title || ''),
    '   headings: ' + (s.headings || []).join(' | '),
    '   labels: ' + (s.labels || []).slice(0, 20).join(' | '),
    '   controls: ' + (s.elements || []).slice(0, 25).join(' | '),
  ].join('\n')).join('\n\n');
}

const LEVEL_WORDS = {
  links: 'opened menu items, tabs and links',
  buttons: 'opened menu items, tabs, links, buttons and dialogs, and left every form without saving',
  all: 'opened menu items, tabs, links, buttons and dialogs, and pressed buttons that change data',
};

/** "Save, Delete user, Send" from { label: 1 }. */
function listOf(bucket, max = 12) {
  const e = Object.entries(bucket || {});
  return e.slice(0, max).map(([k]) => mdCell(k)).join(', ') +
    (e.length > max ? ', and ' + (e.length - max) + ' more' : '');
}

/** How the walk went, as Markdown. Empty when the run only captured a list of pages. */
function walkMd(job) {
  const w = job.walk;
  if (!w) return '';
  const n = job.screens.length;
  const out = ['**How the capture went through the product**', ''];
  out.push((job.resume ? 'Carrying on from the earlier run, with its clicking choice, it ' : w.mode === 'walk' ? (w.scope ? 'Starting from the URL you entered, it ' : 'Starting from the page after sign-in, it ') : 'On each page you listed, it ') + LEVEL_WORDS[w.level] +
    '. ' + (w.scope ? 'It captured only addresses under ' + w.scope + ', the folder of the URL you entered. ' : '') +
    n + ' screenshot' + (n === 1 ? '' : 's') + ' taken' + (job.resume ? ' in this run' : '') + '.');
  const left = w.left ? ' ' + w.left + ' link' + (w.left === 1 ? '' : 's') + ' and button' + (w.left === 1 ? '' : 's') + ' it found were not tried yet; many lead to screens already captured.' +
    ' To try them, run again with the Continue link in Continue From.' : '';
  if (w.stopped === 'limit') out.push('', 'It stopped at the limit of ' + MAX_SCREENS + ' screenshots a run.' + left);
  else if (w.stopped === 'time') out.push('', 'It stopped after 45 minutes.' + left);
  else if (w.stopped === 'tries') out.push('', 'It stopped after trying 600 screens.' + left);
  else if (w.stopped === 'session') out.push('', job.sign_in === 'self' ? 'It stopped because your sign-in ended.' + left : 'It stopped because the site kept showing its sign-in page.');
  else if (w.stopped === 'failures') out.push('', 'It stopped early: ' + (w.recent_failed || 6) + ' of the last 10 screens it tried could not be opened (see Not captured).' + left);
  const held = Object.entries(w.held || {});
  if (held.length) {
    const k = held.reduce((t, [, x]) => t + x, 0);
    out.push('', 'It stopped clicking on ' + held.map(([a]) => mdCell(a)).join(', ') + ' after 3 clicks in a row there failed' +
      (k ? '; ' + k + ' click' + (k === 1 ? ' there was' : 's there were') + ' left for Continue.' : '.'));
  } else if (!w.stopped) out.push('', 'It opened every screen it found.');
  out.push('');
  // What was opened and what is left: on each page listed, or by area (1.10.0).
  if (w.pages && w.pages.length) {
    out.push('**The pages you listed**', '');
    for (const p of w.pages) {
      out.push('- ' + mdCell(p.page) + ': ' + (p.left
        ? (p.opened ? p.opened + ' opened, ' + p.left + ' not opened yet' : 'nothing on it opened yet (' + p.left + ' to open)')
        : (p.opened ? 'everything on it opened (' + p.opened + ')' : 'nothing on it to open')));
    }
    out.push('');
  } else if (w.areas && Object.keys(w.areas).length) {
    const a = Object.entries(w.areas).sort((x, y) => y[1] - x[1]);
    out.push('**Not opened yet, by area:** ' + a.slice(0, 12).map(([k, n]) => mdCell(k) + ' (' + n + ')').join(', ') + (a.length > 12 ? ', and ' + (a.length - 12) + ' more' : ''), '');
  }
  if (w.level === 'all' && Object.keys(w.pressed).length) out.push('**Buttons pressed that change data:** ' + listOf(w.pressed, 30), '');
  const rows = [];
  if (w.level === 'links') rows.push('- **Buttons and dialogs:** not opened. Choose "Buttons and dialogs" to capture them.');
  if (Object.keys(w.confirmed || {}).length) out.push('**Opened only far enough to capture the box they show, then canceled:** ' + listOf(w.confirmed, 30) + '. Nothing these buttons sent reached the site.', '');
  if (w.level !== 'all' && Object.keys(w.change).length) rows.push('- **Would change data, so not pressed:** ' + listOf(w.change) + '. Choose "Also press buttons that change data" to include them.');
  if (Object.keys(w.never).length) rows.push('- **Never pressed:** ' + listOf(w.never) + '. Signing out, paying and acting as another user are never done.');
  if (Object.keys(w.window).length) rows.push('- **Open a new window, so not followed:** ' + listOf(w.window));
  if (Object.keys(w.site).length) rows.push('- **On another site, so not followed:** ' + listOf(w.site));
  if (w.outside) rows.push('- **Outside ' + mdCell(w.scope) + ', so not followed:** ' + w.outside + ' address' + (w.outside === 1 ? '' : 'es'));
  if (w.browse) rows.push('- **Sorting, paging, carousel and calendar controls, not clicked (they show the same screen):** ' + w.browse);
  const reps = Object.entries(w.repeats || {}).sort((a, b) => b[1] - a[1]);
  if (reps.length) rows.push('- **The same button on each item of a list, opened for the first item only:** ' + reps.slice(0, 12).map(([k, n]) => mdCell(k) + ' (' + n + ' more)').join(', ') + (reps.length > 12 ? ', and ' + (reps.length - 12) + ' more' : ''));
  if (w.unnamed) rows.push('- **Buttons with no name, so not clicked:** ' + w.unnamed);
  if (w.downloads) rows.push('- **Downloads, not opened:** ' + w.downloads);
  if (w.gone) rows.push('- **Could not be reached again:** ' + w.gone + ' (the page had changed since the control was found).');
  if (rows.length) out.push('**Not clicked**', '', ...rows, '');
  const kept = [];
  if (Object.keys(w.errors || {}).length) kept.push('- **Showed the site\'s error message, so not kept, and nothing on it was opened:** ' + listOf(w.errors, 30));
  if (Object.keys(w.unloaded || {}).length) {
    kept.push('- **Did not finish loading, so not kept, and nothing on it was opened:** ' + listOf(w.unloaded, 30));
    if ((w.unloaded_refused || []).length) kept.push('- **Requests the browser had refused while those pages were open:** ' + w.unloaded_refused.map(mdCell).join('; '));
  }
  if (w.same) kept.push('- **The same as a screen already captured, so not kept again:** ' + w.same);
  if (kept.length) out.push('**Opened, but not kept**', '', ...kept, '');
  return out.join('\n');
}

/**
 * Is the library finished? (1.10.0) One paragraph, first on the Library Ready
 * screen and first in the PDF's report, that a user can act on without
 * reading the report: Finished, or Not finished with why, what is left (the
 * pages listed that have nothing or only part opened, or the areas with most
 * left) and the one next step, the Continue link. link is the Continue link
 * and when its deadline, for the screen; the PDF names the screen instead.
 */
function verdictMd(job, remaining, link, when) {
  if (job.mode === 'documents') return docsVerdictMd(job);
  const w = job.walk;
  if (!remaining) {
    let s;
    if (!w) s = 'Every page you listed was captured.';
    else if (w.level === 'links') s = 'It opened every menu item, tab and link it found. Buttons and dialogs were not opened: choose "Buttons and dialogs" to capture them too.';
    else {
      s = 'It opened every page, tab, button and dialog it found. Forms and wizards are captured up to their first step that needs data entered.';
      if (w.level !== 'all' && Object.keys(w.change || {}).length) s += ' Buttons that change data were not pressed; the PDF lists them.';
    }
    return '**Finished.** ' + s;
  }
  const why = w.stopped === 'time' ? 'It stopped after 45 minutes.'
    : w.stopped === 'limit' ? 'It stopped at the limit of ' + MAX_SCREENS + ' screenshots a run.'
    : w.stopped === 'tries' ? 'It stopped after trying 600 screens.'
    : w.stopped === 'failures' ? 'It stopped early because most of its clicks were failing.'
    : w.stopped === 'session' ? (job.sign_in === 'self' ? 'It stopped because your sign-in ended.' : 'It stopped because the site kept showing its sign-in page.')
    : 'It stopped clicking on some screens after 3 failed clicks in a row.';
  const out = ['**Not finished.** ' + why];
  const pages = w.pages || [];
  const none = pages.filter((p) => p.left && !p.opened);
  const part = pages.filter((p) => p.left && p.opened);
  if (none.length) {
    out.push('', 'Nothing opened yet on ' + (none.length === 1 ? 'this page' : 'these ' + none.length + ' pages') + ':', '');
    for (const p of none) out.push('- ' + mdCell(p.page));
  }
  if (part.length) {
    out.push('', 'Partly opened:', '');
    for (const p of part) out.push('- ' + mdCell(p.page) + ' (' + p.left + ' still to open)');
  }
  if (!pages.length) {
    const a = Object.entries(w.areas || {}).sort((x, y) => y[1] - x[1]).slice(0, 3);
    const names = a.length > 1 ? a.slice(0, -1).map(([k]) => mdCell(k)).join(', ') + ' and ' + mdCell(a[a.length - 1][0]) : a.length ? mdCell(a[0][0]) : '';
    const all = Object.keys(w.areas || {}).length === 1;
    out[0] += remaining === 1 ? ' 1 link or button is not opened yet' + (names ? ', in ' + names : '') + '.'
      : ' ' + remaining + ' links and buttons are not opened yet' + (names ? (all ? ', all in ' : ', most of them in ') + names : '') + '.';
  }
  const starts = pages.length ? ' It starts with the pages that have the least opened.' : ' It carries on where this run stopped.';
  out.push('', link
    ? '**To finish:** paste this link into **Continue From** and run the agent again within 24 hours (by ' + when + ').' + starts
    : '**To finish:** run the agent again with the Continue link from the Library Ready screen, within 24 hours.' + starts);
  if (link) out.push('', '`' + link + '`');
  return out.join('\n');
}

/** What was not captured and what to check, as Markdown. Empty when there is nothing to report. */
function reportMd(job) {
  if (job.mode === 'documents') return docsReportMd(job);
  const out = [];
  const walk = walkMd(job);
  if (walk) out.push(walk);
  if (job.not_captured.length) {
    out.push('**Not captured**', '');
    for (const n of job.not_captured) out.push('- ' + mdCell(n.target) + ' — ' + mdCell(n.reason));
    out.push('');
  }
  const warn = job.screens.filter((s) => s.warning);
  if (warn.length) {
    out.push('**Check these screenshots**', '');
    for (const s of warn) out.push('- ' + mdCell(screenLabel(s)) + ' — ' + mdCell(s.warning));
    out.push('');
  }
  // Every request refused, first and in full: what would have changed data.
  const lvl = job.walk ? job.walk.level : (job.click_level || 'links');
  if (job.blocked && job.blocked.length) {
    out.push('**Refused: requests that would change data**', '',
      'The browser stopped ' + job.blocked_requests + ' request' + (job.blocked_requests === 1 ? '' : 's') + ' of these kinds before they reached the site, each with the reason it was refused:', '');
    for (const r of job.blocked) out.push('- ' + mdCell(r));
    out.push('');
  }
  if (job.background_requests) {
    const nreq = job.background_requests + ' request' + (job.background_requests === 1 ? '' : 's');
    const intro = lvl === 'all'
      ? 'The capture pressed buttons that change data. These ' + nreq + ' went through:'
      : 'The pages also sent ' + nreq + ' that were not plain reads (searches, tracking, loading data), as they do for anyone using them. These went through; nothing in their address or content said they change data:';
    out.push('**Other requests the pages made**', '', intro, '');
    for (const r of job.background) out.push('- ' + mdCell(r));
    const more = (job.background_kinds || job.background.length) - job.background.length;
    if (more > 0) out.push('- and ' + more + ' more kind' + (more === 1 ? '' : 's'));
    out.push('');
  }
  return out.join('\n');
}

// ── Documents (1.11.0) ─────────────────────────────────────────────────────

const nWord = (k, one, many) => k + ' ' + (k === 1 ? one : many);

/** "Email - Create: 3 screenshots", or why a file gave none. */
function docLine(d) {
  const name = mdCell(d.name);
  if (d.screenshots && d.left) return name + ': the first ' + d.screenshots + ' of ' + d.found + ' screenshots.';
  if (d.screenshots) return name + ': ' + nWord(d.screenshots, 'screenshot', 'screenshots');
  if (d.left) return name + ': not read (' + nWord(d.left, 'screenshot', 'screenshots') + ').';
  return name + ': ' + mdCell(d.reason || 'No screenshots in this file.');
}

/** Finished, or the files left for the next run; then what each file gave. */
function docsVerdictMd(job) {
  const docs = job.docs || [];
  const waiting = docs.filter((d) => d.left && !d.screenshots).length;
  const partial = docs.some((d) => d.left && d.screenshots);
  const from = docs.filter((d) => d.screenshots).length;
  const head = waiting || partial
    ? '**Not finished.** A run takes up to ' + MAX_SCREENS + ' screenshots.' +
      (waiting ? ' Run the agent again with the ' + (waiting === 1 ? 'file' : 'files') + ' not read.' : '') +
      (partial ? ' To get the rest of a file, split it into smaller files.' : '')
    : '**Finished.** ' + nWord(job.screens.length, 'screenshot', 'screenshots') + ' from ' + nWord(from, 'file', 'files') + '.';
  return [head, '', ...docs.map((d) => '- ' + docLine(d))].join('\n');
}

/** For the end of the PDF, after the verdict (which lists each file): the screenshots to check. */
function docsReportMd(job) {
  const out = [];
  const warn = job.screens.filter((x) => x.warning);
  if (warn.length) {
    out.push('**Check these screenshots**', '');
    for (const x of warn) out.push('- ' + mdCell(screenLabel(x)) + ' — ' + mdCell(x.warning));
    out.push('');
  }
  return out.join('\n');
}

/** Why a documents job saved nothing. */
function docsError(job) {
  const docs = job.docs || [];
  return 'No screenshots were taken from ' + (docs.length === 1 ? 'the file' : 'the files') + '.\n\n' + docs.map((d) => '- ' + docLine(d)).join('\n');
}

/** The Library Ready text for documents. */
function docsSummaryMd(job, rows, pdf, when, missing) {
  const md = [docsVerdictMd(job), ''];
  md.push('**Download:** [' + mdCell(job.product) + ' screenshots (zip)](' + job.library.download_url + '): ' + nWord(rows.length, 'screenshot', 'screenshots'), '');
  if (pdf) md.push('**Catalog:** [' + mdCell(job.product) + ' screenshots (PDF)](' + job.library.pdf_url + '): each screenshot with its name and description', '');
  md.push('Download within 24 hours (by ' + when + ').', '',
    '**Next step**', '',
    'Unzip and upload the folder to a public link: a GitHub folder, a web folder, or a file listing the image links. The Storyboard and Lab Guide Developer uses this link to embed the screenshots, so share it with everyone building courses on this product.', '');
  const notes = [];
  const toCheck = job.screens.filter((x) => x.warning).length;
  if (toCheck) notes.push(nWord(toCheck, 'screenshot', 'screenshots') + ' to check');
  if (missing) notes.push(nWord(missing, 'description', 'descriptions') + ' not written (the screen name is used)');
  if (notes.length) {
    const list = notes.join(' and ');
    md.push(list.charAt(0).toUpperCase() + list.slice(1) + '. ' + (pdf ? 'Details are at the end of the PDF.' : 'Details are below.'), '');
  }
  if (!pdf) {
    md.push('**Screenshots**', '', '| Screen | Description |', '|---|---|');
    job.library_rows.forEach((r, i) => md.push('| [' + mdCell(screenLabel(job.screens[i])) + '](' + r.url + ') | ' + mdCell(r.description) + ' |'));
    md.push('', docsReportMd(job));
  }
  return md.join('\n');
}

/** One line for the agent's "Still capturing" screen. */
function statusLine(job) {
  if (job.status === 'queued') {
    const ahead = queue.indexOf(job);
    return ahead > 0 ? 'Waiting to start: ' + ahead + ' capture' + (ahead === 1 ? '' : 's') + ' ahead of yours.' : 'Waiting to start: yours is next.';
  }
  if (job.status === 'running' && job.mode === 'documents') {
    const total = job.progress.total;
    const at = Math.max(1, Math.min((job.docs || []).length, total));
    return (total === 1 ? 'Reading the file. ' : 'Reading file ' + at + ' of ' + total + '. ') +
      nWord(job.screens.length, 'screenshot', 'screenshots') + ' so far.';
  }
  if (job.status === 'running') {
    const n = job.progress ? job.progress.done : 0;
    return n + ' screenshot' + (n === 1 ? '' : 's') + ' so far.';
  }
  if (job.status === 'sign_in' && job._signin) {
    const m = Math.max(1, Math.ceil((job._signin.deadline - Date.now()) / 60000));
    return 'Waiting for you to sign in (' + nWord(m, 'minute', 'minutes') + ' left).';
  }
  return '';
}

/** The sign-in link while a capture waits for the user to sign in (1.13.0). */
function signInUrl(job, req) {
  return job.status === 'sign_in' && job._signin ? baseUrl(req) + '/signin/' + job.id + '/' + job._signin.token : '';
}

function publicJob(job, req) {
  const b = baseUrl(req);
  return {
    job_id: job.id,
    status: job.status,
    stage: job.stage,
    queue_position: job.status === 'queued' ? queue.indexOf(job) + 1 : 0,
    status_line: statusLine(job),
    ...(job.sign_in === 'self' ? { sign_in: 'self', sign_in_url: signInUrl(job, req) } : {}),
    progress: job.progress,
    product: job.product,
    client: job.client,
    click_level: job.click_level,
    mode: job.mode === 'documents' ? 'documents' : job.targets.length ? 'list' : 'walk',
    environment_url: job.environment_url,
    image_size: job.size ? job.size.width + 'x' + job.size.height : 'original',
    documents: job.docs,
    captured_count: job.screens.length,
    not_captured_count: job.not_captured.length,
    masked_count: job.masked,
    blocked_requests: job.blocked_requests,
    background_requests: job.background_requests,
    screens: job.screens.map((s) => ({
      ...s,
      preview_url: b + '/capture/image/' + job.id + '/' + encodeURIComponent(s.folder) + '/' + encodeURIComponent(s.filename),
      ...(job.shot_token
        ? { shot_url: b + '/shot/' + job.id + '/' + job.shot_token + '/' + encodeURIComponent(s.folder) + '/' + encodeURIComponent(s.filename) }
        : {}),
    })),
    not_captured: job.not_captured.map((n) => ({ ...n, ...(n.debug_image ? { debug_preview_url: b + '/capture/image/' + job.id + '/_debug/' + n.debug_image } : {}) })),
    error: job.error || null,
    ai_input: aiInput(job),
    report_md: reportMd(job),
    debug_preview_url: job.debug_image ? b + '/capture/image/' + job.id + '/_debug/' + job.debug_image : null,
    trace: job.trace,
    blocked: job.blocked,
    background: job.background,
    library: job.library || null,
    walk: job.walk ? { level: job.walk.level, mode: job.walk.mode, stopped: job.walk.stopped, tried: job.walk.tried, unchanged: job.walk.nochange, same: job.walk.same || 0, error_pages: Object.keys(job.walk.errors || {}).length, not_loaded: Object.keys(job.walk.unloaded || {}).length, not_reached: job.walk.left, failed: job.walk.failed } : null,
  };
}

/**
 * The progress check while a capture is queued, running or waiting for
 * sign-in (1.14.3): only what the agent's waiting screens and routers read.
 * The whole record (publicJob) comes once the capture has finished.
 */
const BRIEF_STATUSES = new Set(['queued', 'running', 'sign_in']);
function briefJob(job, req) {
  return {
    job_id: job.id,
    status: job.status,
    stage: job.stage,
    queue_position: job.status === 'queued' ? queue.indexOf(job) + 1 : 0,
    status_line: statusLine(job),
    ...(job.sign_in === 'self' ? { sign_in: 'self', sign_in_url: signInUrl(job, req) } : {}),
    progress: job.progress,
    mode: job.mode === 'documents' ? 'documents' : job.targets.length ? 'list' : 'walk',
    captured_count: job.screens.length,
    not_captured_count: job.not_captured.length,
    error: job.error || null,
  };
}

// ── Job runner ─────────────────────────────────────────────────────────────

/** Starts waiting jobs until CAPACITY are running. */
function pump() {
  while (running.size < CAPACITY && queue.length) runJob(queue.shift());
}

async function runJob(job) {
  running.add(job);
  const creds = job._creds;
  delete job._creds;
  job.status = 'running';
  job.started = Date.now();
  saveJob(job);
  console.log('[job ' + job.id + '] started: ' + (job.mode === 'documents' ? creds.documents.length + ' document(s)' : (job.targets.length ? job.targets.length + ' target(s)' : 'walk') + ', clicking ' + job.click_level) + ' (' + running.size + ' running)');
  try {
    if (job.mode === 'documents') {
      await runDocuments(job, creds.documents, path.join(WORK_DIR, job.id));
      job.status = job.screens.length ? 'captured' : 'failed';
      if (!job.screens.length) job.error = docsError(job);
    } else {
      await runCapture(job, creds, path.join(WORK_DIR, job.id));
      job.status = job.screens.length ? 'captured' : 'failed';
      if (!job.screens.length) job.error = 'No pages were captured. See the reasons listed for each page.';
    }
  } catch (e) {
    job.status = 'failed';
    job.error = e.userMessage || ('The capture stopped: ' + String(e.message || e).split('\n')[0].slice(0, 200));
  } finally {
    creds.username = null;
    creds.password = null;
    creds.documents = null;
    job.stage = '';
    job.finished = Date.now();
    console.log('[job ' + job.id + '] ' + job.status + ': ' + job.screens.length + ' captured, ' + job.not_captured.length + ' not captured');
    running.delete(job);
    saveJob(job);
    setImmediate(pump);
  }
}

// ── Jobs on disk ───────────────────────────────────────────────────────────
// Each job's record sits in its own folder, next to its images, so a restart
// (a redeploy) finds every library that is still within its 24 hours. The
// password is never part of the record (it lives only in job._creds, in
// memory, until the browser closes).

const jobFile = (id) => path.join(WORK_DIR, id, 'job.json');

function saveJob(job) {
  try {
    fs.mkdirSync(path.join(WORK_DIR, job.id), { recursive: true });
    const tmp = jobFile(job.id) + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(job, (k, v) => (k === '_creds' || k === '_signin' ? undefined : v)));
    fs.renameSync(tmp, jobFile(job.id));
  } catch (e) {
    console.error('[job ' + job.id + '] record not written: ' + String(e && e.message || e).split('\n')[0]);
  }
}

function loadJobs() {
  let n = 0, cut = 0;
  for (const id of fs.readdirSync(WORK_DIR)) {
    if (!/^[a-f0-9]{24}$/.test(id)) continue;
    let job;
    try { job = JSON.parse(fs.readFileSync(jobFile(id), 'utf8')); } catch (_) { continue; }
    if (!job || job.id !== id) continue;
    // Queued or running when the service stopped: it cannot carry on without
    // the password, which was never written down.
    if (job.status === 'queued' || job.status === 'running' || job.status === 'sign_in') {
      job.error = job.status === 'queued'
        ? 'The capture service restarted before your capture started. Run the agent again.'
        : 'The capture service restarted during your capture. Run the agent again.';
      job.status = 'failed';
      job.stage = '';
      job.finished = job.finished || Date.now();
      saveJob(job);
      cut++;
    }
    jobs.set(id, job);
    if (job.share && job.status === 'done') shares.set(job.share, id);
    n++;
  }
  if (n) console.log('Read ' + n + ' job(s) from ' + WORK_DIR + (cut ? '; ' + cut + ' interrupted by the restart' : ''));
}

/** A job ends RETENTION_HOURS after it finished; a saved library, that long after it was saved. */
const jobEnds = (job) => job.expires || ((job.finished || job.created) + RETENTION_MS);

function purge() {
  const now = Date.now();
  for (const [id, job] of jobs) {
    if (running.has(job) || job.status === 'queued') continue;
    if (jobEnds(job) < now) {
      fs.rmSync(path.join(WORK_DIR, id), { recursive: true, force: true });
      if (job.share) shares.delete(job.share);
      jobs.delete(id);
    }
  }
  for (const name of fs.readdirSync(WORK_DIR)) if (!jobs.has(name)) {
    const p = path.join(WORK_DIR, name);
    try { if (fs.statSync(p).mtimeMs < now - RETENTION_MS) fs.rmSync(p, { recursive: true, force: true }); } catch (_) {}
  }
}
loadJobs();
purge();
setInterval(purge, 10 * 60 * 1000).unref();

// A redeploy stops the service with SIGTERM. Playwright listens for it too
// (it closes the browsers), which would otherwise keep the service alive with
// every running capture cut short and recorded as finished. Record them as
// interrupted, then exit.
let stopping = false;
function shutdown(sig) {
  if (stopping) return;
  stopping = true;
  const cut = [...running, ...queue];
  for (const job of cut) {
    job.error = job.status === 'queued'
      ? 'The capture service restarted before your capture started. Run the agent again.'
      : 'The capture service restarted during your capture. Run the agent again.';
    job.status = 'failed';
    job.stage = '';
    job.finished = Date.now();
    saveJob(job);
  }
  console.log(sig + ': stopping' + (cut.length ? ', ' + cut.length + ' capture(s) interrupted' : ''));
  process.exit(0);
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// ── Routes ─────────────────────────────────────────────────────────────────

/** The environment must be a named site on the public internet. */
async function checkEnvironment(raw) {
  let env;
  try { env = new URL(String(raw || '').trim()); } catch (_) { throw new CaptureError('The environment address must be a full web address starting with https://'); }
  if (env.protocol !== 'https:' && !(ALLOW_LOCAL && env.protocol === 'http:')) throw new CaptureError('The environment address must start with https://');
  if (env.username || env.password) throw new CaptureError('Put the username and password in their own fields, not in the address.');
  if (ALLOW_LOCAL) return env;
  const host = env.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (/^[\d.]+$/.test(host) || host.includes(':')) throw new CaptureError('Use the environment\'s web address by name, not a numeric address.');
  if (isInternalName(host)) throw new CaptureError('This address is not on the public internet, so it cannot be captured.');
  let addrs;
  try { addrs = await dns.lookup(host, { all: true }); } catch (_) { throw new CaptureError('The environment address could not be found. Check it is typed correctly.'); }
  if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) throw new CaptureError('This address is not on the public internet, so it cannot be captured.');
  return env;
}

async function start(req, res) {
  const body = parseJson(await readBody(req, 64 * 1024));
  const product = String(body.product || body.product_name || '').trim();
  const client = String(body.client || body.client_name || '').trim();
  const username = String(body.username || '');
  const password = String(body.password || '');
  if (!product) throw new CaptureError('Product name is required');
  // "I'll sign in myself" (1.13.0): blank, or "self".
  const signIn = String(body.sign_in || '').trim().toLowerCase();
  if (signIn && signIn !== 'self') throw new CaptureError('Sign-in must be blank or self.');
  const selfSignIn = signIn === 'self';
  // Screenshots from documents (1.11.0): no environment and no sign-in.
  const docs = parseDocuments(body.documents);
  if (docs.length && selfSignIn) throw new CaptureError('Screenshots from documents need no sign-in. Leave Sign-in blank.');
  if (docs.length) return startDocuments(req, res, body, product, client, docs);
  if (Array.isArray(body.documents)) throw new CaptureError('No PDF file was received. Upload the files again.');
  if (selfSignIn && (username.trim() || password)) throw new CaptureError('Leave the username and password blank when you sign in yourself.');
  // Both, or neither for an address that opens without signing in.
  if (!!username.trim() !== !!password) throw new CaptureError('Enter both the username and the password, or leave both blank if the address opens the product without signing in.');
  const env = await checkEnvironment(body.environment_url);
  // links (default), buttons or all. See the v1.5.0 notes.
  const clickLevel = String(body.click_level || 'links').trim().toLowerCase();
  if (!LEVELS.includes(clickLevel)) throw new CaptureError('Clicking must be links, buttons or all.');

  // No pages listed: the service walks the product.
  const targets = parseTargets(body.targets, env.href);

  // Continue an earlier walk: its library link (or token) from the Library Ready screen.
  let earlier = null;
  const cont = String(body.continue_from || '').trim();
  if (cont) {
    const t = (cont.match(/\/library\/([a-f0-9]{32})(?:\/|$)/) || cont.match(/^([a-f0-9]{32})$/) || [])[1];
    const j = t && shares.has(t) ? jobs.get(shares.get(t)) : null;
    if (!j || j.status !== 'done' || !j.expires || Date.now() > j.expires) throw new CaptureError('The Continue From link has expired or is not a Screenshot Library Builder link. Leave Continue From blank to start a new capture.');
    if (j.mode === 'documents') throw new CaptureError('The Continue From link is for screenshots taken from documents. Leave Continue From blank to start a new capture.');
    if (targets.length) throw new CaptureError('Leave Pages blank to continue an earlier run.');
    if (new URL(j.environment_url).host !== env.host) throw new CaptureError('The Continue From link is for a different environment address. Use the same address as the earlier run.');
    if (!j.walkState) throw new CaptureError('The earlier run captured every screen it found, so there is nothing to continue.');
    earlier = j;
  }
  const size = parseSize(body.image_size);
  const maskWords = (Array.isArray(body.mask_words) ? body.mask_words : String(body.mask_words || '').split(/[\n,]/))
    .map((s) => String(s).trim()).filter((s) => s.length >= 2).slice(0, 50);

  const id = crypto.randomBytes(12).toString('hex');
  const job = {
    id, status: 'queued', stage: '', created: Date.now(),
    product: earlier ? earlier.product : product, client: earlier ? earlier.client : client,
    environment_url: env.href, size: earlier ? earlier.size : size, mask_words: maskWords, targets,
    click_level: earlier ? earlier.walkState.level : clickLevel,
    progress: { done: 0, total: targets.length || 1, current: '' },
    screens: [], not_captured: [], masked: 0, blocked_requests: 0, blocked: [], trace: [], debug_image: '',
    background_requests: 0, background: [],
    // A picture link for each screenshot, for the description step (1.14.0:
    // live captures too, as documents since 1.12.0).
    shot_token: crypto.randomBytes(16).toString('hex'),
    _creds: { username, password },
  };
  // Not secret: whether the user signs in themselves, and whether a password
  // was entered (Library Ready's "Change the sandbox password" step).
  if (selfSignIn) job.sign_in = 'self';
  if (password) job.used_password = true;
  if (earlier) {
    // This run's library starts as a copy of the earlier one, so it does not
    // depend on the earlier run's links staying up.
    job.resume = JSON.parse(JSON.stringify(earlier.walkState));
    job.prior = { rows: earlier.rows.map((r) => ({ ...r })), not_captured: (earlier.library_not_captured || []).slice(), reports: (earlier.reports || []).slice() };
    job.runs = (earlier.runs || 1) + 1;
    const from = path.join(WORK_DIR, earlier.id);
    const to = path.join(WORK_DIR, id);
    for (const r of earlier.rows) {
      for (const [a, b] of [[path.join(from, r.folder, r.filename), path.join(to, r.folder, r.filename)],
        [path.join(from, '_thumbs', r.folder, r.filename.replace(/\.png$/, '.jpg')), path.join(to, '_thumbs', r.folder, r.filename.replace(/\.png$/, '.jpg'))]]) {
        if (!fs.existsSync(a)) continue;
        fs.mkdirSync(path.dirname(b), { recursive: true });
        fs.copyFileSync(a, b);
      }
    }
  }
  jobs.set(id, job);
  queue.push(job);
  saveJob(job);
  const position = queue.indexOf(job) + 1;
  setImmediate(pump);
  send(res, 202, {
    job_id: id,
    status: job.status,
    queue_position: running.size < CAPACITY ? 0 : position,
    targets: targets.length,
    continues: earlier ? earlier.rows.length : 0,
    status_url: baseUrl(req) + '/capture/status/' + id,
  });
}

/** A documents job: the files' links (kept in memory only, like a password). */
function startDocuments(req, res, body, product, client, docs) {
  const maskWords = (Array.isArray(body.mask_words) ? body.mask_words : String(body.mask_words || '').split(/[\n,]/))
    .map((s) => String(s).trim()).filter((s) => s.length >= 2).slice(0, 50);
  const id = crypto.randomBytes(12).toString('hex');
  const job = {
    id, status: 'queued', stage: '', created: Date.now(), mode: 'documents',
    shot_token: crypto.randomBytes(16).toString('hex'),
    product, client, environment_url: '', size: null, mask_words: maskWords, targets: [],
    click_level: '', progress: { done: 0, total: docs.length, current: '' },
    screens: [], not_captured: [], masked: 0, blocked_requests: 0, blocked: [], trace: [], debug_image: '',
    background_requests: 0, background: [], docs: [],
    _creds: { username: '', password: '', documents: docs },
  };
  jobs.set(id, job);
  queue.push(job);
  saveJob(job);
  const position = queue.indexOf(job) + 1;
  setImmediate(pump);
  send(res, 202, {
    job_id: id,
    status: job.status,
    queue_position: running.size < CAPACITY ? 0 : position,
    targets: 0,
    documents: docs.length,
    continues: 0,
    status_url: baseUrl(req) + '/capture/status/' + id,
  });
}

async function finalize(req, res, job) {
  // Saving twice returns the first save.
  if (job.status === 'done' && job.library) return send(res, 200, { ...job.library, images: job.library_rows || [], not_captured: job.not_captured.map((n) => ({ target: n.target, reason: n.reason })) });
  if (job.status !== 'captured') {
    throw new CaptureError(job.status === 'failed' ? 'This capture failed, so there is nothing to save.' : 'This capture is still running. Check its status first.');
  }
  // The body is the AI step's output as plain text (from the agent), or
  // { descriptions }.
  const raw = await readBody(req, 1024 * 1024);
  let body = null;
  try { body = JSON.parse(raw); } catch (_) { body = null; }
  const wrapped = body && typeof body === 'object' && !Array.isArray(body) && 'descriptions' in body;
  const share = crypto.randomBytes(16).toString('hex');
  const base = baseUrl(req) + '/library/' + share + '/';
  const encPath = (p) => p.split('/').map(encodeURIComponent).join('/');

  const descs = parseDescriptions(wrapped ? body.descriptions : raw);
  const byName = new Map(descs.filter((d) => d && d.filename).map((d) => [String(d.filename).trim(), d]));
  const date = today();
  const dir = path.join(WORK_DIR, job.id);
  const files = [];
  const rows = [];
  let missing = 0;
  // A run that continued an earlier one starts from that run's library: its
  // screenshots were copied here when this run started.
  const prior = job.prior || { rows: [], not_captured: [] };
  for (const r of prior.rows) {
    const rel = r.folder + '/' + r.filename;
    const f = path.join(dir, r.folder, r.filename);
    if (!fs.existsSync(f)) continue;
    files.push({ name: rel, content: fs.readFileSync(f) });
    rows.push(r);
  }
  const earlier = rows.length;
  for (const s of job.screens) {
    const d = byName.get(s.filename) || {};
    if (!d.description) missing++;
    const fallback = s.module.toLowerCase() === s.screen.toLowerCase() ? s.screen : s.module + ' — ' + s.screen;
    const description = String(d.description || fallback).trim();
    const alt = String(d.alt || description).trim();
    const rel = s.folder + '/' + s.filename;
    const out = png.embed(fs.readFileSync(path.join(dir, s.folder, s.filename)), {
      Title: s.screen, Description: description, Alt: alt, Screen: s.module + ' > ' + s.screen,
      Source: s.source_path, Captured: date, Elements: s.elements.join('; '),
      Software: 'AaGeJa Screenshot Library Builder ' + VERSION,
    });
    files.push({ name: rel, content: out });
    // url is relative to library.json, so the file still works once the
    // folder is uploaded somewhere else.
    rows.push({
      folder: s.folder, filename: s.filename, url: encPath(rel),
      description, alt, elements: s.elements, module: s.module, screen: s.screen,
      page_title: s.page_title, source_path: s.source_path, captured: date,
    });
  }
  const notCaptured = prior.not_captured.concat(job.not_captured.map((n) => ({ target: n.target, reason: n.reason })));
  const library = {
    product: job.product, client: job.client,
    captured: date, image_size: job.size ? job.size.width + 'x' + job.size.height : 'original', count: rows.length,
    images: rows, not_captured: notCaptured,
  };
  const libraryJson = Buffer.from(JSON.stringify(library, null, 2) + '\n', 'utf8');
  const remaining = job.walkState ? job.walk.left : 0;
  const readMe = Buffer.from([
    'Screenshot library: ' + job.product + (job.client ? ' (' + job.client + ')' : '') + ', ' + rows.length + ' screenshot' + (rows.length === 1 ? '' : 's') + ', captured ' + date + '.',
    '',
    'screenshot-catalog.pdf shows every screenshot with its name and description, for reviewing and sharing.',
    '',
    'To use these screenshots in storyboards and lab guides:',
    '',
    '1. Unzip this file. Keep the folders as they are. library.json lists every screenshot with its description; the Storyboard and Lab Guide Developer reads it.',
    '2. Upload everything to a folder anyone can open by link: a Google Drive folder shared as "Anyone with the link" (Viewer), a public GitHub repository, a public Amazon S3 or Google Cloud Storage bucket, or a public web folder. SharePoint and OneDrive cannot be used yet.',
    '3. In the Storyboard and Lab Guide Developer, paste the link into the Screenshot Library URL field: for Google Drive or GitHub, the link to the folder; for anywhere else, the link to library.json in it. Use the same link for every storyboard and lab guide that needs these screenshots.',
    '',
  ].join('\r\n'), 'utf8');
  // How the capture went, for every run in this library: the PDF holds all of
  // them, and the screen's counts are totals.
  const w0 = job.walk;
  const thisRun = {
    run: job.runs || 1, md: reportMd(job),
    check: job.screens.filter((x) => x.warning).length,
    errors: w0 ? Object.keys(w0.errors || {}).length : 0,
    unloaded: w0 ? Object.keys(w0.unloaded || {}).length : 0,
  };
  const reports = (prior.reports || []).concat([thisRun]);
  job.reports = reports;
  const runsReport = reports.length > 1 ? reports.map((r) => '**Run ' + r.run + '**\n\n' + r.md).join('\n\n') : thisRun.md;
  // The PDF's report starts with the verdict; the screen shows it first anyway.
  const pdfReport = verdictMd(job, remaining, '', '') + '\n\n' + runsReport;
  let pdf = null;
  try {
    for (const f of files) fs.writeFileSync(path.join(dir, ...f.name.split('/')), f.content);
    fs.writeFileSync(path.join(dir, 'library.json'), libraryJson);
    // The catalog: made here, kept if it fails (the library is saved without it).
    try {
      const out = path.join(dir, 'screenshots.pdf');
      await buildCatalogue({
        dir, rows, product: job.product, client: job.client, captured: date,
        size: job.size ? job.size.width + ' × ' + job.size.height : 'from ' + nWord((job.docs || []).filter((d) => d.screenshots).length, 'file', 'files'),
        reportMd: pdfReport, outFile: out, fit: job.mode === 'documents',
      });
      pdf = fs.readFileSync(out);
    } catch (e) {
      console.error('[job ' + job.id + '] catalog not made: ' + String(e && e.message || e).split('\n')[0]);
    }
    fs.writeFileSync(path.join(dir, 'screenshots.zip'), zip.build([
      ...files, { name: 'library.json', content: libraryJson }, { name: 'READ ME.txt', content: readMe },
      ...(pdf ? [{ name: 'screenshot-catalog.pdf', content: pdf }] : []),
    ]));
  } catch (e) {
    console.error('[job ' + job.id + '] save failed: ' + String(e && e.message || e).split('\n')[0]);
    throw new CaptureError('The library could not be saved. Run the agent again.');
  }
  job.status = 'done';
  job.share = share;
  job.expires = Date.now() + RETENTION_MS;
  job.rows = rows;
  job.library_not_captured = notCaptured;
  shares.set(share, job.id);
  job.library = {
    library_url: base + 'library.json',
    download_url: base + 'screenshots.zip',
    pdf_url: pdf ? base + 'screenshots.pdf' : null,
    expires: new Date(job.expires).toISOString(),
    written: rows.length, new_screens: rows.length - earlier, earlier_screens: earlier,
    descriptions_missing: missing, screens_left: remaining,
  };
  job.library_rows = rows.map((r) => ({ ...r, url: base + r.url }));
  console.log('[job ' + job.id + '] library ready: ' + rows.length + ' image(s)' + (earlier ? ' (' + earlier + ' from earlier runs)' : '') + (pdf ? ', catalog' : '') + ', kept ' + RETENTION_HOURS + ' hours');
  const n = rows.length - earlier;
  // The screen says only what to do: get the download into the customer's
  // own shared folder (it lasts; every storyboard reads it from there), the
  // PDF, when the links stop, a short outcome, and the Continue link when a
  // walk left links and buttons to try. The screenshots and the full report
  // are in the PDF; the table is shown only if the PDF could not be made.
  const toCheck = reports.reduce((n, r) => n + (r.check || 0), 0);
  const errorPages = reports.reduce((n, r) => n + (r.errors || 0), 0);
  const unloaded = reports.reduce((n, r) => n + (r.unloaded || 0), 0);
  // The screen, in the order a user acts on it: capture more (when the run
  // stopped at its limit), the download and catalog, what to do with them,
  // then one line on anything not kept or to check. The detail is in the PDF.
  const when = whenUtc(job.expires);
  const plural = (k, one, many) => k + ' ' + (k === 1 ? one : many);
  const md = [];
  md.push(verdictMd(job, remaining, remaining ? job.library.library_url : '', when), '');
  md.push('**Download:** [' + mdCell(job.product) + ' screenshots (zip)](' + job.library.download_url + '): ' + plural(rows.length, 'screenshot', 'screenshots') +
    (earlier ? ' from all runs. Replaces any earlier download.' : ''), '');
  if (pdf) md.push('**Catalog:** [' + mdCell(job.product) + ' screenshots (PDF)](' + job.library.pdf_url + '): each screenshot with its name and description', '');
  md.push('Download within 24 hours (by ' + when + ').', '',
    job.used_password ? '**Next steps**' : '**Next step**', '',
    '1. Unzip and upload the folder to a public link: a GitHub folder, a web folder, or a file listing the image links. The Storyboard and Lab Guide Developer uses this link to embed the screenshots, so share it with everyone building courses on this product.',
    ...(job.used_password ? ['2. Change the sandbox password.'] : []), '');
  const notes = [];
  if (job.walk && job.walk.stopped === 'failures') notes.push('it stopped early because most clicks were failing');
  const heldAreas = job.walk ? Object.keys(job.walk.held || {}).length : 0;
  if (heldAreas) notes.push('it stopped clicking on ' + plural(heldAreas, 'screen', 'screens') + ' after 3 failed clicks in a row');
  if (notCaptured.length) notes.push(plural(notCaptured.length, 'page', 'pages') + ' not captured');
  if (errorPages) notes.push(plural(errorPages, 'error page', 'error pages') + ' not kept');
  if (unloaded) notes.push(plural(unloaded, 'page', 'pages') + ' that did not finish loading not kept');
  if (toCheck) notes.push(plural(toCheck, 'screenshot', 'screenshots') + ' to check');
  if (missing) notes.push(plural(missing, 'description', 'descriptions') + ' not written (the screen name is used)');
  if (notes.length) {
    const list = notes.length > 1 ? notes.slice(0, -1).join(', ') + ' and ' + notes[notes.length - 1] : notes[0];
    md.push(list.charAt(0).toUpperCase() + list.slice(1) + '. ' + (pdf ? 'Details are at the end of the PDF.' : 'Details are below.'), '');
  }
  if (!pdf) {
    // No catalog: the screenshots and the report go on the screen instead.
    md.push(earlier ? '**New in this run**' : '**Screenshots**', '', '| Screen | Description |', '|---|---|');
    job.library_rows.slice(earlier).forEach((r, i) => md.push('| [' + mdCell(screenLabel(job.screens[i])) + '](' + r.url + ') | ' + mdCell(r.description) + ' |'));
    md.push('');
    if (runsReport) md.push(runsReport);
  }
  job.library.summary_md = job.mode === 'documents' ? docsSummaryMd(job, rows, pdf, when, missing) : md.join('\n');
  saveJob(job);
  send(res, 200, { ...job.library, images: job.library_rows, not_captured: notCaptured });
}

/** "28 Oct 2026, 14:05 UTC" */
function whenUtc(ms) {
  const d = new Date(ms);
  const mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()];
  return d.getUTCDate() + ' ' + mon + ' ' + d.getUTCFullYear() + ', ' + String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0') + ' UTC';
}

const asciiName = (s) => String(s || '').replace(/[^\x20-\x7E]/g, '').replace(/[\/\\:*?"<>|]/g, '').replace(/\s+/g, ' ').trim() || 'Screenshots';

/**
 * v1.12.0. GET /shot/<job>/<token>/<folder>/<file>.png: one screenshot of a
 * documents capture, for the agent's description step. Only a documents job's
 * own screens, only with its token, and only while the capture is "captured":
 * the link stops working once the library is saved, or when the capture expires.
 */
function serveShot(req, res, m) {
  const notFound = () => send(res, 404, { error: 'Image not found. Images are removed once the library is saved, and after 24 hours.' });
  const job = jobs.get(m[1]);
  // Only between "captured" and the library being saved: the description step's window.
  if (!job || !job.shot_token || job.status !== 'captured') return notFound();
  const got = Buffer.from(m[2]);
  const want = Buffer.from(job.shot_token);
  if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) return notFound();
  let folder, file;
  try { folder = decodeURIComponent(m[3]); file = decodeURIComponent(m[4]); } catch (_) { return notFound(); }
  const s = job.screens.find((x) => x.folder === folder && x.filename === file);
  const f = s && path.join(WORK_DIR, job.id, s.folder, s.filename);
  if (!f || !fs.existsSync(f)) return notFound();
  const buf = fs.readFileSync(f);
  res.writeHead(200, { 'Content-Type': 'image/png', 'Content-Length': buf.length, 'Cache-Control': 'no-store', ...SECURITY_HEADERS });
  return res.end(req.method === 'HEAD' ? undefined : buf);
}

/** GET /library/<token>/<path>: a library's files, until it expires. Only the files listed here are served. */
function serveLibrary(req, res, token, rel) {
  const id = shares.get(token);
  const job = id && jobs.get(id);
  if (!job || job.status !== 'done' || !job.expires || Date.now() > job.expires) {
    return send(res, 404, { error: 'This link has expired. Screenshot libraries are kept for ' + RETENTION_HOURS + ' hours. Run the Screenshot Library Builder again for new links.' });
  }
  const dir = path.join(WORK_DIR, job.id);
  let file, type, extra = {};
  if (rel === 'library.json') { file = path.join(dir, 'library.json'); type = 'application/json; charset=utf-8'; extra = { 'Access-Control-Allow-Origin': '*' }; }
  else if (rel === 'screenshots.zip') {
    file = path.join(dir, 'screenshots.zip'); type = 'application/zip';
    extra = { 'Content-Disposition': 'attachment; filename="' + asciiName(job.product + ' Screenshots') + '.zip"' };
  } else if (rel === 'screenshots.pdf') {
    file = path.join(dir, 'screenshots.pdf'); type = 'application/pdf';
    extra = { 'Content-Disposition': 'inline; filename="' + asciiName(job.product + ' Screenshots') + '.pdf"' };
  } else {
    // Only the images the library lists, this run's and any earlier run's.
    const s = (job.rows || job.screens).find((x) => x.folder + '/' + x.filename === rel);
    if (s) { file = path.join(dir, s.folder, s.filename); type = 'image/png'; }
  }
  if (!file || !fs.existsSync(file)) return send(res, 404, { error: 'Not found' });
  const buf = fs.readFileSync(file);
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': buf.length, 'Cache-Control': 'public, max-age=3600', ...SECURITY_HEADERS, ...extra });
  return res.end(req.method === 'HEAD' ? undefined : buf);
}

/**
 * /signin/<job>/<key>[/frame|/input|/done] (1.13.0): the page where the user
 * signs in themselves, by the sign-in link's own key (no service key). It
 * works only while that capture waits for sign-in. Nothing is logged.
 */
async function serveSignIn(req, res, m, url) {
  const job = jobs.get(m[1]);
  const s = job && job.status === 'sign_in' && job._signin;
  const got = Buffer.from(m[2]);
  const ok = s && Date.now() < s.deadline && got.length === Buffer.byteLength(s.token) && crypto.timingSafeEqual(got, Buffer.from(s.token));
  const what = m[3] || 'page';
  if (what === 'page') {
    if (req.method !== 'GET') return send(res, 405, { error: 'Method not allowed' });
    const nonce = crypto.randomBytes(16).toString('base64');
    const html = ok ? signInPageHtml(job, nonce) : signInEndedHtml(nonce);
    res.writeHead(ok ? 200 : 404, {
      'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', ...SECURITY_HEADERS,
      'Content-Security-Policy': "default-src 'none'; img-src blob:; connect-src 'self'; script-src 'nonce-" + nonce + "'; style-src 'nonce-" + nonce + "' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    });
    return res.end(html);
  }
  if (!ok) return send(res, 404, { error: 'This sign-in link has ended.' });
  const left = String(Math.max(0, Math.round((s.deadline - Date.now()) / 1000)));
  if (what === 'frame' && req.method === 'GET') {
    const f = await s.frame();
    const head = { 'Cache-Control': 'no-store', ...SECURITY_HEADERS, 'X-Left': left, 'X-Popup': s.popup ? '1' : '0' };
    if (!f) { res.writeHead(503, head); return res.end(); }
    const after = Number(url.searchParams.get('seq')) || 0;
    if (f.seq <= after) { res.writeHead(204, { ...head, 'X-Seq': String(f.seq) }); return res.end(); }
    res.writeHead(200, { ...head, 'Content-Type': 'image/jpeg', 'Content-Length': f.buf.length, 'X-Seq': String(f.seq) });
    return res.end(f.buf);
  }
  if (what === 'input' && req.method === 'POST') {
    const done = await s.input(parseJson(await readBody(req, 4096)));
    return send(res, 200, { ok: !!done });
  }
  if (what === 'done' && req.method === 'POST') return send(res, 200, await s.done());
  return send(res, 405, { error: 'Method not allowed' });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    const p = url.pathname;

    if (req.method === 'GET' && p === '/health') {
      return send(res, 200, { status: 'ok', service: 'AaGeJa Capture Service', version: VERSION,
        running: running.size, capacity: CAPACITY, queued: queue.length, storage: STORAGE,
        key_set: !!CAPTURE_KEY, library_hours: RETENTION_HOURS });
    }

    const lib = p.match(/^\/library\/([a-f0-9]{32})\/(.+)$/);
    if (lib && (req.method === 'GET' || req.method === 'HEAD')) {
      let rel;
      try { rel = decodeURIComponent(lib[2]); } catch (_) { return send(res, 404, { error: 'Not found' }); }
      return serveLibrary(req, res, lib[1], rel);
    }

    // v1.12.0: a documents capture's screenshot for the description step, by its picture token (no key).
    const shot = p.match(/^\/shot\/([a-f0-9]{24})\/([a-f0-9]{32})\/([^/]+)\/([^/]+\.png)$/);
    if (shot && (req.method === 'GET' || req.method === 'HEAD')) return serveShot(req, res, shot);

    // v1.13.0: the user's own sign-in, by the sign-in link's key (no service key).
    const si = p.match(/^\/signin\/([a-f0-9]{24})\/([a-f0-9]{32})(?:\/(frame|input|done))?$/);
    if (si) return await serveSignIn(req, res, si, url);

    if (p.startsWith('/capture/')) {
      if (!keyOk(req)) return send(res, 401, { error: 'Missing or wrong X-AaGeJa-Key' });

      let m = p.match(/^\/capture\/image\/([a-f0-9]{24})\/([^/]+)\/([^/]+\.png)$/);
      if (req.method === 'GET' && m) {
        const job = jobs.get(m[1]);
        const folder = decodeURIComponent(m[2]);
        const file = decodeURIComponent(m[3]);
        const isDebug = folder === '_debug' && job && /^debug-\d+\.png$/.test(file) &&
          (job.debug_image === file || job.not_captured.some((n) => n.debug_image === file));
        const s = job && (isDebug ? { folder, filename: file } : job.screens.find((x) => x.folder === folder && x.filename === file));
        const f = s && path.join(WORK_DIR, job.id, s.folder, s.filename);
        if (!f || !fs.existsSync(f)) return send(res, 404, { error: 'Image not found. Images are removed once the library is saved, and after 24 hours.' });
        const buf = fs.readFileSync(f);
        res.writeHead(200, { 'Content-Type': 'image/png', 'Content-Length': buf.length, 'Cache-Control': 'no-store', ...SECURITY_HEADERS });
        return res.end(buf);
      }

      if (req.method === 'POST' && p === '/capture/start') return await start(req, res);
      m = p.match(/^\/capture\/(status|finalize)\/([a-f0-9]{24})$/);
      if (m) {
        const job = jobs.get(m[2]);
        if (!job) return send(res, 404, { error: 'No capture with that id. Captures are kept for 24 hours.' });
        if (req.method === 'GET' && m[1] === 'status') return send(res, 200, BRIEF_STATUSES.has(job.status) ? briefJob(job, req) : publicJob(job, req));
        if (req.method === 'POST' && m[1] === 'finalize') return await finalize(req, res, job);
      }
    }
    send(res, 404, { error: 'Not found' });
  } catch (e) {
    if (e instanceof CaptureError) return send(res, 400, { error: e.userMessage });
    console.error('[error]', String(e && e.message || e).split('\n')[0]);
    send(res, 500, { error: 'Something went wrong on the capture service. Try again; if it happens again, contact AaGeJa.' });
  }
});

server.listen(PORT, () => {
  console.log('AaGeJa Capture Service v' + VERSION + ' on port ' + PORT + ', ' + CAPACITY + ' captures at a time, ' +
    (STORAGE === 'volume' ? 'jobs kept on the volume at ' : 'jobs kept until the next redeploy in ') + WORK_DIR +
    (CAPTURE_KEY ? '' : ' — CAPTURE_KEY not set, keyed routes will refuse'));
});
