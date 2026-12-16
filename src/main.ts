import { startCapture, type Capture } from './audio/capture.js';
import { startLiveSession, type LiveSession, type LiveState, type LiveTimelineSpan } from './engine/live.js';
import { loadModels } from './engine/models.js';

type Dot = 0 | 1 | -1 | null | undefined;
const COLOURS = ['#e64f58', '#4b69dc'];

document.title = 'TalkTimer · Conversation time';
document.body.innerHTML = `
<main class="tt-app">
  <div class="tt-eyebrow">CONVERSATION TIMER</div>
  <header class="tt-heading"><h1>TalkTimer</h1><span class="tt-local"><i></i>ON-DEVICE</span></header>
  <section class="tt-status"><div class="tt-status-left"><span id="live-indicator" class="tt-indicator"></span><span id="status">Ready when you are</span></div><time id="elapsed">00:00</time></section>
  <section class="tt-speakers">
    <article class="tt-card" style="--speaker:#e64f58"><div class="tt-speaker-name"><i></i>RED <span>· Speaker 1</span></div><div id="red-time" class="tt-time">00:00</div><div id="red-share" class="tt-share">0% of speaking time</div></article>
    <article class="tt-card" style="--speaker:#4b69dc"><div class="tt-speaker-name"><i></i>BLUE <span>· Speaker 2</span></div><div id="blue-time" class="tt-time">00:00</div><div id="blue-share" class="tt-share">0% of speaking time</div></article>
  </section>
  <section class="tt-level"><div class="tt-level-heading"><b>Microphone level</b><span id="level-label">Waiting for microphone</span></div><div id="level-bars" class="tt-bars" role="img" aria-label="Recent sound level history"></div><div class="tt-level-foot"><span>QUIET</span><span>LOUD</span></div></section>
  <section class="tt-timeline"><div class="tt-section-head"><h2>Talk timeline</h2><span>1 dot = 1 second</span></div><div class="tt-legend"><span><i class="tt-dot tt-red"></i>RED</span><span><i class="tt-dot tt-blue"></i>BLUE</span><span><i class="tt-dot tt-silence"></i>SILENCE</span></div><div id="timeline" class="tt-rows"><p class="tt-empty">Start a session to see the timeline.</p></div></section>
  <div class="tt-actions"><button id="toggle" class="tt-primary">Start session</button><button id="share" class="tt-share-button" hidden>Share report</button></div>
  <p class="tt-privacy">No audio is recorded, transcribed, uploaded, or saved.</p>
  <p id="notice" class="tt-note">Voice analysis stays on this phone. The first load downloads the local models; speaker labels may take a few seconds to appear.</p>
  <p id="error" class="tt-error" hidden></p>
</main>`;

const style = document.createElement('style');
style.textContent = `
:root{font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;color:#182235;background:#f4f6fa;font-synthesis:none;font-weight:450}*{box-sizing:border-box}body{margin:0;min-height:100vh;background:#f4f6fa}.tt-app{max-width:580px;margin:auto;padding:calc(env(safe-area-inset-top) + 20px) 18px calc(env(safe-area-inset-bottom) + 20px)}.tt-eyebrow{font-size:11px;letter-spacing:.14em;font-weight:750;color:#748096;margin:5px 2px 12px}.tt-heading{display:flex;align-items:center;justify-content:space-between;margin-bottom:18px}.tt-heading h1{font-size:27px;letter-spacing:-.04em;margin:0}.tt-local{background:#e6f4ef;color:#24745a;padding:7px 10px;border-radius:99px;font-size:10px;font-weight:800;letter-spacing:.07em}.tt-local i{display:inline-block;width:7px;height:7px;border-radius:50%;background:#29a77b;margin-right:6px}.tt-status{display:flex;justify-content:space-between;align-items:center;background:#fff;border-radius:17px;padding:14px 17px;box-shadow:0 5px 20px #1822350b;margin-bottom:14px}.tt-status-left{display:flex;align-items:center;gap:9px;color:#47546a;font-size:13px}.tt-indicator{width:9px;height:9px;border-radius:50%;background:#aab3c2}.tt-indicator.active{background:#22a477;box-shadow:0 0 0 4px #22a47720}.tt-status time{font-size:22px;font-variant-numeric:tabular-nums;font-weight:750}.tt-speakers{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px}.tt-card{background:#fff;border-radius:17px;padding:15px 16px 14px;box-shadow:0 5px 20px #1822350b;border-top:4px solid var(--speaker)}.tt-speaker-name{font-size:12px;font-weight:800;color:var(--speaker)}.tt-speaker-name i{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--speaker);margin-right:4px}.tt-speaker-name span{font-weight:650;color:#596579}.tt-time{font-size:29px;letter-spacing:-.04em;font-weight:750;margin:11px 0 1px;font-variant-numeric:tabular-nums}.tt-share{font-size:12px;color:#788397}.tt-level,.tt-timeline{background:#fff;border-radius:18px;padding:15px;box-shadow:0 5px 20px #1822350b;margin-bottom:14px}.tt-level-heading,.tt-section-head{display:flex;align-items:center;justify-content:space-between}.tt-level-heading b{font-size:12px;color:#49566b}.tt-level-heading span,.tt-section-head span{font-size:10px;color:#8490a2}.tt-bars{height:39px;display:grid;grid-template-columns:repeat(48,minmax(2px,1fr));gap:3px;align-items:end;margin-top:8px}.tt-bar{height:3px;min-height:3px;border-radius:4px 4px 1px 1px;background:#dfe5ed;transition:height .1s linear,background .1s linear}.tt-bar.hot{background:#26a47a}.tt-level-foot{display:flex;justify-content:space-between;font-size:8px;letter-spacing:.1em;color:#a2aaba;margin-top:3px}.tt-section-head h2{font-size:16px;margin:0}.tt-legend{display:flex;gap:15px;padding:11px 0 12px;border-bottom:1px solid #eef1f5;color:#788397;font-size:10px}.tt-legend span{display:flex;align-items:center;gap:5px}.tt-dot{width:7px;height:7px;display:inline-block;border-radius:50%;background:#eef1f5}.tt-red{background:#e64f58}.tt-blue{background:#4b69dc}.tt-silence{background:#fff;border:1px solid #cbd3df}.tt-rows{max-height:min(46vh,430px);overflow:auto;overscroll-behavior:contain;padding:8px 0}.tt-row{display:grid;grid-template-columns:29px minmax(0,1fr);align-items:center;gap:8px;min-height:31px}.tt-minute{font-size:10px;color:#8b96a6;font-variant-numeric:tabular-nums}.tt-dots{display:grid;grid-template-columns:repeat(60,minmax(0,1fr));gap:2px;align-items:center}.tt-dots .tt-dot{width:100%;height:auto;aspect-ratio:1;min-width:2px}.tt-dots .tt-dot.tt-silence{background:#fff}.tt-empty{padding:18px 0;text-align:center;color:#98a1af;font-size:12px}.tt-actions{display:flex;gap:10px;margin-top:4px}.tt-primary,.tt-share-button{border:0;border-radius:15px;padding:15px 18px;font-size:14px;font-weight:750}.tt-primary{flex:1;background:#192337;color:white}.tt-primary.stop{background:#e64f58}.tt-primary:disabled{opacity:.55}.tt-share-button{background:#fff;color:#344158;box-shadow:0 4px 16px #18223510}.tt-privacy{text-align:center;color:#737f91;font-size:11px;margin:13px 0 0}.tt-note{text-align:center;color:#929cad;font-size:10px;line-height:1.5;margin:6px auto 0;max-width:440px}.tt-error{margin:12px 0;padding:12px 14px;background:#fff0f0;color:#a52831;border-radius:12px;font-size:12px;line-height:1.45}@media(max-width:370px){.tt-app{padding-left:12px;padding-right:12px}.tt-dots{gap:1px}.tt-dots .tt-dot{min-width:1.5px}}
`;
document.head.append(style);

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const toggle = $('#toggle') as HTMLButtonElement;
const shareButton = $('#share');
const timelineEl = $('#timeline');
const barsEl = $('#level-bars');
const levelHistory = Array<number>(48).fill(0);
const barEls = levelHistory.map(() => { const bar = document.createElement('i'); bar.className = 'tt-bar'; barsEl.append(bar); return bar; });
let session: LiveSession | null = null;
let capture: Capture | null = null;
let running = false;
let startedAt = 0;
let elapsedSeconds = 0;
let lastState: LiveState | null = null;
let tickTimer = 0;
let meterTimer = 0;
let wakeLock: WakeLockSentinel | null = null;

const format = (seconds: number) => `${String(Math.floor(Math.max(0, seconds) / 60)).padStart(2, '0')}:${String(Math.floor(Math.max(0, seconds) % 60)).padStart(2, '0')}`;

function timelineDots(state: LiveState): Dot[] {
  const totalSeconds = Math.floor(state.elapsedMs / 1000);
  if (!totalSeconds) return [];
  const ranges: { startMs: number; endMs: number; label: number | null }[] = [];
  const raw: LiveTimelineSpan[] = [...state.timeline].sort((a, b) => a.startMs - b.startMs);
  let cursor = 0;
  for (const span of raw) {
    const startMs = Math.max(cursor, span.startMs);
    const endMs = Math.min(state.elapsedMs, span.endMs);
    if (endMs <= startMs) continue;
    if (startMs > cursor) ranges.push({ startMs: cursor, endMs: startMs, label: null });
    const label = span.speakerId === null ? null : span.speakerId < 0 || span.speakerId >= 2 ? -1 : span.speakerId;
    ranges.push({ startMs, endMs, label });
    cursor = endMs;
  }
  if (cursor < state.elapsedMs) ranges.push({ startMs: cursor, endMs: state.elapsedMs, label: null });

  const compact: typeof ranges = [];
  for (const range of ranges) {
    const previous = compact[compact.length - 1];
    if (previous && previous.label === range.label && range.startMs - previous.endMs < 40) previous.endMs = range.endMs;
    else compact.push({ ...range });
  }
  ranges.splice(0, ranges.length, ...compact);

  // Credit silence shorter than three actual seconds to the previous speaker.
  let previousSpeaker: 0 | 1 | undefined;
  for (const range of ranges) {
    if (range.label === 0 || range.label === 1) previousSpeaker = range.label;
    else if (range.label === null) {
      if (previousSpeaker !== undefined && range.endMs - range.startMs < 3000) range.label = previousSpeaker;
    } else previousSpeaker = undefined;
  }

  const weights = Array.from({ length: totalSeconds }, () => new Map<number, number>());
  for (const range of ranges) {
    const from = Math.max(0, Math.floor(range.startMs / 1000));
    const to = Math.min(totalSeconds, Math.ceil(range.endMs / 1000));
    const id = range.label === 0 || range.label === 1 ? range.label : -1;
    for (let second = from; second < to; second++) {
      const covered = Math.max(0, Math.min(range.endMs, (second + 1) * 1000) - Math.max(range.startMs, second * 1000));
      const bucket = weights[second]!;
      bucket.set(id, (bucket.get(id) ?? 0) + covered);
    }
  }
  return weights.map((bucket) => {
    const [id, ms] = [...bucket.entries()].sort((a, b) => b[1] - a[1])[0] ?? [];
    return id === 0 && ms ? 0 : id === 1 && ms ? 1 : null;
  });
}

function tallyDots(dots: readonly Dot[]) {
  return { red: dots.filter((dot) => dot === 0).length, blue: dots.filter((dot) => dot === 1).length };
}

function renderTimeline(state: LiveState, dots = timelineDots(state)) {
  if (!dots.length) { timelineEl.innerHTML = '<p class="tt-empty">Listening for the first voice…</p>'; return; }
  const wasAtBottom = timelineEl.scrollHeight - timelineEl.scrollTop - timelineEl.clientHeight < 50;
  let html = '';
  for (let minute = 0; minute * 60 < dots.length; minute++) {
    html += `<div class="tt-row"><span class="tt-minute">${String(minute).padStart(2, '0')}</span><div class="tt-dots">`;
    const end = Math.min(dots.length, minute * 60 + 60);
    for (let second = minute * 60; second < end; second++) {
      const dot = dots[second];
      const cls = dot === 0 ? 'tt-red' : dot === 1 ? 'tt-blue' : 'tt-silence';
      html += `<i class="tt-dot ${cls}" title="${cls === 'tt-red' ? 'RED' : cls === 'tt-blue' ? 'BLUE' : 'Silence'} · ${String(minute).padStart(2, '0')}:${String(second % 60).padStart(2, '0')}"></i>`;
    }
    html += '</div></div>';
  }
  timelineEl.innerHTML = html;
  if (wasAtBottom && running) timelineEl.scrollTop = timelineEl.scrollHeight;
}

function render(state: LiveState) {
  lastState = state;
  const elapsed = running ? Math.floor((performance.now() - startedAt) / 1000) : elapsedSeconds;
  $('#elapsed').textContent = format(elapsed);
  const dots = timelineDots(state);
  const totals = tallyDots(dots);
  const total = totals.red + totals.blue;
  $('#red-time').textContent = format(totals.red);
  $('#blue-time').textContent = format(totals.blue);
  $('#red-share').textContent = `${total ? Math.round(totals.red / total * 100) : 0}% of speaking time`;
  $('#blue-share').textContent = `${total ? Math.round(totals.blue / total * 100) : 0}% of speaking time`;
  renderTimeline(state, dots);
}

function setStatus(value: string, active = running) {
  $('#status').textContent = value;
  $('#live-indicator').classList.toggle('active', active);
}

function updateLevel() {
  if (!running || !capture) return;
  const level = Math.min(1, capture.level());
  levelHistory.push(level);
  levelHistory.shift();
  barEls.forEach((bar, index) => {
    const value = levelHistory[index]!;
    bar.style.height = `${3 + value * 36}px`;
    bar.classList.toggle('hot', value > .14);
  });
  $('#level-label').textContent = `Live · ${Math.round(level * 100)}%`;
}

async function requestWakeLock() {
  if (!('wakeLock' in navigator)) return;
  try { wakeLock = await navigator.wakeLock.request('screen'); } catch { /* The session still works with the screen on. */ }
}

async function start() {
  if (running) { await stop(); return; }
  const error = $('#error'); error.hidden = true;
  toggle.disabled = true;
  toggle.textContent = 'Preparing local models…';
  setStatus('Loading voice models', false);
  let pendingCapture: Promise<Capture> | null = null;
  try {
    // Begin the permission prompt within the button gesture while models load.
    pendingCapture = startCapture();
    const [nextCapture] = await Promise.all([pendingCapture, loadModels()]);
    const nextSession = await startLiveSession({ speakerCount: 2, backgroundVoices: true });
    session = nextSession;
    capture = nextCapture;
    session.onUpdate(render);
    capture.onAudio((samples) => session?.push(samples));
    capture.onEvent((detail) => session?.note('capture', detail));
    running = true;
    startedAt = performance.now();
    elapsedSeconds = 0;
    levelHistory.fill(0);
    render(session.state());
    setStatus('Listening · speaker matching is local');
    toggle.textContent = 'Stop session';
    toggle.classList.add('stop');
    shareButton.hidden = true;
    meterTimer = window.setInterval(updateLevel, 100);
    tickTimer = window.setInterval(() => { if (lastState) render(lastState); }, 500);
    void requestWakeLock();
  } catch (err) {
    if (pendingCapture) { const c = await pendingCapture.catch(() => null); await c?.stop(); }
    session?.dispose(); session = null; capture = null;
    const message = err instanceof Error ? err.message : 'Unable to start the session.';
    error.textContent = message.includes('permission') || message.includes('NotAllowed')
      ? 'Microphone permission is needed. Allow it in your browser settings, then try again.'
      : `Could not start: ${message}`;
    error.hidden = false;
    setStatus('Ready when you are', false);
    toggle.textContent = 'Start session';
  } finally { toggle.disabled = false; }
}

async function stop() {
  if (!running) return;
  toggle.disabled = true;
  running = false;
  elapsedSeconds = Math.floor((performance.now() - startedAt) / 1000);
  clearInterval(meterTimer); clearInterval(tickTimer);
  await wakeLock?.release().catch(() => {}); wakeLock = null;
  const endingCapture = capture; capture = null;
  await endingCapture?.stop();
  const endingSession = session;
  await endingSession?.flush();
  if (endingSession) {
    const finalState = endingSession.state();
    render(finalState);
    endingSession.dispose();
    session = null;
  }
  setStatus('Session complete', false);
  toggle.textContent = 'Start new session';
  toggle.classList.remove('stop');
  toggle.disabled = false;
  shareButton.hidden = false;
}

function drawReport(state: LiveState, elapsed: number): Promise<Blob | null> {
  const dots = timelineDots(state);
  const canvas = document.createElement('canvas');
  const width = 1080, rowHeight = 48, margin = 64;
  const rows = Math.ceil(dots.length / 60);
  canvas.width = width; canvas.height = 500 + rows * rowHeight;
  const c = canvas.getContext('2d'); if (!c) return Promise.resolve(null);
  c.fillStyle = '#f4f6fa'; c.fillRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = '#748096'; c.font = '700 23px system-ui'; c.fillText('CONVERSATION TIMER', margin, 62);
  c.fillStyle = '#182235'; c.font = '700 46px system-ui'; c.fillText('Session report', margin, 125);
  c.fillStyle = '#667085'; c.font = '600 23px system-ui'; c.fillText(`Duration ${format(elapsed)}`, margin, 170);
  const totals = tallyDots(dots);
  const red = totals.red;
  const blue = totals.blue;
  const total = red + blue;
  [[margin, COLOURS[0]!, 'RED', red], [width / 2 + 10, COLOURS[1]!, 'BLUE', blue]].forEach(([x, color, label, time]) => {
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(Number(x), 205, 450, 145, 22); c.fill();
    c.fillStyle = String(color); c.fillRect(Number(x), 205, 450, 7);
    c.fillStyle = '#4c586b'; c.font = '700 22px system-ui'; c.fillText(String(label), Number(x) + 24, 250);
    c.fillStyle = '#182235'; c.font = '700 40px system-ui'; c.fillText(format(Number(time)), Number(x) + 24, 310);
    c.fillStyle = '#778397'; c.font = '20px system-ui'; c.fillText(`${total ? Math.round(Number(time) / total * 100) : 0}% of speaking time`, Number(x) + 205, 310);
  });
  c.fillStyle = '#182235'; c.font = '700 25px system-ui'; c.fillText('Talk timeline · 60 seconds per row', margin, 405);
  for (let minute = 0; minute < rows; minute++) {
    const y = 455 + minute * rowHeight;
    c.fillStyle = '#7d899b'; c.font = '18px system-ui'; c.fillText(String(minute).padStart(2, '0'), margin, y + 6);
    for (let col = 0; col < 60 && minute * 60 + col < dots.length; col++) {
      const dot = dots[minute * 60 + col];
      c.beginPath(); c.arc(margin + 52 + col * 14.7, y, 4.2, 0, Math.PI * 2);
      c.fillStyle = dot === 0 ? COLOURS[0]! : dot === 1 ? COLOURS[1]! : '#fff'; c.fill();
      if (dot !== 0 && dot !== 1) { c.strokeStyle = '#cbd3df'; c.lineWidth = 1; c.stroke(); }
    }
  }
  c.fillStyle = '#8b96a7'; c.font = '17px system-ui'; c.fillText('Audio was processed on this device and not saved.', margin, canvas.height - 24);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

async function shareReport() {
  if (!lastState) return;
  const blob = await drawReport(lastState, elapsedSeconds); if (!blob) return;
  const file = new File([blob], 'talktimer-report.png', { type: 'image/png' });
  try {
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: 'TalkTimer report' });
    else { const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'talktimer-report.png'; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 1000); }
  } catch (err) { if (err instanceof Error && err.name !== 'AbortError') { $('#error').textContent = 'Could not open the share sheet. Try downloading the report image instead.'; $('#error').hidden = false; } }
}

toggle.addEventListener('click', () => { void start(); });
shareButton.addEventListener('click', () => { void shareReport(); });
document.addEventListener('visibilitychange', () => { if (running && document.visibilityState === 'visible') { void requestWakeLock(); void capture?.resume(); } });
window.addEventListener('pagehide', () => { if (running) { void capture?.stop(); session?.dispose(); } });
setStatus('Ready when you are', false);
