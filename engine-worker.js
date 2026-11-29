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
const withProgress = { sb_next_step: 'sb_next_step_web', sb_walkthrough: 'sb_walkthrough_web' };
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
onmessage = async (m) => {
  await ready;
  const { id, fn, input } = m.data;
  let out;
  current = id;
  try { out = call(fn, input); } catch (err) { out = JSON.stringify({ ok: false, error: 'engine stopped: ' + err }); throw err; }
  finally { current = null; if (out !== undefined) postMessage({ id, out }); }
};
