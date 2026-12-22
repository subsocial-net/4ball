import {bind} from './host.mjs'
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
 let port,close,connected=false
 function listen(e){
  if(connected||e.source!==frame.contentWindow||e.origin!=='null'||e.data!=='4ball:ready'||!e.ports[0])return
  connected=true
  port=e.ports[0]
  close=bind(port,request)
  port.postMessage({linked:true})
 }
 if(request)window.addEventListener('message',listen)
 frame.srcdoc=reviewed.html
 container.replaceChildren(frame)
 return ()=>{window.removeEventListener('message',listen);close?.();frame.remove()}
}
