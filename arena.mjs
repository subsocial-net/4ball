import {fresh,simulate,cpu,ranking} from './engine.mjs'
import {randomUUID,randomInt} from 'node:crypto'
function shuffle(a){
 for(let i=a.length-1;i;i--){let j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}
 return a
}
export class Arena{
 q=[];rooms=[];pending=[]
 active(id){return this.rooms.find(r=>!r.done&&r.ids.includes(id))}
 enter(id,cmd,t=Date.now()){
  if(!id||this.active(id)||!['s','sc','sh','c'].includes(cmd))return
  this.q=this.q.filter(e=>e.id!==id)
  if(cmd==='c')return
  this.q.push({id,cmd,t})
  if(this.q.length>=4)this.start(this.q.slice(0,4),t)
  else if(cmd==='sc')this.start(this.q.filter(e=>e.cmd!=='sh'),t)
 }
 start(group,t){
  this.q=this.q.filter(e=>!group.includes(e))
  const ids=group.map(e=>e.id)
  while(ids.length<4)ids.push(null)
  shuffle(ids)
  this.rooms.push({key:randomUUID(),ids,g:{...fresh(),lot:shuffle([0,1,2,3])},ready:t})
 }
 play(r,shot,t,auto){
  const {g,lost,frames}=simulate(r.g,shot)
  if(!auto)r.manual=[...new Set([...(r.manual||[]),r.g.turn%4])]
  r.last={before:r.g,shot,t,lost,auto}
  r.g=g;r.ready=t+Math.ceil(frames.length*1000/30)+560
 }
 throw(id,key,turn,shot,t=Date.now()){
  const r=this.active(id)
  if(!r||r.key!==key||turn!==r.g.turn||turn>=20||r.ids[turn%4]!==id||t<r.ready||t>=r.ready+25000)throw Error('turn')
  this.play(r,shot,t,false)
 }
 tick(t=Date.now()){
  if(this.q.some(e=>e.cmd==='s'&&e.t+15000<=t))this.start(this.q.filter(e=>e.cmd==='s'),t)
  for(const r of this.rooms){
   if(r.done||t<r.ready)continue
   if(r.g.turn===20){
    r.done=t;r.order=ranking(r.g)
    r.order.forEach((i,k)=>{
     const id=r.ids[i],amount=[10,5,2,0][k]
     if(id&&amount)this.pending.push({key:'sinkfour:'+r.key+':'+i,id,amount,rank:k+1,played:r.manual?.includes(i)??false})
    })
   }else if(t>=r.ready+(r.ids[r.g.turn%4]?25000:850))this.play(r,cpu(r.g),t,true)
  }
  this.rooms=this.rooms.filter(r=>!r.done||t-r.done<120000)
 }
 view(id,watch,t=Date.now()){
  const wait=this.q.find(e=>e.id===id),live=this.rooms.filter(r=>!r.done)
  const r=this.active(id)||(!wait&&id&&this.rooms.findLast(r=>r.ids.includes(id)&&r.done))||
   live.find(r=>r.key===watch)||live[Math.floor(Math.random()*live.length)]
  const state={wait:wait?.cmd,count:this.q.length,now:t}
  if(!r)return state
  return {...state,key:r.key,seat:id?r.ids.indexOf(id):-1,human:r.ids.map(Boolean),g:r.g,ready:r.ready,last:r.last,order:r.order}
 }
}
