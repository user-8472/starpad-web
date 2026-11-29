// The Rust engine (starbattle.wasm) in a worker, so a long hint search never blocks the page.
// Messages: {id, fn, input} -> {id, out}. JSON strings in and out, as the phone's C interface.
let x = null;
const ready = WebAssembly.instantiateStreaming(fetch('starbattle.wasm'), {
  env: { sb_now_ms: () => performance.timeOrigin + performance.now() },
}).then(({ instance }) => { x = instance.exports; });
const enc = new TextEncoder(), dec = new TextDecoder();
function call(fn, input) {
  const bytes = enc.encode(input + '\0');
  const p = x.sb_alloc(bytes.length);
  new Uint8Array(x.memory.buffer, p, bytes.length).set(bytes);
  const r = (fn === 'sb_next_step' || fn === 'sb_walkthrough') ? x[fn](p, 0, 0) : x[fn](p);
  x.sb_dealloc(p, bytes.length);
  const mem = new Uint8Array(x.memory.buffer);
  let e = r; while (mem[e]) e++;
  const s = dec.decode(mem.slice(r, e));
  x.sb_free(r);
  return s;
}
onmessage = async (m) => {
  await ready;
  const { id, fn, input } = m.data;
  let out;
  try { out = call(fn, input); } catch (err) { out = JSON.stringify({ ok: false, error: 'engine stopped: ' + err }); }
  postMessage({ id, out });
};
