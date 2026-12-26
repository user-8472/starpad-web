// The Rust engine (starbattle.wasm) in a worker, so a long search never blocks the page.
// Messages: {id, fn, input} -> {id, progress} notes, then {id, out}. JSON strings in and out,
// as the phone's C interface (engine/include/starbattle.h).
let x = null, current = null;
const dec = new TextDecoder(), enc = new TextEncoder();
function cstr(p) { const mem = new Uint8Array(x.memory.buffer); let e = p; while (mem[e]) e++; return dec.decode(mem.slice(p, e)); }
const ready = WebAssembly.instantiateStreaming(fetch('starbattle.wasm'), {
  env: {
    sb_now_ms: () => performance.timeOrigin + performance.now(),
    sb_progress: (p) => { if (current != null) postMessage({ id: current, progress: cstr(p) }); },
  },
}).then(({ instance }) => { x = instance.exports; });
// the calls that take a progress callback have web versions that report through sb_progress
const withProgress = { sb_next_step: 'sb_next_step_web', sb_walkthrough: 'sb_walkthrough_web', sb_generate: 'sb_generate_web', sb_available_moves: 'sb_available_moves_web' };
function call(fn, input) {
  const bytes = enc.encode(input + '\0');
  const p = x.sb_alloc(bytes.length);
  new Uint8Array(x.memory.buffer, p, bytes.length).set(bytes);
  const r = x[withProgress[fn] || fn](p);
  x.sb_dealloc(p, bytes.length);
  const s = cstr(r);
  x.sb_free(r);
  return s;
}
// Picture reading: the encoded picture's bytes (and the 8 corner numbers) copied into wasm
// memory (sb_read_image / sb_read_image_corners). Views are made after each sb_alloc, as an
// allocation can grow the memory and detach older views.
function readImage(bytes, corners, n, stars) {
  const len = bytes.length;
  const p = x.sb_alloc(len);
  new Uint8Array(x.memory.buffer, p, len).set(bytes);
  let r;
  if (corners) {
    const c = x.sb_alloc(72), at = (c + 7) & ~7; // 8 doubles, 8-aligned
    new Float64Array(x.memory.buffer, at, 8).set(corners);
    r = x.sb_read_image_corners(p, len, at, n >>> 0, stars >>> 0);
    x.sb_dealloc(c, 72);
  } else {
    r = x.sb_read_image(p, len, n >>> 0, stars >>> 0);
  }
  x.sb_dealloc(p, len);
  const s = cstr(r);
  x.sb_free(r);
  return s;
}
// A trap leaves the wasm instance unusable (a held lock, half-updated globals), and a throw
// from an async handler never reaches the page's worker.onerror: say "dead" so the page
// replaces this worker (audit 2026-11-29). A failed load answers instead of hanging.
onmessage = async (m) => {
  const { id, fn, input, bytes, corners, n, stars } = m.data;
  try { await ready; } catch (err) { postMessage({ id, out: JSON.stringify({ ok: false, error: 'engine not loaded: ' + err }), dead: true }); return; }
  current = id;
  try { const out = fn === 'read_image' ? readImage(bytes, corners, n, stars) : call(fn, input); current = null; postMessage({ id, out }); }
  catch (err) { current = null; postMessage({ id, out: JSON.stringify({ ok: false, error: 'engine stopped: ' + err }), dead: true }); }
};
