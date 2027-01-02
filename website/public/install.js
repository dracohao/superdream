import { latestIPA } from "./latest.mjs";
const get = (s) => document.querySelector(s);
const isPhone =
  /iPhone|iPad|Android/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
get("#phone").hidden = !isPhone;
function showMethod() {
  const requested = location.hash.slice(1);
  const method = ["windows", "mac", "xcode"].includes(requested)
    ? requested
    : document.body.dataset.method ||
      (/Win/.test(navigator.platform) ? "windows" : "mac");
  document.body.dataset.method = method;
  get("#side").hidden = method === "xcode";
  get("#source").hidden = method !== "xcode";
  get(".alternative").hidden = method === "xcode";
  for (const link of document.querySelectorAll("nav a")) {
    if (link.hash === "#" + method) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  const src = method === "windows" ? "/windows.png" : "/sideload.png";
  get("#screen").href = get("#screen img").src = src;
  if (
    requested === "xcode" ||
    (method === requested && window.scrollY > get("nav").offsetTop)
  )
    get("nav").scrollIntoView();
}
showMethod();
addEventListener("hashchange", showMethod);
function copy(button, text) {
  const label = button.textContent;
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = "Copied ✓";
      setTimeout(() => (button.textContent = label), 2000);
    } catch {
      window.prompt("Copy this text", text);
    }
  };
}
copy(get("#copy"), get("#setup").textContent);
copy(get("#copyLink"), "https://superdream.app/install");

async function release() {
  const box = get("#release");
  try {
    const response = await fetch(
      "https://api.github.com/repos/achimala/superdream/releases?per_page=100",
      { credentials: "omit", signal: AbortSignal.timeout(8000) },
    );
    if (!response.ok) throw Error();
    const ipa = latestIPA(await response.json());
    if (!ipa) {
      box.innerHTML =
        '<strong>The IPA isn’t public yet.</strong><br><a href="#xcode">Install with Xcode on Mac →</a>';
      return;
    }
    box.innerHTML =
      '<a class="action" href="' +
      ipa.url +
      '">Download IPA ↓</a>' +
      '<a class="version" href="' +
      ipa.notes +
      '">' +
      ipa.version +
      " · " +
      ipa.size +
      " MB · Release notes ↗</a>";
    get("#filename").textContent = ipa.name;
  } catch {
    box.innerHTML =
      '<a class="action" href="https://github.com/achimala/superdream/releases">Check GitHub Releases ↗</a><p>Choose the .ipa under Assets. Skip graphics and ZIP files.</p>';
  }
}
release();
