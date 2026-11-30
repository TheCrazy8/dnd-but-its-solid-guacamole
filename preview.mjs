import {createServer} from 'node:http';
import worker from './dist/server/index.js';
const portArg=process.argv.indexOf('--port');
const port=Number(process.env.PORT || (portArg>=0 && process.argv[portArg+1]) || 3000);
createServer(async(req,res)=>{
  try{
    const response=await worker.fetch(new Request(new URL(req.url,'http://localhost'),{method:req.method}));
    res.writeHead(response.status,Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  }catch{res.writeHead(500);res.end('Preview error');}
}).listen(port,'0.0.0.0');
