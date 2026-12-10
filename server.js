const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");

const root = __dirname;
const assets = {
  "/": ["index.html", "text/html; charset=utf-8"],
  "/app.js": ["app.js", "text/javascript; charset=utf-8"],
  "/markdown-it.min.js": ["node_modules/markdown-it/dist/markdown-it.min.js", "text/javascript; charset=utf-8"],
  "/style.css": ["style.css", "text/css; charset=utf-8"],
};
const nonUnitFiles = new Set(["package.json", "package-lock.json", "npm-shrinkwrap.json"]);

async function getResource(pathname) {
  if (pathname === "/api/units") {
    const names = (await fs.readdir(root))
      .filter((name) => name.endsWith(".json") && !nonUnitFiles.has(name)).sort();
    const files = await Promise.all(names.map(async (name) => {
      try {
        return { name, data: JSON.parse(await fs.readFile(path.join(root, name), "utf8")) };
      } catch (error) {
        return { name, error: error.message };
      }
    }));
    return { status: 200, type: "application/json; charset=utf-8", body: JSON.stringify(files) };
  }
  const asset = assets[pathname];
  if (!asset) return { status: 404, type: "text/plain; charset=utf-8", body: "Not found" };
  return { status: 200, type: asset[1], body: await fs.readFile(path.join(root, asset[0])) };
}

if (require.main === module) {
  const port = Number(process.env.PORT || 4173);
  http.createServer(async (req, res) => {
    try {
      if (req.method !== "GET") {
        res.writeHead(405).end("Method not allowed");
        return;
      }
      const resource = await getResource(new URL(req.url, "http://localhost").pathname);
      res.writeHead(resource.status, { "Content-Type": resource.type, "Cache-Control": "no-store" });
      res.end(resource.body);
    } catch (error) {
      console.error(error);
      res.writeHead(500).end("Internal server error");
    }
  }).listen(port, "127.0.0.1", () => {
    console.log(`Tanulótér: http://127.0.0.1:${port}`);
  });
}

module.exports = { getResource };
