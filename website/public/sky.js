// Draw the lettering on a fixed pixel grid, including the violet bevel.
const alphabet = {
  s: [0, 0, 31, 48, 30, 3, 62],
  u: [0, 0, 51, 51, 51, 51, 31],
  p: [0, 0, 62, 51, 51, 51, 62, 48, 48],
  e: [0, 0, 30, 51, 63, 48, 31],
  r: [0, 0, 55, 56, 48, 48, 48],
  d: [3, 3, 31, 51, 51, 51, 31],
  a: [0, 0, 30, 3, 31, 51, 31],
  m: [0, 0, 238, 255, 219, 219, 219],
};
const word = "superdream",
  widthOf = (ch) => (ch === "m" ? 8 : ch === "r" ? 5 : 6);
title.width = 4 * [...word].reduce((sum, ch) => sum + widthOf(ch) + 1, 0);
title.height = 41;
const pen = title.getContext("2d");
for (let y = 4; y >= 0; y--) {
  let x = 2;
  for (const ch of word) {
    const w = widthOf(ch);
    alphabet[ch].forEach((row, j) => {
      for (let i = 0; i < w; i++) {
        const bit = (w === 8 ? 128 : 32) >> i;
        if (!(row & bit)) continue;
        const exposed = !((alphabet[ch][j + 1] || 0) & bit);
        pen.fillStyle = y === 4 ? "#6948bc" : y ? "#a789ff" : "#fffefa";
        pen.fillRect(x + i * 4, j * 4 + y, 4, 4);
        if (!y && exposed) {
          pen.fillStyle = "#e7deff";
          pen.fillRect(x + i * 4, j * 4 + 3, 4, 1);
        }
      }
    });
    x += (w + 1) * 4;
  }
}

// A quiet, low-resolution skyline in the same palette as the wordmark.
const still = matchMedia("(prefers-reduced-motion: reduce)");
let timer;
function landscape() {
  clearInterval(timer);
  const W = (sky.width = Math.ceil(
    sky.clientWidth / (innerWidth < 700 ? 2 : 3),
  ));
  const H = (sky.height = Math.ceil(
    sky.clientHeight / (innerWidth < 700 ? 2 : 3),
  ));
  const c = sky.getContext("2d");
  let seed = 312;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const base = document.createElement("canvas");
  base.width = W;
  base.height = H;
  const ctx = base.getContext("2d");
  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  for (const [v, color] of [
    [0, "#0c0818"],
    [0.37, "#17102c"],
    [0.63, "#251746"],
    [0.8, "#43276a"],
    [1, "#140c27"],
  ])
    gradient.addColorStop(v, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);
  const stars = [];
  for (let i = 0; i < (W * H) / 910; i++) {
    const x = Math.floor(rand() * W),
      y = Math.floor(rand() * H * 0.74);
    if (y < H * 0.28 && Math.abs(x / W - 0.5) < 0.37) continue;
    stars.push([x, y, rand() * 6, rand() > 0.955]);
  }
  function pine(x, y, h) {
    ctx.fillRect(x, y - h, 1, h + 1);
    for (let i = 2; i < h; i++) {
      const w = Math.floor(
        i * (0.09 + 0.1 * (((i * 5) / h) % 1) + 0.04 * rand()),
      );
      ctx.fillRect(x - w, y - h + i, 2 * w + 1, 1);
    }
  }
  for (let k = 0; k < 3; k++) {
    ctx.fillStyle = ["#28194b", "#1b1236", "#100b21"][k];
    for (let x = 0; x < W; x++) {
      const u = x / W,
        d = Math.abs(2 * u - 1);
      const y = Math.floor(
        H *
          (0.826 +
            k * 0.069 -
            0.16 * d ** 2 +
            0.019 * Math.sin(17 * u + k * 4) +
            0.01 * Math.sin(36 * u + k)),
      );
      ctx.fillRect(x, y, 1, H - y);
      if (k > 0 && rand() < 0.25)
        pine(x, y, Math.floor(H * (0.01 + 0.05 * rand()) * d));
    }
  }
  ctx.fillStyle = "#0b0719";
  for (let x = 0; x < W; x++) {
    const d = Math.abs((2 * x) / W - 1);
    const y = Math.floor(H * (0.948 - 0.12 * d ** 4));
    ctx.fillRect(x, y, 1, H - y);
    if (rand() < 0.19) pine(x, y, Math.floor(H * 0.16 * d ** 5 * rand()));
  }
  const film = document.querySelector("video");
  function draw() {
    c.drawImage(base, 0, 0);
    const t = still.matches ? 0 : performance.now() / 1300;
    for (const [x, y, a, big] of stars) {
      c.fillStyle = big ? "#f4dfff" : "#c7aaff";
      c.globalAlpha = (big ? 0.66 : 0.36) + 0.17 * Math.sin(t + a);
      c.fillRect(x, y, 1, 1);
      if (big) {
        c.globalAlpha *= 0.6;
        c.fillRect(x - 1, y, 3, 1);
        c.fillRect(x, y - 1, 1, 3);
      }
    }
    c.globalAlpha = 1;
  }
  draw();
  if (film && !still.matches)
    timer = setInterval(() => {
      if (!document.hidden && !film.paused) draw();
    }, 150);
}
landscape();
still.addEventListener("change", landscape);
addEventListener("resize", landscape);
