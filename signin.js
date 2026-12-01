'use strict';
/**
 * "I'll sign in myself" (1.13.0). The user signs in on the platform's own
 * page, shown live from this capture's browser, then clicks Done. The
 * capture carries on in the same browser.
 *
 *   - liveSignIn waits for the user. While it waits, job._signin holds what
 *     the sign-in routes in server.js use: the link's key, the time limit,
 *     the latest picture of the page, and the user's clicks and keys. It is
 *     kept in memory only, never in the job record or on disk.
 *   - The picture is a JPEG of the page taken when the sign-in page asks for
 *     one, at most four times a second; only the latest is kept. No picture
 *     is written to disk and none goes into the library.
 *   - What the user types is passed to the page as key presses and is never
 *     written, logged or returned.
 *   - Done passes once no password box or verification-code box shows. At the
 *     time limit the run stops. Either way the link stops working.
 *
 * signInPageHtml is the page the link opens: the note on what is and is not
 * kept, the live picture, and Done.
 */

const crypto = require('node:crypto');

const WAIT_MINUTES = Number(process.env.SIGNIN_WAIT_MINUTES) || 10;
const WAIT_MS = WAIT_MINUTES * 60 * 1000;
const FRAME_MS = 250;
const MAX_TEXT = 500;
const KEYS = new Set(['Enter', 'Tab', 'Shift+Tab', 'Backspace', 'Delete', 'Escape', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'Home', 'End', 'PageUp', 'PageDown', 'ControlOrMeta+a']);

/**
 * Waits for the user to sign in on the page. Resolves when Done passes its
 * check; throws at the time limit. helpers: { onSignInPage, hasCodeBox,
 * settle, CaptureError }.
 */
async function liveSignIn(job, page, size, helpers) {
  const { onSignInPage, hasCodeBox, settle, CaptureError } = helpers;
  const s = {
    token: crypto.randomBytes(16).toString('hex'),
    deadline: Date.now() + WAIT_MS,
    popup: false,
  };
  let last = null, lastHash = '', lastAt = 0, seq = 0, shooting = null, ended = false;
  let chain = Promise.resolve();
  let finish;
  const finished = new Promise((r) => { finish = r; });
  const run = (fn) => { const p = chain.then(fn, fn); chain = p.catch(() => {}); return p; };

  /** The latest picture of the page: { buf, seq }, seq rising only when the picture changes. */
  s.frame = async () => {
    if (ended) return null;
    if (!shooting && (!last || Date.now() - lastAt >= FRAME_MS)) {
      shooting = page.screenshot({ type: 'jpeg', quality: 70, caret: 'initial', timeout: 5000 })
        .then((b) => {
          const h = crypto.createHash('sha1').update(b).digest('hex');
          if (h !== lastHash) { last = b; lastHash = h; seq++; }
          lastAt = Date.now();
        })
        .catch(() => {})
        .finally(() => { shooting = null; });
    }
    if (shooting) await shooting;
    return ended || !last ? null : { buf: last, seq };
  };

  /** One click, key, piece of text or scroll from the user, in the order they came. */
  s.input = (ev) => {
    const e = ev && typeof ev === 'object' ? ev : {};
    const num = (v, max) => { const n = Number(v); return Number.isFinite(n) && n >= 0 && n <= max ? n : null; };
    let act = null;
    if (e.type === 'click') {
      const x = num(e.x, size.width), y = num(e.y, size.height);
      if (x !== null && y !== null) act = () => page.mouse.click(x, y);
    } else if (e.type === 'text') {
      const t = typeof e.text === 'string' ? e.text.replace(/\r\n?/g, '\n').slice(0, MAX_TEXT) : '';
      if (t) act = () => page.keyboard.type(t);
    } else if (e.type === 'key') {
      if (KEYS.has(e.key)) act = () => page.keyboard.press(e.key);
    } else if (e.type === 'scroll') {
      const x = num(e.x, size.width), y = num(e.y, size.height);
      const dy = Math.max(-2000, Math.min(2000, Number(e.dy) || 0));
      if (x !== null && y !== null && dy) act = async () => { await page.mouse.move(x, y); await page.mouse.wheel(0, dy); };
    }
    if (!act || ended) return Promise.resolve(false);
    return run(async () => {
      if (ended) return false;
      await act().catch(() => {});
      lastAt = 0;
      return true;
    });
  };

  /** Done: passes once no password box or code box shows. */
  s.done = () => run(async () => {
    if (ended) return { ok: false, message: 'This sign-in link has ended.' };
    await settle(page);
    if ((await onSignInPage(page)) || (await hasCodeBox(page))) {
      return { ok: false, message: 'You still seem to be on a sign-in page. Finish signing in, then click Done.' };
    }
    ended = true;
    finish();
    return { ok: true, message: 'Signed in. Go back to the agent and click Continue.' };
  });

  job._signin = s;
  job.status = 'sign_in';
  job.stage = 'waiting for sign-in';
  let timer;
  const timeout = new Promise((r) => { timer = setTimeout(r, WAIT_MS, 'timeout'); });
  try {
    const how = await Promise.race([finished.then(() => 'done'), timeout]);
    if (how === 'timeout') {
      ended = true;
      throw new CaptureError('No one signed in within ' + WAIT_MINUTES + ' minutes. Run the agent again.');
    }
  } finally {
    clearTimeout(timer);
    ended = true;
    last = null;
    job._signin = null;
    job.status = 'running';
    job.stage = 'signing in';
  }
}

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const STYLE = `
  :root { --ink:#0A1628; --teal:#0D7377; --gold:#F0B429; --cream:#F5F0E8; --border:#E4DDD0; --slate:#5A6A7E; --muted:#9AAABB; --lt:#E6FFFA; --tb:#B2E8E0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; background: var(--cream); color: var(--ink); font-family: Outfit, system-ui, -apple-system, 'Segoe UI', sans-serif; }
  .head { background: #fff; border-bottom: 1px solid var(--border); padding: 18px 40px 16px; }
  .wrap { max-width: 1560px; margin: 0 auto; }
  .brand { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; font-size: 14px; font-weight: 700; letter-spacing: -0.01em; }
  .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--gold); display: inline-block; }
  .ge { color: var(--gold); }
  h1 { font-family: 'Cormorant Garamond', Georgia, serif; font-size: 34px; font-weight: 600; margin: 0; letter-spacing: -0.015em; line-height: 1; }
  .body { padding: 20px 40px 32px; display: flex; flex-direction: column; gap: 14px; }
  .note { background: var(--lt); border: 1px solid var(--tb); border-radius: 10px; padding: 14px 18px; font-size: 13px; color: var(--slate); line-height: 1.55; }
  .note b { color: var(--ink); }
  .note ul { margin: 6px 0 0; padding-left: 18px; }
  .bar { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
  .how { font-size: 13px; color: var(--slate); line-height: 1.5; margin: 0; }
  .left { margin-left: auto; font-size: 12.5px; color: var(--slate); white-space: nowrap; }
  .msg { font-size: 13.5px; font-weight: 600; color: var(--teal); margin: 0; min-height: 20px; }
  .msg.warn { color: #B45309; }
  .msg.err { color: #B91C1C; }
  button { background: var(--teal); color: #fff; border: none; border-radius: 10px; padding: 12px 26px; font: 600 14.5px Outfit, system-ui, sans-serif; cursor: pointer; }
  button:disabled { background: var(--border); cursor: not-allowed; }
  .screen { position: relative; background: #fff; border: 1px solid var(--border); border-radius: 12px; padding: 10px; }
  .screen img { display: block; width: 100%; height: auto; cursor: text; border-radius: 4px; outline: none; }
  .screen.focus { border-color: var(--teal); box-shadow: 0 0 0 3px rgba(13,115,119,0.12); }
  .wait { padding: 60px 20px; text-align: center; color: var(--slate); font-size: 14px; }
  textarea.keys { position: absolute; left: -9999px; top: 0; width: 1px; height: 1px; opacity: 0; }
  .end { background: #fff; border: 1px solid var(--border); border-radius: 12px; padding: 40px; text-align: center; font-size: 15px; line-height: 1.6; }
`;

const FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&family=Cormorant+Garamond:wght@600;700&display=swap">';

function head(title, nonce) {
  return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<meta name="robots" content="noindex, nofollow"><title>' + esc(title) + '</title>' + FONTS +
    '<style nonce="' + nonce + '">' + STYLE + '</style></head>';
}

const brand = '<div class="brand"><span class="dot"></span><span>Aa<span class="ge">Ge</span>Ja</span></div>';

/** The page the sign-in link opens. */
function signInPageHtml(job, nonce) {
  const product = job.product || 'your platform';
  const base = '/signin/' + job.id + '/' + job._signin.token;
  return head('Sign in to ' + product, nonce) + '<body>' +
    '<div class="head"><div class="wrap">' + brand + '<h1>Sign in to ' + esc(product) + '</h1></div></div>' +
    '<div class="body wrap">' +
    '<div class="note"><b>Before you sign in</b><ul>' +
    '<li>AaGeJa does not record your username, password or verification codes. What you type goes straight to your platform\'s sign-in page and is never saved, logged or stored.</li>' +
    '<li>No screenshot of the sign-in page is kept. Capturing starts after you click Done.</li>' +
    '<li>The capture keeps screenshots of your platform\'s screens, with email addresses, phone numbers and your Words to Hide masked, plus the text on those screens, which is used to write each screenshot\'s description.</li>' +
    '<li>Everything the capture keeps is deleted from AaGeJa\'s capture service 24 hours after your library is ready. Download it before then.</li>' +
    '</ul></div>' +
    '<div class="bar"><p class="how">Click and type in the picture as you would in a browser. Paste works; password-manager autofill does not. When you see the platform\'s home page, click Done.</p>' +
    '<span class="left" id="left"></span><button id="done" type="button">Done</button></div>' +
    '<p class="msg" id="msg"></p>' +
    '<div class="screen" id="screen"><div class="wait" id="wait">Loading the sign-in page…</div>' +
    '<img id="shot" alt="Your platform\'s sign-in page" tabindex="0" hidden>' +
    '<textarea class="keys" id="keys" aria-label="Typing goes to the sign-in page" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></textarea></div>' +
    '</div>' +
    '<script nonce="' + nonce + '">' + VIEWER_JS.replace('__BASE__', JSON.stringify(base)) + '</script>' +
    '</body></html>';
}

/** What an ended or wrong link shows. */
function signInEndedHtml(nonce) {
  return head('Sign-in link ended', nonce) + '<body>' +
    '<div class="head"><div class="wrap">' + brand + '<h1>This sign-in link has ended</h1></div></div>' +
    '<div class="body wrap"><div class="end">The capture already has its sign-in, or the time to sign in ran out. Go back to the agent and click Continue to see where your capture is.</div></div>' +
    '</body></html>';
}

// The page's own script: shows the latest picture, sends clicks, keys, pasted
// text and scrolling in order, and Done.
const VIEWER_JS = `
(function () {
  var BASE = __BASE__;
  var img = document.getElementById('shot'), wait = document.getElementById('wait'), keys = document.getElementById('keys');
  var screen = document.getElementById('screen'), msg = document.getElementById('msg'), left = document.getElementById('left'), done = document.getElementById('done');
  var seq = 0, over = false, url = '', queue = [], sending = false;

  function say(t, cls) { msg.textContent = t || ''; msg.className = 'msg' + (cls ? ' ' + cls : ''); }
  function end(t, cls) {
    if (over) return;
    over = true; done.disabled = true; say(t, cls); left.textContent = '';
    img.style.opacity = '0.35'; img.style.cursor = 'default'; keys.blur();
  }
  function minutes(s) { var m = Math.max(0, Math.ceil(s / 60)); return m + (m === 1 ? ' minute' : ' minutes') + ' left'; }

  function poll() {
    if (over) return;
    fetch(BASE + '/frame?seq=' + seq, { cache: 'no-store' }).then(function (r) {
      if (r.status === 404) { end('This sign-in link has ended. Go back to the agent and click Continue.', 'warn'); return null; }
      var l = r.headers.get('X-Left'); if (l) left.textContent = minutes(Number(l));
      if (r.headers.get('X-Popup') === '1' && !msg.textContent) say('The sign-in opened a new window, which this page cannot show. Use the site\\'s own email-and-password sign-in if it has one.', 'warn');
      if (r.status !== 200) return null;
      seq = Number(r.headers.get('X-Seq')) || seq;
      return r.blob();
    }).then(function (b) {
      if (b && !over) {
        var u = URL.createObjectURL(b);
        img.onload = function () { if (url) URL.revokeObjectURL(url); url = u; };
        img.src = u; img.hidden = false; wait.hidden = true;
      }
    }).catch(function () {}).then(function () { if (!over) setTimeout(poll, 300); });
  }

  function send() {
    if (sending || !queue.length || over) return;
    sending = true;
    var ev = queue.shift();
    while (ev.type === 'text' && queue.length && queue[0].type === 'text' && (ev.text + queue[0].text).length <= 500) ev.text += queue.shift().text;
    fetch(BASE + '/input', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(ev) })
      .then(function (r) { if (r.status === 404) end('This sign-in link has ended. Go back to the agent and click Continue.', 'warn'); })
      .catch(function () {}).then(function () { sending = false; send(); });
  }
  function push(ev) { if (over) return; queue.push(ev); send(); }

  function point(e) {
    var r = img.getBoundingClientRect();
    return { x: Math.round((e.clientX - r.left) * img.naturalWidth / r.width), y: Math.round((e.clientY - r.top) * img.naturalHeight / r.height) };
  }
  img.addEventListener('mousedown', function (e) { e.preventDefault(); });
  img.addEventListener('click', function (e) { var p = point(e); push({ type: 'click', x: p.x, y: p.y }); keys.focus(); });
  img.addEventListener('wheel', function (e) { e.preventDefault(); var p = point(e); push({ type: 'scroll', x: p.x, y: p.y, dy: Math.round(e.deltaY) }); }, { passive: false });
  keys.addEventListener('focus', function () { screen.classList.add('focus'); });
  keys.addEventListener('blur', function () { screen.classList.remove('focus'); });

  var NAMED = { Enter: 1, Tab: 1, Backspace: 1, Delete: 1, Escape: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, Home: 1, End: 1, PageUp: 1, PageDown: 1 };
  keys.addEventListener('keydown', function (e) {
    if (e.isComposing) return;
    var mod = e.ctrlKey || e.metaKey;
    if (mod && (e.key === 'v' || e.key === 'V')) return;
    e.preventDefault();
    if (mod && (e.key === 'a' || e.key === 'A')) return push({ type: 'key', key: 'ControlOrMeta+a' });
    if (mod || e.altKey) return;
    if (e.key === 'Tab' && e.shiftKey) return push({ type: 'key', key: 'Shift+Tab' });
    if (NAMED[e.key]) return push({ type: 'key', key: e.key });
    if (e.key.length === 1) push({ type: 'text', text: e.key });
  });
  keys.addEventListener('paste', function (e) {
    e.preventDefault();
    var t = (e.clipboardData && e.clipboardData.getData('text')) || '';
    if (t) push({ type: 'text', text: t.slice(0, 500) });
  });

  done.addEventListener('click', function () {
    if (over) return;
    done.disabled = true; say('Checking…');
    fetch(BASE + '/done', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
      .then(function (r) { return r.status === 404 ? { ok: false, ended: true } : r.json(); })
      .then(function (r) {
        if (r.ended) return end('This sign-in link has ended. Go back to the agent and click Continue.', 'warn');
        if (r.ok) return end(r.message);
        done.disabled = false; say(r.message, 'warn');
      })
      .catch(function () { done.disabled = false; say('Could not reach the capture service. Try Done again.', 'err'); });
  });

  poll();
})();
`;

module.exports = { liveSignIn, signInPageHtml, signInEndedHtml, WAIT_MINUTES };
