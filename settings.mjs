// Only validated, bounded literals may enter the offline sources.
export function compileSettings(config){
 function keys(obj,expected){
  if(!obj||typeof obj!=='object'||Array.isArray(obj)||
     Object.keys(obj).sort().join('|')!==expected.split(' ').sort().join('|')||
     !expected.split(' ').every(k=>Object.hasOwn(obj,k)))throw Error('Expected settings: '+expected)
 }
 keys(config,'appearance physics input')
 const {appearance:a,physics:p,input:i}=config
 keys(a,'colors volume')
 keys(p,'radius friction drag ballRestitution railRestitution exitSpeed')
 keys(i,'minSpeed maxSpeed holdMs curve')
 if(!Array.isArray(a.colors)||a.colors.length!==4||
    !a.colors.every(c=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c))||
    new Set(a.colors.map(c=>c.toLowerCase())).size!==4)throw Error('Invalid colors')
 function range(v,min,max){
  if(!Number.isFinite(v)||v<min||v>max)throw Error('Invalid numeric setting: '+v)
 }
 range(a.volume,0.01,1)
 range(p.radius,10,20)
 if(!Number.isInteger(p.radius))throw Error('Integer radius required')
 range(p.friction,.7,2)
 range(p.drag,.0008,.004)
 range(p.ballRestitution,.5,1)
 range(p.railRestitution,.5,1)
 range(i.minSpeed,40,200)
 range(i.maxSpeed,1000,1200)
 range(i.holdMs,400,3000)
 range(i.curve,1,3)
 range(p.exitSpeed,500,i.maxSpeed)
 const r=p.radius,d=2*r
 const values={
  colors:"['"+a.colors.join("','")+"']",
  gain:a.volume===1?'gain':'gain*'+a.volume,
  radius:r,diameter:d,diameter2:d*d,clearance:d-.01,right:640-r,bottom:440-r,
  step:d+2,inset:r+1,offset:d+6,friction:p.friction,drag:p.drag,
  impulse:(1+p.ballRestitution)/2,rail:p.railRestitution,exit:p.exitSpeed,
  low:i.minSpeed,spread:i.maxSpeed-i.minSpeed,limit:i.maxSpeed+1,
  percent:i.maxSpeed/100,hold:i.holdMs,seconds:i.holdMs/1000,curve:i.curve
 }
 return source=>source.replace(/@@(\w+)@@/g,(_,key)=>{
  if(!Object.hasOwn(values,key))throw Error('Unknown setting: '+key)
  return String(values[key]).replace(/^0\./,'.')
 })
}
