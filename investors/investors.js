// The investor page works the way the product does: seats, a sealed record, and a draft a person approves. Nothing here is sent anywhere.
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;

/* The record: each line's seal is made from the line before it, so changing one breaks every line after. */
const lines = [], list = $("#log"), verdict = $("#verdict"), tamper = $("#tamper");
const START = "start";
let queue = Promise.resolve(), kept = null;
async function seal(before, at, what) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(before + "|" + at + "|" + what));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function log(what) {
  const at = new Date().toLocaleTimeString("en-GB");
  queue = queue.then(async () => {

    lines.push({ at, what, seal: await seal(lines.at(-1)?.seal ?? START, at, what) });
    await check();
  }).catch(() => {});
}
async function check() {
  let before = START, broken = -1;
  for (const [i, l] of lines.entries()) {
    const now = await seal(before, l.at, l.what);
    if (broken < 0 && now !== l.seal) broken = i;
    before = now;
  }
  list.replaceChildren(...lines.map((l, i) => {
    const li = document.createElement("li"), t = document.createElement("time"), s = document.createElement("span"), c = document.createElement("code");
    t.textContent = l.at; s.textContent = l.what; c.textContent = l.seal.slice(0, 8);
    if (broken >= 0 && i >= broken) li.className = "bad";
    li.append(t, s, c); return li;
  }));
  verdict.textContent = broken < 0 ? "Every line matches its seal." : `Line ${broken + 1} was changed. It and everything after it no longer match.`;
}
tamper.addEventListener("click", () => {
  queue = queue.then(async () => {
    if (kept) { lines[kept.i].what = kept.what; kept = null; tamper.textContent = "Try to change a line"; }
    else {
      const i = Math.max(0, Math.floor(lines.length / 2) - 1);
      kept = { i, what: lines[i].what }; lines[i].what = "Nothing to see here"; tamper.textContent = "Put it back";
    }
    await check();
    if (kept) list.scrollTop = list.children[kept.i].offsetTop - list.offsetTop - 60;
  }).catch(() => {});
});
log("Opened this page as an investor");

/* Seats */
const file = $(".file"), words = $$(".w"), why = $(".why"), seats = $$(".seats button"), tried = new Set();
const reason = {
  desk: "The front desk books visits and chases papers. It never needs the injury or the advice.",
  agent: "The agent builds the chronology from dates and facts. It isn’t told whose they are.",
  counsel: "Counsel sees the whole file, and signs for it.",
  auditor: "The auditor sees that the work was done and who approved it. The advice stays with counsel.",
};
const called = { desk: "the front desk", agent: "the AI agent", counsel: "counsel", auditor: "the auditor" };
function sit(seat, byHand) {
  for (const b of seats) b.setAttribute("aria-pressed", String(b.dataset.seat === seat));
  for (const w of words) {
    const off = !w.dataset.for.split(" ").includes(seat);
    w.classList.toggle("off", off);
    if (off) { w.setAttribute("role", "img"); w.setAttribute("aria-label", "covered"); } else { w.removeAttribute("role"); w.removeAttribute("aria-label"); }
  }
  why.textContent = reason[seat];
  if (byHand) { tried.add(seat); log(`Opened the file as ${called[seat]}`); saw(); }
}
for (const b of seats) b.addEventListener("click", () => sit(b.dataset.seat, true));

/* The draft */
const and = (a) => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1);
function saw() { $("#saw").textContent = tried.size ? `I read your investor page and opened the sample file as ${and([...tried].map((s) => called[s]))}.` : "I read your investor page."; if (ready) address(); }
const act = $("#act");
let ready = false;
function address() {
  const body = $$(".letter p").map((p) => p.textContent.trim()).join("\n\n");
  act.href = `mailto:projects@getjusta.com?subject=${encodeURIComponent("Seeing Justa work on a file")}&body=${encodeURIComponent(body)}`;
}
act.addEventListener("click", (e) => {
  if (ready) return log("Approved the note and opened it in email");
  e.preventDefault(); $("#claim").remove(); ready = true; address();
  $("#flag").textContent = "Everything left in it is yours to say."; act.textContent = "Approve it and open my email"; act.removeAttribute("role");
  log("Took out a claim with no source");
});
act.addEventListener("keydown", (e) => { if (e.key === " ") { e.preventDefault(); act.click(); } });
sit("desk"); saw();

/* The instruction: read back, completed, agreed, then sealed */
const yes = $("#yes"), held = $("#kept"), picks = $$("#picks button"); let much = "";
for (const b of picks) b.addEventListener("click", () => { much = b.dataset.much; for (const x of picks) x.setAttribute("aria-pressed", String(x === b)); $("#much").textContent = much; yes.disabled = false; held.textContent = "Now it’s complete. It still waits for your yes."; });
yes.addEventListener("click", async () => {
  const words = `Pay Santa Clara School ${much} from the Marlow Trust by 14 January 2027`;
  yes.disabled = true; yes.textContent = "You said yes"; $("#picks").hidden = true;
  held.textContent = `Kept with your voice note at ${new Date().toLocaleTimeString("en-GB")}. Seal ${(await seal(START, "", words)).slice(0, 8)}. Now the work can start.`;
  log(`Gave an instruction: pay the school ${much}`);
});

/* Stages opened by hand */
for (const d of $$(".stages summary")) d.addEventListener("click", () => { if (!d.parentElement.open) log(`Opened a stage: ${$("b", d).textContent.toLowerCase()}`); });

/* What was read, once each */
const seen = new IntersectionObserver((all) => { for (const x of all) if (x.isIntersecting) { log(x.target.dataset.log); seen.unobserve(x.target); } }, { rootMargin: "-45% 0px -45% 0px" });
for (const s of $$("[data-log]")) seen.observe(s);

/* 1,370 dots, 1,000 lawyers each */
const dots = $("#dots"), ALL = 1370, SMALL = 986;
let shown = calm ? 1 : 0;
function draw() {
  const wide = dots.clientWidth, across = wide < 620 ? 36 : 58, step = wide / across, r = step * .34, high = Math.ceil(ALL / across) * step, x = Math.min(devicePixelRatio || 1, 2);
  dots.width = wide * x; dots.height = high * x; dots.style.height = high + "px";
  const c = dots.getContext("2d"); c.scale(x, x);
  for (let i = 0; i < ALL; i++) { c.fillStyle = i >= SMALL ? "#0b0a0d" : i < SMALL * shown ? "#7a00ff" : "#e3daf2"; c.beginPath(); c.arc((i % across + .5) * step, (Math.floor(i / across) + .5) * step, r, 0, 7); c.fill(); }
}
draw(); addEventListener("resize", draw);
if (!calm) new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); const t0 = performance.now(); (function go(t) { const k = Math.min(1, Math.max(0, (t - t0) / 1400)); shown = 1 - (1 - k) ** 3; draw(); if (k < 1) requestAnimationFrame(go); })(t0); }, { threshold: .15 }).observe(dots);
