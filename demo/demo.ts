import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";

const out = new URL("./dist/site/", import.meta.url);
const files = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/demo.css", ["demo.css", "text/css; charset=utf-8"]],
  ["/demo.js", ["demo.js", "text/javascript; charset=utf-8"]],
]);
const report = execFileSync(
  process.execPath,
  [fileURLToPath(new URL("fixture-report.ts", import.meta.url))],
  { encoding: "utf8", env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot } },
);
mkdirSync(out, { recursive: true });
copyFileSync(new URL("browser/demo.css", import.meta.url), new URL("demo.css", out));
copyFileSync(new URL("browser/demo.js", import.meta.url), new URL("demo.js", out));
const index = readFileSync(new URL("browser/index.html", import.meta.url), "utf8");
writeFileSync(
  new URL("index.html", out),
  index.replace("<!-- fixture-report -->", () => report.trim().replaceAll("<", "\\u003c")),
);

if (process.argv[2] === "--serve") {
  createServer((req, res) => {
    const asset = files.get(req.url ?? "");
    if (req.method !== "GET" || !asset) {
      res.writeHead(404).end();
      return;
    }
    const [file, type] = asset;
    res.writeHead(200, { "Content-Type": type, "X-Content-Type-Options": "nosniff" });
    res.end(readFileSync(new URL(file, out)));
  }).listen(4315, "127.0.0.1", () => console.log("http://127.0.0.1:4315"));
}
