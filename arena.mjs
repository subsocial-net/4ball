import {fresh,simulate,cpu,ranking,validShot,CPU_MS,LIMIT,TURNS,cpuAim} from './engine.mjs'
import {randomUUID,randomInt} from 'node:crypto'
function shuffle(a){
 for(let i=a.length-1;i;i--){let j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}
 return a
}
export const due=r=>r.ready+(r.g.turn===TURNS?0:r.ids[r.g.turn%4]?LIMIT:CPU_MS)
export class Arena{
 // Connection state never enters the match database.
 #watchers=new Map()
 #aims=new Map()
 #bots=new Map()
 prune(t){
  for(const [uid,w] of this.#watchers)if(t-w.t>=5000)this.#watchers.delete(uid)
 }
 bot(r){
  if(!this.#bots.has(r.key))this.#bots.set(r.key,cpu(r.g))
  return this.#bots.get(r.key)
 }
 target(id,key,turn,aim,t=Date.now()){
  const r=id&&this.active(id)
  if(!r||r.key!==key||turn!==r.g.turn||turn>=TURNS||r.ids[turn%4]!==id||t<r.ready||t>=due(r))throw Error('turn')
  if(aim===null)this.#aims.delete(key)
  else{
   if(!validShot(aim,true))throw Error('aim')
   this.#aims.set(key,{aim:[...aim],t})
  }
 }
 q=[];rooms=[];pending=[]
 active(id){return this.rooms.find(r=>!r.done&&r.ids.includes(id))}
 enter(id,cmd,t=Date.now()){
  if(!id||this.active(id)||!['s','sh','c'].includes(cmd))return
  this.q=this.q.filter(e=>e.id!==id)
  if(cmd==='c')return
  if(cmd==='s')return this.start([{id,cmd,t}],t)
  this.q.push({id,cmd,t})
  if(this.q.length>=4)this.start(this.q.slice(0,4),t)
 }
 start(group,t){
  this.q=this.q.filter(e=>!group.includes(e))
  const ids=group.map(e=>e.id)
  while(ids.length<4)ids.push(null)
  shuffle(ids)
  for(const uid of ids)if(uid)this.#watchers.delete("m:"+uid)
  this.rooms.push({version:2,key:randomUUID(),ids,g:{...fresh(),lot:shuffle([0,1,2,3])},ready:t})
 }
 play(r,shot,t,auto){
  const {g,lost,frames}=simulate(r.g,shot)
  this.#bots.delete(r.key);this.#aims.delete(r.key)
  if(!auto)r.manual=[...new Set([...(r.manual||[]),r.g.turn%4])]
  r.last={before:r.g,shot,t,lost,auto}
  r.g=g;r.ready=t+Math.ceil(frames.length*1000/30)+560
 }
 throw(id,key,turn,shot,t=Date.now()){
  const r=id&&this.active(id)
  if(!r||r.key!==key||turn!==r.g.turn||turn>=TURNS||r.ids[turn%4]!==id||t<r.ready||t>=due(r))throw Error('turn')
  this.play(r,shot,t,false)
 }
 tick(t=Date.now()){
  for(const r of this.rooms){
   if(r.done||t<r.ready)continue
   if(r.g.turn===TURNS){
    r.done=t;r.order=ranking(r.g)
    r.order.forEach((i,k)=>{
     const id=r.ids[i],amount=[10,5,2,0][k]
     if(id&&amount)this.pending.push({key:'sinkfour:'+r.key+':'+i,id,amount,rank:k+1,played:r.manual?.includes(i)??false})
    })
   }else if(t>=due(r))this.play(r,this.bot(r),t,true)
  }
  this.rooms=this.rooms.filter(r=>!r.done||t-r.done<120000)
 }
 view(id,watch,t=Date.now(),guest=null,next=false,known=-1){
  this.prune(t)
  const wait=this.q.find(e=>e.id===id),live=this.rooms.filter(r=>!r.done)
  const uid=id?'m:'+id:guest?'g:'+guest:null
  const own=id&&this.active(id)
  const previous=this.rooms.find(r=>r.key===watch)||(!watch&&id&&this.rooms.findLast(r=>r.done&&r.ids.includes(id)))
  const result=!wait&&!next&&previous?.done&&t-previous.done<12000&&previous
  const selected=next&&live.length>1?live[(live.indexOf(previous)+1)%live.length]:null
  const r=own||selected||result||live.find(r=>r.key===watch)||live[Math.floor(Math.random()*live.length)]
  const state={wait:wait?.cmd,count:this.q.length,now:t,tables:live.length}
  if(uid){
   if(r&&!own&&!r.done)this.#watchers.set(uid,{key:r.key,t})
   else this.#watchers.delete(uid)
  }
  if(!r)return state
  const a=this.#aims.get(r.key),turn=r.g.turn
  const viewers=[...this.#watchers.values()].filter(w=>w.key===r.key).length
  const aim=t>=r.ready&&turn<TURNS&&!r.done?
   (r.ids[turn%4]?(a&&t-a.t<950?a.aim:null):cpuAim(this.bot(r),t-r.ready,turn)):null
  const base={...state,key:r.key,seat:id?r.ids.indexOf(id):-1,ready:r.ready,turn,viewers,aim,order:r.order}
  if(watch===r.key&&known===turn&&!r.done)return {...base,delta:true}
  return {...base,human:r.ids.map(Boolean),g:r.g,last:r.last}
 }
}
