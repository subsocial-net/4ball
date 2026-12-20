// Bundle this module and the reviewed JSON locally in the host. No remote fetch.
export const repository='https://github.com/subsocial-net/4ball'
export function matches(value){
 return typeof value==='string' && /^https:\/\/github\.com\/subsocial-net\/4ball\/?$/i.test(value.trim())
}
export function mount(container,url,reviewed,request){
 if(!matches(url)||typeof reviewed?.html!=='string')throw Error('Unsupported package')
 const frame=document.createElement('iframe')
 frame.title='4色ボール落とし'
 frame.setAttribute('sandbox','allow-scripts allow-pointer-lock')
 frame.allow="camera 'none'; microphone 'none'; geolocation 'none'"
 frame.referrerPolicy='no-referrer'
 frame.style.cssText='display:block;border:0;width:100%;height:min(90vh,840px)'
 let port,connected=false
 function listen(e){
  if(connected||e.source!==frame.contentWindow||e.origin!=='null'||e.data!=='4ball:ready'||!e.ports[0])return
  connected=true
  port=e.ports[0]
  let busy=false,pending
  port.onmessage=async function handle({data}){
   if(!data||typeof data!=='object')return
   const {key,turn,shot}=data
   if(key!==undefined&&(typeof key!=='string'||key.length>48)||
      shot!==undefined&&(!Number.isInteger(turn)||turn<0||turn>=20||
      !Array.isArray(shot)||shot.length!==4||!shot.every(Number.isFinite))){
     if(shot)port.postMessage({error:true})
     return
   }
   if(busy){if(shot&&!pending)pending=data;return}
   busy=true
   try{port.postMessage(await request({key,turn,shot}))}
   catch{port.postMessage({error:true})}
   finally{busy=false;if(pending){const next=pending;pending=null;handle({data:next})}}
  }
  port.postMessage({linked:true})
 }
 if(request)window.addEventListener('message',listen)
 frame.srcdoc=reviewed.html
 container.replaceChildren(frame)
 return ()=>{window.removeEventListener('message',listen);port?.close();frame.remove()}
}
