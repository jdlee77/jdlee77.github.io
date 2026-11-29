// Takes the Preview of each repo on the page: a 16:10 picture of its Demo, or of
// its GitHub page if there is no Demo or the Demo will not load. For the Go-To, a
// picture from its README comes before its GitHub page. Reads
// data/repos.json; writes assets/previews/ and data/previews.json, and removes the
// pictures of repos no longer shown. Node 22+, no dependencies, with Chrome or
// Edge installed (set CHROME_PATH if it is not found).
//
//   node scripts/capture-previews.mjs          # only what needs retaking
//   node scripts/capture-previews.mjs --all    # everything
//
// A picture that cannot be taken is reported and the earlier one is kept.

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { needsCapture, previewTargets, wantedBy } from './previews.mjs';

const SITE = 'https://jdlee77.github.io/';
const root = fileURLToPath(new URL('../', import.meta.url));
const dataFile = join(root, 'data/repos.json');
const previewsFile = join(root, 'data/previews.json');
const pictures = join(root, 'assets/previews');

// First-visit pop-ups that would hide a Demo: the buttons to press, by their text.
const DISMISS = {
  'jdlee77/pacesnap': ['Just show me a finished sample plan'],
  'jdlee77/pacesnap_corperate': ['Just show me a finished sample plan'],
  'jdlee77/voice-auth': ['Skip, I know the tool'],
  'jdlee77/scanit': ['Not now', 'Dismiss'],
};
const press = (text) => `[...document.querySelectorAll('button, a')]
  .find((node) => node.textContent.trim().startsWith(${JSON.stringify(text)}))?.click()`;
// GitHub's own site menu pushes the repo down, so it is left out of the picture.
const TRIM_GITHUB = 'document.querySelectorAll("header, .js-header-wrapper").forEach((node) => node.remove())';

// Badges and icons are smaller than this, so they are passed over.
const FIND_README_PICTURE = `(async () => {
  const images = [...document.querySelectorAll('article.markdown-body img')];
  images.forEach((image) => { image.loading = 'eager'; });
  await Promise.race([
    Promise.allSettled(images.map((image) => image.decode())),
    new Promise((done) => setTimeout(done, 10000)),
  ]);
  const large = images.find((image) => image.naturalWidth >= 400 && image.naturalHeight >= 200);
  return large ? large.currentSrc || large.src : '';
})()`;
const showAlone = (source) => `(() => {
  const image = new Image();
  image.style.cssText = 'display:block;width:100vw;height:100vh;object-fit:contain';
  image.src = ${JSON.stringify(source)};
  document.body.style.cssText = 'margin:0;background:#0e0f11';
  document.body.replaceChildren(image);
  return image.decode();
})()`;

function findBrowser() {
  const found = [
    process.env.CHROME_PATH,
    '/usr/bin/google-chrome',
    '/usr/bin/chromium-browser',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  ].find((path) => path && existsSync(path));
  if (!found) throw new Error('No Chrome or Edge found. Set CHROME_PATH to the browser program.');
  return found;
}

/** Starts a headless browser and connects to its first tab (Chrome DevTools Protocol). */
async function openBrowser() {
  const profile = await mkdtemp(join(tmpdir(), 'portfolio-previews-'));
  const child = spawn(findBrowser(), [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    '--no-first-run', '--hide-scrollbars', '--mute-audio', 'about:blank',
  ], { stdio: 'ignore' });

  let target;
  for (let tries = 0; tries < 150 && !target; tries += 1) {
    await wait(200);
    // The browser writes the port it picked into its profile folder.
    const port = await readFile(join(profile, 'DevToolsActivePort'), 'utf8')
      .then((text) => text.split('\n')[0], () => '');
    if (!port) continue;
    target = await fetch(`http://127.0.0.1:${port}/json`).then((response) => response.json())
      .then((list) => list.find((item) => item.type === 'page'), () => null);
  }
  if (!target) {
    child.kill();
    throw new Error('The browser did not start.');
  }

  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve);
    socket.addEventListener('error', () => reject(new Error('Could not connect to the browser.')));
  });
  let lastId = 0;
  const pending = new Map();
  let onEvent = () => {};
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = lastId += 1;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`${method} timed out`));
    }, 30_000);
    pending.set(id, ({ result, error }) => {
      clearTimeout(timer);
      if (error) reject(new Error(`${method}: ${error.message}`));
      else resolve(result);
    });
    socket.send(JSON.stringify({ id, method, params }));
  });
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      pending.get(message.id)?.(message);
      pending.delete(message.id);
    } else {
      onEvent(message);
    }
  });

  await send('Page.enable');
  await send('Network.enable');
  await send('Browser.setDownloadBehavior', { behavior: 'deny' });
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 0.75, mobile: false });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });

  const shoot = async () => {
    const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
    return Buffer.from(data, 'base64');
  };

  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate',
      { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };

  /** Loads a page, or throws if it does not load. */
  async function visit(url) {
    let status = 0;
    onEvent = ({ method, params }) => {
      if (method === 'Network.responseReceived' && params.type === 'Document' && !status) {
        status = params.response.status;
      }
      // An alert would stop the page from answering.
      if (method === 'Page.javascriptDialogOpening') send('Page.handleJavaScriptDialog', { accept: false }).catch(() => {});
    };
    await send('Page.navigate', { url: 'about:blank' });
    status = 0;
    const { errorText } = await send('Page.navigate', { url });
    if (errorText) throw new Error(errorText);
    await wait(6000); // let the page draw
    if (status >= 400) throw new Error(`HTTP ${status}`);
  }

  /** Loads a page and returns its JPEG, or throws if it does not load. */
  async function picture(url, { dismiss = [], trim = '' } = {}) {
    await visit(url);
    for (const text of dismiss) {
      await send('Runtime.evaluate', { expression: press(text) });
      await wait(1200);
    }
    // PACE Snap then says what it loaded, in a note that stays for 8 seconds.
    if (dismiss.length) await wait(8000);
    if (trim) {
      await send('Runtime.evaluate', { expression: trim });
      await wait(500);
    }
    return shoot();
  }

  /**
   * The first large picture in the README on a repo's page, whole, on the site's
   * background; null if the README has none.
   */
  async function readmePicture(url) {
    await visit(url);
    const source = await evaluate(FIND_README_PICTURE);
    if (!source) return null;
    await send('Page.navigate', { url: 'about:blank' });
    await evaluate(showAlone(source));
    await wait(500);
    return shoot();
  }

  async function close() {
    await send('Browser.close').catch(() => child.kill());
    socket.close();
    await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }).catch(() => {});
  }

  return { picture, readmePicture, close };
}

const readJson = (file, fallback) => readFile(file, 'utf8').then(JSON.parse, (error) => {
  if (error.code === 'ENOENT') return fallback;
  throw error;
});

const data = await readJson(dataFile);
if (!data) throw new Error('data/repos.json is missing.');
const before = await readJson(previewsFile, {});
const force = process.argv.includes('--all');
const now = Date.now();

const targets = previewTargets(data, SITE);
const previews = {};
const due = [];
for (const target of targets) {
  const entry = before[target.key];
  const exists = existsSync(join(root, target.file));
  if (entry && exists) previews[target.key] = entry;
  if (needsCapture(target, entry, { exists, now, force })) due.push(target);
}

await mkdir(pictures, { recursive: true });
let failed = 0;
if (due.length) {
  const browser = await openBrowser();
  try {
    for (const target of due) {
      let shows = target.demo ? 'demo' : 'repo';
      try {
        let jpeg;
        if (target.demo) {
          jpeg = await browser.picture(target.demo, { dismiss: DISMISS[target.key] })
            .catch((error) => {
              console.log(`Warning: demo of ${target.key} did not load (${error.message}); using its GitHub page.`);
              return null;
            });
        }
        if (!jpeg && target.readme) {
          shows = 'readme';
          jpeg = await browser.readmePicture(target.page)
            .catch((error) => {
              console.log(`Warning: README picture of ${target.key} did not load (${error.message}); using its GitHub page.`);
              return null;
            });
        }
        if (!jpeg) {
          shows = 'repo';
          jpeg = await browser.picture(target.page, { trim: TRIM_GITHUB });
        }
        await writeFile(join(root, target.file), jpeg);
        previews[target.key] = {
          image: target.file,
          shows,
          wanted: wantedBy(target),
          pushed_at: target.pushed_at,
          taken_at: new Date(now).toISOString(),
        };
        console.log(`Took ${shows} picture of ${target.key}`);
      } catch (error) {
        failed += 1;
        console.log(`Warning: no new picture of ${target.key}: ${error.message}`);
      }
    }
  } finally {
    await browser.close();
  }
}

// Pictures of repos that are no longer shown are deleted.
const kept = new Set(Object.values(previews).map((entry) => entry.image));
for (const name of await readdir(pictures)) {
  if (name.endsWith('.jpg') && !kept.has(`assets/previews/${name}`)) await rm(join(pictures, name));
}

const sorted = Object.fromEntries(Object.keys(previews).sort().map((key) => [key, previews[key]]));
const next = `${JSON.stringify(sorted, null, 2)}\n`;
const previous = await readFile(previewsFile, 'utf8').catch(() => '');
if (previous.replaceAll('\r\n', '\n') !== next) await writeFile(previewsFile, next);

console.log(`Previews: ${Object.keys(sorted).length} of ${targets.length} repos, ${due.length - failed} taken, ${failed} failed.`);
// Fail the run only if every attempt failed, which means something is broken.
if (due.length && failed === due.length) process.exitCode = 1;
process.exit();
