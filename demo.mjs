// Local integration harness only. No bank, no real identities.
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {service} from './service.mjs'
const game=service(':memory:')
createServer(async(req,res)=>{
 try{
  if(req.headers.host!=='127.0.0.1:8793')throw Error()
  if(req.url==='/host.mjs'||req.url==='/subsocial.mjs'||req.url==='/4ball.json'){
   res.setHeader('content-type',req.url.endsWith('mjs')?'text/javascript':'application/json;charset=utf-8')
   return res.end(readFileSync('.'+req.url))
  }
  if(req.url==='/api'){
   if(req.headers.origin!=='http://127.0.0.1:8793')throw Error()
   let raw=''
   for await(const part of req){raw+=part;if(raw.length>1024)throw Error()}
   const {id,cmd,data}=JSON.parse(raw)
   if(!['A','B','C','D','E','F','G'].includes(id))throw Error()
   if(cmd)game.comment(id,crypto.randomUUID(),cmd)
   return res.end(JSON.stringify(game.request(id,data)))
  }
  res.setHeader('content-type','text/html;charset=utf-8')
  res.end(`<!doctype html><meta name="viewport" content="width=device-width"><body style="background:#091416;color:white;text-align:center">
   <main></main>
   <form>模擬トピック <b></b> <input placeholder="s / sh / c"><button>送信</button></form>
   <script type=module>
   import {mount,repository} from './subsocial.mjs'
   const id=location.search.slice(1)||'A',frame=document.querySelector('main')
   document.querySelector('b').textContent=id
   async function api(data,cmd){return (await fetch('/api',{method:'POST',body:JSON.stringify({id,data,cmd})})).json()}
   mount(frame,repository,await (await fetch('/4ball.json')).json(),id==='P'?null:api)
   document.querySelector('form').onsubmit=e=>{e.preventDefault();api({},document.querySelector('input').value)}
   </script>`)
 }catch{res.writeHead(400);res.end('{}')}
}).listen(8793,'127.0.0.1')
