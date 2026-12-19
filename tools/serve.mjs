import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(fileURLToPath(new URL("../dist/", import.meta.url)));
const mime = { ".html":"text/html; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".css":"text/css; charset=utf-8", ".map":"application/json; charset=utf-8", ".json":"application/json; charset=utf-8", ".vrm":"application/octet-stream", ".glb":"model/gltf-binary", ".gltf":"model/gltf+json", ".ogg":"audio/ogg", ".png":"image/png", ".webp":"image/webp", ".jpg":"image/jpeg", ".jpeg":"image/jpeg" };
const server = createServer(async (request,response)=>{
  try{
    const pathname=decodeURIComponent(new URL(request.url,"http://localhost").pathname);
    const relative=pathname==="/"?"index.html":pathname.replace(/^\/+/, "");
    const target=resolve(root,relative);
    if(target!==root&&!target.startsWith(root+sep)){response.writeHead(403).end("Forbidden");return;}
    const info=await stat(target);
    if(!info.isFile())throw new Error("Not a file");
    const body=await readFile(target);
    response.writeHead(200,{"Content-Type":mime[extname(target)]||"application/octet-stream","Content-Length":body.length,"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});
    response.end(body);
  }catch{
    response.writeHead(404,{"Content-Type":"text/plain; charset=utf-8"});
    response.end("Not found. Run npm run build first.");
  }
});
const port=Number(process.env.PORT||8000);
server.listen(port,"127.0.0.1",()=>console.log("IDOL PINGUIN menu: http://127.0.0.1:"+port+"/"));
