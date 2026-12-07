/* eslint-disable @typescript-eslint/no-var-requires */
/**
 * Dev-only probe for the desktop player recovery/fullscreen/shortcut work.
 * Launches the Electron shell with CDP, opens a stream through the UI, then
 * verifies the debug probe, DOM hooks, window-level fullscreen and keyboard
 * shortcuts with trusted CDP input.
 *
 *   node desktop/player-probe.js                       # dev shell
 *   COFFE_EXE="<installed exe>" node desktop/player-probe.js
 */
const { spawn } = require('child_process');
const path = require('path');

const PORT = Number(process.env.COFFE_CDP_PORT || 9451);
const EXE =
  process.env.COFFE_EXE ||
  path.join(__dirname, 'node_modules', 'electron', 'dist', 'electron.exe');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForTarget(timeout = 90000) {
  const started = Date.now();
  while (Date.now() < started + timeout) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      if (res.ok) {
        const list = await res.json();
        const page = list.find(
          (t) => t.type === 'page' && /^http:\/\/127\.0\.0\.1:/.test(t.url),
        );
        if (page) return page;
      }
    } catch {
      /* not up yet */
    }
    await sleep(400);
  }
  throw new Error('no page target');
}

function connect(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    ws.addEventListener('open', () => resolve(ws), { once: true });
    ws.addEventListener('error', () => reject(new Error('ws error')), { once: true });
  });
}

let nextId = 1;
function cdp(ws, method, params = {}) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const onMessage = (event) => {
      let msg;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }
      if (msg.id !== id) return;
      ws.removeEventListener('message', onMessage);
      if (msg.error) return reject(new Error(JSON.stringify(msg.error)));
      resolve(msg.result);
    };
    ws.addEventListener('message', onMessage);
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evalJs(ws, expression) {
  const result = await cdp(ws, 'Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.text || 'eval error');
  }
  return result.result.value;
}

async function key(ws, keyName, code, windowsVirtualKeyCode, modifiers = 0) {
  for (const type of ['keyDown', 'keyUp']) {
    await cdp(ws, 'Input.dispatchKeyEvent', {
      type,
      key: keyName,
      code,
      windowsVirtualKeyCode,
      nativeVirtualKeyCode: windowsVirtualKeyCode,
      modifiers,
    });
  }
}

(async () => {
  const isDev = !process.env.COFFE_EXE;
  const args = isDev ? ['.', `--remote-debugging-port=${PORT}`] : [`--remote-debugging-port=${PORT}`];
  const child = spawn(EXE, args, {
    cwd: __dirname,
    stdio: 'ignore',
  });
  let ws;
  const checks = [];
  const check = (name, ok, detail) => {
    checks.push({ name, ok });
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  };
  try {
    const page = await waitForTarget();
    ws = await connect(page.webSocketDebuggerUrl);
    await sleep(5000);

    // Home -> poster -> player.
    const poster = await evalJs(ws, `(() => {
      const images = Array.from(document.querySelectorAll('img'));
      const img = images.find((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 60 && r.height > r.width;
      });
      if (!img) return {
        none: true,
        count: images.length,
        sizes: images.slice(0, 12).map((e) => {
          const r = e.getBoundingClientRect();
          return Math.round(r.width) + 'x' + Math.round(r.height);
        }),
      };
      img.scrollIntoView({ block: 'center', inline: 'center' });
      const r = img.getBoundingClientRect();
      const x = Math.round(r.x + r.width / 2);
      const y = Math.round(r.y + r.height / 2);
      return {
        x,
        y,
        hit: document.elementFromPoint(x, y) === img || img.contains(document.elementFromPoint(x, y)),
        alt: img.alt || '',
      };
    })()`);
    check('home poster found', !!poster && poster.hit === true && !poster.none, JSON.stringify(poster));
    if (poster && poster.hit) {
      await cdp(ws, 'Input.dispatchMouseEvent', {
        type: 'mousePressed', x: poster.x, y: poster.y, button: 'left', clickCount: 1,
      });
      await cdp(ws, 'Input.dispatchMouseEvent', {
        type: 'mouseReleased', x: poster.x, y: poster.y, button: 'left', clickCount: 1,
      });
    }
    await sleep(7000);

    const state = await evalJs(ws, `(() => ({
      hasProbe: !!window.__coffeDesktopPlayer,
      state: window.__coffeDesktopPlayer ? window.__coffeDesktopPlayer.getState() : null,
      videoTestId: !!document.querySelector('video[data-testid="desktop-hls-video"]'),
      fullscreenBridge: !!(window.coffeDesktop && window.coffeDesktop.getFullscreen),
      text: (document.body.innerText || '').replace(/\\s+/g, ' ').slice(0, 120),
    }))()`);
    console.log('[player state]', JSON.stringify(state));
    check('desktop player debug probe installed', state.hasProbe, state.text);
    check('video DOM hook present', state.videoTestId, '');
    check('fullscreen bridge exposed', state.fullscreenBridge, '');

    if (state.hasProbe) {
      const before = await evalJs(ws, 'window.__coffeDesktopPlayer.getState()');
      check('no proactive escalation on a fresh source',
        before.escalationCount === 0 && before.inFlight === false,
        `count=${before.escalationCount}`);

      check('playback speed exposed to probe',
        typeof before.playbackRate === 'number' && before.playbackRate > 0,
        `rate=${before.playbackRate}`);
      check('PiP support probed on Chromium',
        before.pipSupported === true,
        `supported=${before.pipSupported}`);
      check('audio track metadata exposed',
        Array.isArray(before.audioTracks),
        `tracks=${before.audioTracks ? before.audioTracks.length : 'n/a'}`);

      const prefShape = await evalJs(ws, `(() => {
        const raw = localStorage.getItem('flick.playerPreferences');
        if (!raw) return 'empty';
        try {
          const value = JSON.parse(raw);
          return value && typeof value === 'object' && value.byKey && typeof value.byKey === 'object'
            ? 'ok'
            : 'bad';
        } catch {
          return 'bad';
        }
      })()`);
      check('per-title preference store shape valid',
        prefShape !== 'bad', prefShape);

      const subtitleShape = await evalJs(ws, `(() => {
        const raw = localStorage.getItem('flick.subtitleSettings');
        if (!raw) return 'empty';
        try {
          const value = JSON.parse(raw);
          return value && typeof value.fontSize === 'number'
            && typeof value.textColor === 'string'
            && typeof value.backgroundOpacity === 'number'
            ? 'ok'
            : 'bad';
        } catch {
          return 'bad';
        }
      })()`);
      check('subtitle appearance store shape valid',
        subtitleShape !== 'bad', subtitleShape);

      const beforeFs = await evalJs(ws, 'window.coffeDesktop.getFullscreen()');
      await key(ws, 'F11', 'F11', 122);
      await sleep(1200);
      const afterFs = await evalJs(ws, 'window.coffeDesktop.getFullscreen()');
      check('F11 toggles window fullscreen', beforeFs !== afterFs,
        `${beforeFs} -> ${afterFs}`);

      // Exit fullscreen again.
      if (afterFs) {
        await key(ws, 'Escape', 'Escape', 27);
        await sleep(900);
      }
      const exited = await evalJs(ws, 'window.coffeDesktop.getFullscreen()');
      check('Escape exits fullscreen', exited === false, String(exited));

      // Force the categorized error overlay, then retry it.
      await evalJs(ws,
        'window.__coffeDesktopPlayer.forceError({ details: "manifestLoadError", kind: "network" })');
      await sleep(700);
      const errDom = await evalJs(ws, `(() => {
        const el = document.querySelector('[data-testid="desktop-player-error"]');
        return el ? (el.textContent || '').replace(/\\s+/g, ' ').slice(0, 120) : null;
      })()`);
      check('categorized Arabic error card shown', !!errDom && /تعذ/.test(errDom), errDom || 'missing');

      await evalJs(ws, 'window.__coffeDesktopPlayer.retry()');
      await sleep(900);
      const afterRetry = await evalJs(ws, 'window.__coffeDesktopPlayer.getState()');
      check('retry clears the error and generation advances',
        afterRetry.errorKind === null && afterRetry.generation > before.generation,
        `gen=${before.generation} -> ${afterRetry.generation}`);
    }
  } catch (error) {
    console.log('[fatal]', error.message);
  } finally {
    try { ws && ws.close(); } catch { /* ignore */ }
    try { child.kill(); } catch { /* ignore */ }
  }
  const failed = checks.filter((c) => !c.ok).length;
  console.log(failed === 0
    ? `[result] PASS — ${checks.length}/${checks.length} checks`
    : `[result] FAIL — ${failed}/${checks.length} checks`);
  process.exit(failed === 0 ? 0 : 1);
})();
