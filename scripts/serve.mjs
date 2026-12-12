import {createServer} from "node:http";
import {createReadStream, statSync} from "node:fs";
import {extname, resolve} from "node:path";
import {fileURLToPath} from "node:url";

const root = fileURLToPath(new URL("../site/",import.meta.url));
const types = {
  ".html":"text/html; charset=utf-8", ".css":"text/css; charset=utf-8",
  ".js":"text/javascript; charset=utf-8", ".md":"text/plain; charset=utf-8",
  ".svg":"image/svg+xml", ".png":"image/png", ".webp":"image/webp",
  ".woff2":"font/woff2", ".m3u8":"application/vnd.apple.mpegurl",
  ".m4s":"video/iso.segment", ".mp4":"video/mp4"
};
const server = createServer((req,res) => {
  try {
    const rel = decodeURIComponent(new URL(req.url,"http://localhost").pathname).slice(1) || "index.html";
    const path = resolve(root,rel);
    if(!path.startsWith(root) || rel.split(/[\\/]/).some(s=>s.startsWith(".")) || !statSync(path).isFile()) throw Error();
    const stream = createReadStream(path);
    res.writeHead(200, {"Content-Type":types[extname(path)] || "application/octet-stream","Cache-Control":"no-store"});
    stream.on("error",()=>res.destroy()).pipe(res);
  } catch { res.writeHead(404);res.end("Not found"); }
});
server.listen(Number(process.env.PORT || 5278),"127.0.0.1",()=>console.log("http://127.0.0.1:"+server.address().port));
