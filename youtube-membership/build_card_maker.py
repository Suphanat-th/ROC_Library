"""Builds card-maker.html: one self-contained page that draws a "บัตรประจำตัวจ่าฝูง" and saves it as PNG.

Run after changing this file or the badges:  py youtube-membership/build_card_maker.py
"""
import base64
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
APP = HERE.parent / "roc-library" / "public"


def data_url(path, mime):
    return f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode()


badges = [data_url(p, "image/png") for p in sorted((HERE / "badges").glob("*.png"))]
labels = ["ใหม่", "1 เดือน", "2 เดือน", "6 เดือน", "1 ปี", "2 ปี", "3 ปี", "4 ปี", "5 ปี", "6 ปี", "7 ปี", "8 ปี", "9 ปี", "10 ปี"]

PAGE = """<!doctype html>
<html lang="th">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ทำบัตรประจำตัวจ่าฝูง</title>
<style>
  body { margin:0; padding:24px; background:#141a2e; color:#eef2ff; font-family:Card,'Segoe UI',Tahoma,sans-serif; }
  main { max-width:900px; margin:0 auto; display:grid; gap:16px; }
  h1 { margin:0; font-size:22px; }
  form { display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:12px; }
  label { display:grid; gap:4px; font-size:14px; min-width:0; }
  input, select { width:100%; box-sizing:border-box; }
  input, select, button { font:inherit; padding:8px 10px; border-radius:8px; border:1px solid #46527a; background:#1f2845; color:inherit; }
  button { background:#f2780f; border-color:#f2780f; color:#fff; cursor:pointer; font-size:16px; }
  canvas { width:100%; height:auto; border-radius:16px; }
</style>
</head>
<body>
<main>
  <h1>ทำบัตรประจำตัวจ่าฝูง</h1>
  <form onsubmit="return false">
    <label>ชื่อบนบัตร <input id="name" maxlength="28" placeholder="เช่น น้องมายด์"></label>
    <label>อาชีพในเกม <input id="job" maxlength="28" placeholder="เช่น Rune Knight"></label>
    <label>เป็นสมาชิกตั้งแต่ <input id="since" maxlength="20" placeholder="เช่น ธ.ค. 2569"></label>
    <label>เลขบัตร <input id="no" maxlength="8" value="001"></label>
    <label>ป้ายยศ (ตามเวลาสมาชิก) <select id="badge"></select></label>
    <label>รูปตัวละคร <input id="photo" type="file" accept="image/*"></label>
    <button id="save" type="button">บันทึกเป็น PNG</button>
  </form>
  <canvas id="card" width="1600" height="1000"></canvas>
</main>
<script>
const FONT = "__FONT__", LOGO = "__LOGO__", BADGES = __BADGES__, LABELS = __LABELS__;
const $ = (id) => document.getElementById(id);
const canvas = $("card"), g = canvas.getContext("2d");
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
let logo, badge, photo = null;

LABELS.forEach((t, i) => $("badge").add(new Option(t, i)));

function box(x, y, w, h, r, fill, stroke, line) {
  g.beginPath(); g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = line; g.stroke(); }
}
function text(s, x, y, size, colour, max, align) {
  g.fillStyle = colour; g.textAlign = align || "left"; g.textBaseline = "alphabetic";
  do { g.font = size + "px Card, Tahoma, sans-serif"; size -= 2; } while (max && g.measureText(s).width > max && size > 20);
  g.fillText(s, x, y);
}

function draw() {
  const bg = g.createLinearGradient(0, 0, 0, 1000);
  bg.addColorStop(0, "#2d3d6b"); bg.addColorStop(1, "#151c36");
  g.clearRect(0, 0, 1600, 1000);
  g.save(); g.beginPath(); g.roundRect(0, 0, 1600, 1000, 56); g.clip();
  g.fillStyle = bg; g.fillRect(0, 0, 1600, 1000);
  const top = g.createLinearGradient(0, 0, 1600, 0);
  top.addColorStop(0, "#f4510f"); top.addColorStop(1, "#ffb020");
  g.fillStyle = top; g.fillRect(0, 0, 1600, 240);
  g.restore();

  // the channel's logo, round, in the header
  g.save(); g.beginPath(); g.arc(145, 120, 92, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); g.clip();
  g.drawImage(logo, 53, 28, 184, 184); g.restore();
  text("สถานีตำรวจหมากัดหมวด", 280, 108, 62, "#fff", 1050);
  text("บัตรประจำตัวจ่าฝูง", 280, 188, 50, "#24140a", 1050);
  text("No. " + ($("no").value || "—"), 1540, 215, 38, "#24140a", 250, "right");

  // character picture
  box(70, 300, 470, 580, 32, "#0e1428", "#ffd23f", 10);
  if (photo) {
    const s = Math.min(430 / photo.width, 540 / photo.height);
    const w = photo.width * s, h = photo.height * s;
    g.imageSmoothingEnabled = s < 1; // keep the game's pixels sharp when enlarged
    g.drawImage(photo, 305 - w / 2, 590 - h / 2, w, h);
    g.imageSmoothingEnabled = true;
  } else text("รูปตัวละคร", 305, 605, 44, "#6b779f", 400, "center");

  const row = (label, value, y, size) => {
    text(label, 610, y, 34, "#9fb0dd");
    text(value || "—", 610, y + size + 12, size, "#fff", 620);
  };
  row("ชื่อ", $("name").value, 345, 76);
  row("ยศ", "จ่าฝูง", 515, 64);
  row("อาชีพในเกม", $("job").value, 665, 52);
  row("เป็นสมาชิกตั้งแต่", $("since").value, 800, 52);

  g.drawImage(badge, 1255, 330, 270, 270);
  text(LABELS[$("badge").value], 1390, 655, 40, "#ffd23f", 270, "center");

  text("บัตรแฟนคลับของช่อง YouTube หมากัดหมวด ไม่ใช่บัตรราชการ", 800, 955, 30, "#8392c0", 1450, "center");
}

async function setBadge() { badge = await load(BADGES[$("badge").value]); draw(); }
$("badge").addEventListener("change", setBadge);
["name", "job", "since", "no"].forEach((id) => $(id).addEventListener("input", draw));
$("photo").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  photo = file ? await load(URL.createObjectURL(file)) : null;
  draw();
});
$("save").addEventListener("click", () => canvas.toBlob((blob) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "jafoong-" + ($("no").value || "card") + ".png";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}));

(async () => {
  const face = new FontFace("Card", "url(" + FONT + ")");
  document.fonts.add(await face.load());
  logo = await load(LOGO);
  await setBadge();
})();
</script>
</body>
</html>
"""

page = (PAGE.replace("__FONT__", data_url(APP / "font" / "Mali-Regular.ttf", "font/ttf"))
        .replace("__LOGO__", data_url(APP / "assets" / "images" / "GuildImage" / "dog.jpg", "image/jpeg"))
        .replace("__BADGES__", json.dumps(badges))
        .replace("__LABELS__", json.dumps(labels, ensure_ascii=False)))
(HERE / "card-maker.html").write_text(page, encoding="utf-8")
print("wrote card-maker.html", len(page) // 1024, "KB")
