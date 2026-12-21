export const fresh=()=>({balls:[],score:[5,5,5,5],hits:[0,0,0,0],fault:[0,0,0,0],turn:0})
export function sink(g,c){
 const p=g.turn%4
 if(p===c){
  g.fault[p]++
  g.score=g.score.map((v,i)=>v+(i===p?-3:1))
 }else{g.hits[p]++;g.score[p]++;g.score[c]--}
}
export function ranking(g){
 return [0,1,2,3].sort((a,b)=>g.score[b]-g.score[a]||g.hits[b]-g.hits[a]||g.fault[a]-g.fault[b]||g.lot[a]-g.lot[b])
}
// Coordinates are in table units. z is the gap between ball and cloth.
export const launchY=420, releaseHeight=54, gravity=1800
export function power(distance){
 return 90+1010*Math.pow(Math.min(1,Math.max(0,distance-14)/(240-14)),1.25)
}
export function flight(speed){
 const fraction=(speed-90)/1010
 const elevation=5+12*fraction
 const w=speed*Math.tan(elevation*Math.PI/180)
 const time=(w+Math.sqrt(w*w+2*gravity*releaseHeight))/gravity
 return {w,time,elevation}
}
export function throwFrom(x,dx,dy){
 if(dy>-14)return null
 const angle=Math.max(-1.2,Math.min(1.2,Math.atan2(dx,-dy)))
 const speed=power(Math.hypot(dx,dy))
 return [x,launchY,speed*Math.sin(angle),-speed*Math.cos(angle)]
}
export function simulate(old,shot,record=true){
 const g=structuredClone(old),p=g.turn%4,B=g.balls,frames=[],lost=[],events=[]
 function emit(kind,t,b,intensity=1){if(record)events.push({kind,i:1+Math.floor(t/6),x:b.x,y:b.y,c:b.c,intensity})}
 if(g.turn>=20||!Array.isArray(shot)||shot.length!==4||!shot.every(Number.isFinite))throw Error('invalid')
 const [x,y,u,v]=shot,speed=Math.hypot(u,v)
 if(x<15||x>625||y!==launchY||speed<90-1e-6||speed>1101-1+1e-6||Math.abs(Math.atan2(u,-v))>1.200001)throw Error('invalid release')
 for(const b of B){b.z=0;b.w=0}
 B.push({x,y,u,v,c:p,z:releaseHeight,w:flight(speed).w})
 function frame(){if(record)frames.push(B.map(b=>[b.x,b.y,b.c,b.z]))}
 frame()
 for(let t=0;t<1800;t++){
  for(const b of B){
   b.x+=b.u/180;b.y+=b.v/180
   if(b.z>0||b.w){
    b.z+=b.w/180-gravity/(2*180*180);b.w-=gravity/180
   }else{
    const speed=Math.hypot(b.u,b.v),f=speed?Math.max(0,1-(.85+.00095*speed)/speed):0
    b.u*=f;b.v*=f
   }
  }
  for(let i=0;i<B.length;i++){
   const a=B[i]
   for(let j=0;j<i;j++){
    const b=B[j],dx=a.x-b.x,dy=a.y-b.y,dz=a.z-b.z
    if(dx*dx+dy*dy+dz*dz>=900)continue
    const d=Math.hypot(dx,dy,dz),nx=d?dx/d:1,ny=d?dy/d:0,nz=d?dz/d:0
    const push=(30-d)/2,k=Math.min(0,((a.u-b.u)*nx+(a.v-b.v)*ny+(a.w-b.w)*nz)*.99)
    if(k < -45)emit("click",t,a)
    a.x+=nx*push;a.y+=ny*push;b.x-=nx*push;b.y-=ny*push
    a.z+=nz*push;b.z-=nz*push
    a.u-=k*nx;a.v-=k*ny;b.u+=k*nx;b.v+=k*ny
    a.w-=k*nz;b.w+=k*nz
   }
  }
  for(let i=B.length-1;i>=0;i--){
   const b=B[i]
   let out=false
   for(const [z,w,m] of [['x','u',625],['y','v',425]]){
    if(b[z]<15||b[z]>m){
     const impact=(b[z]<15?-1:1)*b[w]
     if(impact>900||b.z>32){out=true;break}
     if(impact>45)emit('rail',t,b)
     b[w]=(b[z]<15?1:-1)*Math.abs(b[w])*.95
     b[z]=Math.min(m,Math.max(15,b[z]))
    }
   }
   if(out||b.z<=0&&(b.x-320)**2+(b.y-220)**2<36**2){
    emit(out?"out":"hole",t,b)
    lost.push(b.c);sink(g,b.c);B.splice(i,1)
   }else if(b.z<=0){
    b.z=0
    const impact=-b.w
    if(impact>65)emit('bounce',t,b,Math.min(1,impact/560))
    if(impact>90){
     b.w=impact*.51
     b.u*=.94;b.v*=.94
    }else b.w=Math.max(0,b.w)

   }
  }
  if(t%6===5)frame()
  if(!B.some(b=>b.u||b.v||b.z||b.w)&&t>=6)break
 }
 for(const b of B){b.u=b.v=0;delete b.w;delete b.z}
 if(record&&lost.length)for(let i=0;i<9;i++)frame()
 frame();g.turn++
 return {g,frames,lost,events}
}
export function cpu(g){
 const r=Math.random,p=g.turn%4,others=g.balls.filter(b=>b.c!==p)
 let best=-Infinity,choice
 for(let i=0;i<14;i++){
  const b=others[Math.floor(r()*others.length)]
  const x=30+r()*580
  let angle=(r()-.5)*1.7,speed=90+r()*1010
  if(b&&i<10){
   angle=Math.atan2(b.x-x,launchY-b.y)+(r()-.5)*.11
   angle=Math.max(-1.2,Math.min(1.2,angle))
   speed=Math.min(1101-1,Math.max(90,Math.hypot(b.x-x,launchY-b.y)*1.65+80+r()*160))
  }
  const shot=[x,launchY,speed*Math.sin(angle),-speed*Math.cos(angle)]
  const res=simulate(g,shot,false),score=res.g.score[p]+r()*.6
  if(score>best){best=score;choice=shot}
 }
 return choice
}
