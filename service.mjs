import {DatabaseSync} from 'node:sqlite'
import {Arena,due} from './arena.mjs'
// One instance per game topic. Call only from authenticated host code.
export function service(path,credit){
 const db=new DatabaseSync(path)
 db.exec('CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY,data TEXT); CREATE TABLE IF NOT EXISTS seen (id TEXT PRIMARY KEY)')
 const a=Object.assign(new Arena(),JSON.parse(db.prepare('SELECT data FROM state WHERE id=1').get()?.data||'{}'))
 // Drain ordinary waiting seats saved by the previous version.
 if(a.rooms.some(r=>!r.done&&r.version!==2)){db.close();throw Error('Drain earlier matches before upgrade')}
 a.rooms=a.rooms.filter(r=>r.version===2)
 const legacy=a.q.filter(x=>x.cmd==='s')
 if(legacy.length)a.start(legacy,Date.now())
 const save=()=>db.prepare('INSERT OR REPLACE INTO state VALUES(1,?)').run(JSON.stringify(a))
 let busy=false,failed=false
 function commit(){
  try{save()}catch(e){failed=true;throw e}
 }
 if(legacy.length)commit()
 function check(){if(failed)throw Error('storage unavailable')}
 async function flush(){
  if(busy||!credit||!a.pending.length)return
  busy=true
  try{
   for(const item of [...a.pending]){
    if(await credit({...item})===true){
     a.pending=a.pending.filter(x=>x!==item);commit()
    }
   }
  }finally{busy=false}
 }
 function tick(t=Date.now()){
  check()
  a.prune(t)
  if(a.rooms.some(r=>r.done?t-r.done>=120000:t>=due(r))){
   a.tick(t);commit()
  }
 }
 const timer=setInterval(()=>tick(),150),bank=setInterval(()=>flush().catch(()=>console.error('SC transfer pending')),5000)
 return {
  comment(id,event,body){
   check()
   const cmd=body.trim()
   if(!id||!event||!['s','sh','c'].includes(cmd))return
   tick()
   db.exec('BEGIN IMMEDIATE')
   try{
    if(db.prepare('INSERT OR IGNORE INTO seen VALUES(?)').run(event).changes){a.enter(id,cmd);commit()}
    db.exec('COMMIT')
   }catch(e){failed=true;db.exec('ROLLBACK');throw e}
  },
  request(id,{key,turn,shot,aim,next,known}={},guest=null){
   tick()
   if(shot){a.throw(id,key,turn,shot);commit()}
   else if(aim!==undefined)a.target(id,key,turn,aim)
   return a.view(id,key,Date.now(),guest,next===true,known)
  },flush,tick,close(){clearInterval(timer);clearInterval(bank);db.close()}
 }
}
