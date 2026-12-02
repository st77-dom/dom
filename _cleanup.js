const fs = require("fs");

function cut(file, startMarker, endMarker) {
  const s = fs.readFileSync(file, "utf8");
  const start = s.indexOf(startMarker);
  const end = s.indexOf(endMarker);
  if (start < 0) throw new Error("start not found in " + file);
  if (end < 0 || end <= start) throw new Error("end not found in " + file);
  fs.writeFileSync(file, s.slice(0, start) + s.slice(end), "utf8");
  console.log("cut", file, end - start, "chars");
}

cut(
  "index.html",
  "  <!-- ============================================================\n       ПОРТФОЛИО",
  "  <!-- ============================================================\n       БЕСПЛАТНЫЙ РАЗБОР САЙТА"
);

cut(
  "assets/css/styles.css",
  "/* ==========================================================================\n   8. ПОРТФОЛИО",
  "/* ==========================================================================\n   9. ПРОЦЕСС"
);
