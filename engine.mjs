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
export function power(ms){
 return 90+1010*Math.pow(1-Math.min(1,Math.max(0,ms)/1200),1.6)
}
export function simulate(old,shot,record=true){
 const g=structuredClone(old),p=g.turn%4,B=g.balls,frames=[],lost=[],events=[]
 function emit(kind,t,b){if(record)events.push({kind,i:1+Math.floor(t/6),x:b.x,y:b.y,c:b.c})}
 if(g.turn>=20||!Array.isArray(shot)||shot.length!==4||!shot.every(Number.isFinite))throw Error('invalid')
 let [x,y,u,v]=shot
 if(x<15||x>625||y<15||y>425||Math.hypot(u,v)>1101||B.some(b=>Math.hypot(b.x-x,b.y-y)<29.99))throw Error('occupied')
 B.push({x,y,u,v,c:p})
 function frame(){if(record)frames.push(B.map(b=>[Math.round(b.x*10)/10,Math.round(b.y*10)/10,b.c]))}
 frame()
 for(let t=0;t<1200;t++){
  for(const b of B){
   b.x+=b.u/180;b.y+=b.v/180
   const speed=Math.hypot(b.u,b.v),f=speed?Math.max(0,1-(.85+.00095*speed)/speed):0
   b.u*=f;b.v*=f
  }
  for(let i=0;i<B.length;i++){
   const a=B[i]
   for(let j=0;j<i;j++){
    const b=B[j],dx=a.x-b.x,dy=a.y-b.y
    if(dx*dx+dy*dy>=900)continue
    const d=Math.hypot(dx,dy),nx=d?dx/d:1,ny=d?dy/d:0
    const push=(30-d)/2,k=Math.min(0,((a.u-b.u)*nx+(a.v-b.v)*ny)*.99)
    if(k < -45)emit("click",t,a)
    a.x+=nx*push;a.y+=ny*push;b.x-=nx*push;b.y-=ny*push
    a.u-=k*nx;a.v-=k*ny;b.u+=k*nx;b.v+=k*ny
   }
  }
  for(let i=B.length-1;i>=0;i--){
   const b=B[i]
   let out=false
   for(const [z,w,m] of [['x','u',625],['y','v',425]]){
    if(b[z]<15||b[z]>m){
     const impact=(b[z]<15?-1:1)*b[w]
     if(impact>900){out=true;break}
     if(impact>45)emit('rail',t,b)
     b[w]=(b[z]<15?1:-1)*Math.abs(b[w])*.95
     b[z]=Math.min(m,Math.max(15,b[z]))
    }
   }
   if(out||(b.x-320)**2+(b.y-220)**2<36**2){
    emit(out?"out":"hole",t,b)
    lost.push(b.c);sink(g,b.c);B.splice(i,1)
   }
  }
  if(t%6===5)frame()
  if(!B.some(b=>b.u||b.v)&&t>=6)break
 }
 for(const b of B)b.u=b.v=0
 frame();g.turn++
 return {g,frames,lost,events}
}
export function cpu(g){
 const r=Math.random,p=g.turn%4,others=g.balls.filter(b=>b.c!==p)
 let best=-Infinity,choice
 for(let i=0;i<12;i++){
  const b=others[Math.floor(r()*others.length)]
  let x=22+r()*596,y=22+r()*396,a=r()*6.28,s=300+r()*700
  if(b&&i<6){
   a=Math.atan2(220-b.y,320-b.x)+(r()-.5)*.36
   x=b.x-36*Math.cos(a);y=b.y-36*Math.sin(a)
   s=Math.sqrt(620*Math.hypot(220-b.y,320-b.x))+90+r()*120
  }
  const shot=[x,y,s*Math.cos(a),s*Math.sin(a)]
  try{
   const res=simulate(g,shot,false),score=res.g.score[p]+r()*.6
   if(score>best){best=score;choice=shot}
  }catch{}
 }
 if(choice)return choice
 for(let x=16;x<625;x+=32)for(let y=16;y<425;y+=32)
 if(g.balls.every(b=>Math.hypot(x-b.x,y-b.y)>=30))return [x,y,100,0]
}
