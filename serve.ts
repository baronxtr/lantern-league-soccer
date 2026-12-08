// serve.ts — tiny static server for playing Lantern League locally.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "game");
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };
createServer(async (req, res) => {
  const path = req.url === "/" ? "/index.html" : (req.url ?? "/index.html").split("?")[0];
  try {
    const body = await readFile(join(root, path));
    res.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404); res.end("not found");
  }
}).listen(8080, () => console.log("Lantern League at http://localhost:8080"));
