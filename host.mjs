// Serialize requests. Drop stale samples; never let a poll replace a shot.
export function bind(port,request){
 let busy=false,pending,closed=false
 const vector=v=>Array.isArray(v)&&v.length===4&&v.every(Number.isFinite)
 async function send(data){
  if(closed||!data||typeof data!=='object')return
  const {key,turn,shot,aim,known,next}=data
  if(key!==undefined&&(typeof key!=='string'||key.length>48))return
  if(shot!==undefined||aim!==undefined){
   if(!Number.isInteger(turn)||turn<0||turn>=32)return
   if(shot!==undefined&&!vector(shot)||aim!==undefined&&aim!==null&&!vector(aim))return
  }
  const payload={key,turn,shot,aim,known:Number.isInteger(known)?known:-1,next:next===true}
  if(busy){
   if(!pending?.shot&&(shot||next||aim!==undefined))pending=payload
   return
  }
  busy=true
  try{
   const result=await request(payload)
   if(!closed)port.postMessage({...result,ack:!!shot})
  }catch{if(!closed)port.postMessage({error:true,ack:!!shot})}
  finally{busy=false;if(pending){const p=pending;pending=null;send(p)}}
 }
 port.onmessage=e=>send(e.data)
 return ()=>{closed=true;port.close()}
}
export function attach(frame,gameOrigin,request){
 const channel=new MessageChannel()
 const close=bind(channel.port1,request)
 frame.contentWindow.postMessage('sinkfour:link',gameOrigin,[channel.port2])
 return close
}
