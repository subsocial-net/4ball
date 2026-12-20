// Parent side. request executes against a same-origin authenticated topic endpoint.
export function attach(frame,gameOrigin,request){
 const channel=new MessageChannel()
 const port=channel.port1
 let busy=0
 port.onmessage=async ({data})=>{
  if(busy&&!data?.shot)return
  if(busy>=2)return
  busy++
  try{
   const key=typeof data?.key==='string'?data.key.slice(0,48):undefined
   const shot=data?.shot
   if(shot&&(!Array.isArray(shot)||shot.length!==4||!shot.every(Number.isFinite)))throw Error()
   port.postMessage(await request({key,shot,turn:data?.turn}))
  }catch{port.postMessage({error:true})}
  finally{busy--}
 }
 frame.contentWindow.postMessage('sinkfour:link',gameOrigin,[channel.port2])
 return ()=>port.close()
}
