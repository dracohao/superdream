// Original procedural substitutes for the three optional painted sheets.
// Match the UV quadrants in cottage.js. Keep each swatch seamless at its edges.
export function sheet(name) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  let seed = 376;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function swatch(x, y, color, pattern, height = 512) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.rect(0, 0, 512, height);
    ctx.clip();
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 512, height);
    pattern(height);
    for (let i = 0; i < 36000; i++) {
      ctx.fillStyle = random() < 0.5 ? "#fff2" : "#451d1514";
      ctx.fillRect(random() * 512, random() * height, 1 + random() * 3, 1);
    }
    ctx.restore();
  }
  function courses(rows, cols, radius) {
    return () => {
      const w = 512 / cols,
        h = 512 / rows;
      for (let j = 0; j <= rows; j++)
        for (let i = -1; i <= cols; i++) {
          const x = i * w + ((j % 2) * w) / 2,
            y = j * h;
          ctx.beginPath();
          ctx.roundRect(x + 2, y + 2, w - 4, h - 4, radius);
          ctx.fillStyle = random() < 0.5 ? "#ffe0aa33" : "#7b42311c";
          ctx.fill();
          ctx.strokeStyle = "#542b274d";
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.fillStyle = "#ffedc466";
          ctx.fillRect(x + radius, y + 5, w - radius * 2, 3);
        }
    };
  }
  function wood(h) {
    for (let i = 0; i < 512; i += 64) {
      ctx.fillStyle = "#48272180";
      ctx.fillRect(i, 0, 4, h);
      for (let n = 0; n < 22; n++) {
        const x = i + 6 + random() * 55;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.bezierCurveTo(x - 10, h * 0.25, x + 10, h * 0.65, x, h);
        ctx.strokeStyle = n % 2 ? "#ffdc9840" : "#60251335";
        ctx.stroke();
      }
    }
  }
  function foliage(flower) {
    return () => {
      for (let i = 0; i < 1350; i++) {
        const x = random() * 512,
          y = random() * 512;
        ctx.fillStyle = flower && i % 13 === 0 ? flower : ["#467947", "#84a74c", "#afc55c", "#629249"][i % 4];
        ctx.beginPath();
        ctx.ellipse(x, y, 14, 7, random() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    };
  }
  if (name === "tiles") {
    swatch(0, 0, "#bf5942", courses(10, 7, 12));
    swatch(512, 0, "#bb8154", wood);
    swatch(0, 512, "#ffe2af", () => {});
    swatch(512, 512, "#a69a86", courses(8, 5, 9));
  } else if (name === "joinery") {
    swatch(0, 0, "#9b6345", wood, 1024);
    swatch(512, 0, "#70b2b5", courses(3, 2, 3));
    swatch(512, 512, "#528d89", wood);
  } else {
    for (const x of [0, 512])
      for (const y of [0, 512]) swatch(x, y, "#477f50", foliage(y ? (x ? "#fff5cd" : null) : "#f58573"));
  }
  return canvas;
}
