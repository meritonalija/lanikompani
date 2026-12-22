// Build static Open Graph previews from the website wordmark and catalogue.
// Run with Node and @napi-rs/canvas. No runtime service or client JS required.
const { createCanvas, loadImage } = require("@napi-rs/canvas");
const fs = require("node:fs");
const path = require("node:path");
const profiles = require("../profiles-data.js");
const view = require("../profile-view.js");
const root = path.resolve(__dirname, "..");
const output = path.join(root, "images/share");
const read = file => loadImage(path.join(root, file));

async function render(profile, logo) {
  const canvas = createCanvas(1200, 630);
  const c = canvas.getContext("2d");
  const photo = await read(profile ? "images/" + profile.image : "corner-82.webp");
  const title = profile ? view.name(profile) : "Excellence in every detail.";
  const lead = profile ? profile.brand : "Excellence";
  const line = title.slice(lead.length).trim();
  const reference = profile?.imageScope === "family-reference";
  const accent = "#a8d5e6";
  const white = "#f6f9fa";
  const sans = '"Liberation Sans", Arial, sans-serif';
  const serif = '"Liberation Serif", "Times New Roman", serif';
  const bg = c.createRadialGradient(921, 254, 25, 921, 254, 680);
  bg.addColorStop(0, "#344c5b");
  bg.addColorStop(1, "#111b22");
  c.fillStyle = bg;
  c.fillRect(0, 0, 1200, 630);

  function text(value, x, y, font, color, spacing = 0) {
    c.font = font;
    c.letterSpacing = spacing + "px";
    c.fillStyle = color;
    c.fillText(value, x, y);
    return x + c.measureText(value).width;
  }
  c.drawImage(logo, 70, 61, 64, 64);
  const x = text("LANI", 145, 91, "bold 32px " + sans, white, -0.8);
  text("KOMPANI", x + 9, 91, "bold 32px " + sans, accent, -0.8);
  text("DYER · DRITARE · FASADA", 146, 118, "13px " + sans, "#c6d4dc", 2.6);
  text(lead, 74, 302, (profile ? "88px " : "96px ") + sans, white, -4.4);
  text(line, 73, 399, "italic " + (profile ? "83px " : "91px ") + serif, accent, -3.8);
  text("lanikompani.com", 79, 553, "25px " + sans, "#c5d6de", 0.15);
  if (profile) {
    c.fillStyle = "#e7edee";
    c.fillRect(640, 0, 560, 630);
    if (reference) {
      c.textAlign = "center";
      text("Pamje e familjes së profilit", 920, 585, "18px " + sans, "#415964");
    }
    c.globalCompositeOperation = "multiply";
  }
  const size = profile ? 483 : 681;
  const scale = size / Math.max(photo.width, photo.height);
  const w = photo.width * scale, h = photo.height * scale;
  c.drawImage(photo, (profile ? 920 : 894) - w/2, (reference ? 298 : 310) - h/2, w, h);
  const filename = (profile?.id || "lani-kompani") + ".jpg";
  fs.writeFileSync(path.join(output, filename), await canvas.encode("jpeg", 91));
}
(async () => {
  fs.mkdirSync(output, { recursive: true });
  const logo = await read("images/logo.png");
  for (const profile of [null, ...profiles]) await render(profile, logo);
})();
