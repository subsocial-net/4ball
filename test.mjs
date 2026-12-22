import assert from 'node:assert/strict'
import {fresh,sink,simulate,cpu,ranking} from './engine.mjs'
import {Arena} from './arena.mjs'
import {service} from './service.mjs'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
const settings=JSON.parse(readFileSync('settings.json','utf8'))
const {radius,exitSpeed}=settings.physics
const {minSpeed,maxSpeed,pullLength}=settings.input
let g=fresh()
sink(g,0);sink(g,0);sink(g,2);assert.deepEqual(g.score,[0,7,6,7])
assert.throws(()=>simulate(fresh(),[320,220,0,0]))
assert.throws(()=>simulate(fresh(),[200,450,0,300]))
let a=new Arena()
a.enter('a','sh',1);a.enter('b','sc',2);assert.equal(a.q.length,1)
a.enter('a','c');assert.equal(a.q.length,0)
assert(!a.active('b'))
for(const id of 'abc')a.enter(id,'sh')
a.enter('a','sc');assert.equal(a.q.length,3);assert(!a.active('a'))
a.enter('x','s',100);assert.equal(a.active('x').ready,100)
assert.deepEqual(a.active('x').ids.filter(Boolean),['x'])
a.enter('a','s');assert.deepEqual(a.active('a').ids.filter(Boolean),['a'])
assert.deepEqual(a.q.map(e=>e.id),['b','c'])
a.enter('a','s');assert.equal(a.rooms.length,2)
const trial=service(':memory:')
trial.comment('u','1','sc');assert(!trial.request('u').g)
trial.comment('u','2','sh');assert.equal(trial.request('u').wait,'sh')
trial.comment('u','3','s');assert.equal(trial.request('u').human.filter(Boolean).length,1)
trial.close()
const file=mkdtempSync(tmpdir()+'/sink-')+'/test.db'
let svc=service(file)
for(const id of 'abcd')svc.comment(id,id,'sh')
const watch=svc.request(null)
assert.equal(watch.seat,-1);assert(!watch.ids)
const players=[...'abcd'].sort((x,y)=>svc.request(x).seat-svc.request(y).seat)
assert.throws(()=>svc.request(players[1],{key:watch.key,turn:0,shot:[100,420,0,-300]}))
svc.request(players[0],{key:watch.key,turn:0,shot:[100,420,0,-300]})
assert.throws(()=>svc.request(players[0],{key:watch.key,turn:0,shot:[100,420,0,-300]}))
for(let i=1;i<=32;i++){
 const state=svc.request(players[0])
 svc.tick(state.ready+(state.g.turn===32?0:20000))
}
assert.equal(svc.request(players[0]).order.length,4)
svc.close()
let tx=[]
svc=service(file,async e=>{tx.push(e);return true})
await svc.flush();await svc.flush()
assert.deepEqual(tx.map(e=>e.amount),[10,5,2])
svc.close()
for(let i=0;i<30;i++){
 let g=fresh()
 while(g.turn<32){
  g=simulate(g,cpu(g),false).g;assert.equal(g.score.reduce((a,b)=>a+b),20)
 }
}
console.log('PASS')
import {power,throwFrom,flight,releaseHeight} from './engine.mjs'
assert.equal(throwFrom(200,200,0,0),null)
assert.equal(throwFrom(200,200,0,11),null)
assert(throwFrom(200,40,-70,0)[2]>0)
assert(power(12)<power(pullLength/2)&&power(pullLength/2)<power(pullLength))
assert.equal(power(12),minSpeed)
assert(Math.abs(power(pullLength+5)-maxSpeed)<1e-9)
assert(flight(minSpeed).elevation<flight(maxSpeed).elevation)
const weak=simulate(fresh(),[150,420,0,-minSpeed])
assert(weak.frames[0][0][3]>radius*2)
const impacts=weak.events.filter(e=>e.kind==='bounce')
assert(impacts.length>=2&&impacts[0].intensity>impacts[1].intensity)
const strong=simulate(fresh(),[150,420,0,-800])
assert(strong.events.find(e=>e.kind==='bounce').intensity>impacts[0].intensity)
assert(strong.frames.some(f=>f[0]?.[3]>releaseHeight))
const over=fresh()
over.balls.push({x:150,y:410,u:0,v:0,c:2})
const airborne=simulate(over,[150,420,0,-800])
assert.equal(airborne.events[0].kind,'bounce')
assert.equal(airborne.frames[4][0][1],410)
if(radius===15&&minSpeed===90&&maxSpeed===1100){
 const hole=simulate(fresh(),[320,420,0,-600])
 assert.equal(hole.events[0].kind,'hole')
 assert.deepEqual(hole.g.score,[2,6,6,6])
 const out=simulate(fresh(),[320,420,0,-1100])
 assert.equal(out.events[0].kind,'out')
 assert.deepEqual(out.g.score,hole.g.score)
}
assert.deepEqual(simulate(fresh(),[150,420,0,-800],false).g,strong.g)
console.log('PASS physics')
import {matches,repository} from './subsocial.mjs'
import {readFileSync} from 'node:fs'
assert(matches(repository))
assert(matches(repository+'/'))
for(const bad of [repository+'/tree/main',repository+'?x',repository+'#x',repository+'.evil','https://subsocial-net.github.io/4ball/','https://github.com.evil/subsocial-net/4ball','http://github.com/subsocial-net/4ball'])assert(!matches(bad))
const offline=JSON.parse(readFileSync('4ball.json','utf8')).html
assert(offline.includes("connect-src 'none'"))
assert(!/https?:|\bfetch\(|\bWebSocket\(/i.test(offline))
console.log('PASS offline')
import {compileSettings} from './settings.mjs'

const render=compileSettings(settings)
const source=path=>readFileSync(path,'utf8')
const compiled=render(source('engine.template'))
assert.equal(source('engine.mjs'),compiled,'Run node build.mjs')
const page=render(source('template')).replace('/*ENGINE*/',()=>compiled.replaceAll('export ',''))
assert.equal(source('index.html'),page)
assert.equal(source('docs/index.html'),page)
assert.equal(offline.replace(/<meta http-equiv="Content-Security-Policy"[^>]+>/,''),page)
assert(!page.includes('@@'))
for(const bad of [{extra:true},{physics:{...settings.physics,radius:-1}},
 {input:{...settings.input,pullLength:0}},
 {appearance:{...settings.appearance,colors:['</script>',...settings.appearance.colors.slice(1)]}}]){
 assert.throws(()=>compileSettings({...settings,...bad}))
}
const updated=structuredClone(settings)
updated.appearance.colors=['#f24133','#3333ff','#22ff22','#ffee00']
updated.physics.radius=14
const preview=compileSettings(updated)
assert(preview(source('template')).includes('#f24133'))
assert(preview(source('engine.template')).includes('x<14'))
console.log('PASS settings and distribution consistency')
const test=new Arena()
for(const id of 'abcd')test.enter(id,'sh',100)
const room=test.rooms[0],first=room.ids[0],target=[120,140,300,0]
test.target(first,room.key,0,target,101)
assert.throws(()=>test.target('viewer',room.key,0,target,101))
assert.throws(()=>test.throw(null,room.key,0,target,102))
assert.deepEqual(test.view('v',room.key,102).aim,target)
assert.equal(test.view('v',room.key,103).viewers,1)
assert.equal(test.view(null,room.key,104,'guest').viewers,2)
assert.equal(test.view(first,room.key,105).viewers,2)
assert(!test.view(first,room.key,1200).aim)
test.target(first,room.key,0,target,1201)
test.target(first,room.key,0,null,1202)
assert(!test.view('v',room.key,1203).aim)
assert.equal(test.view(first,room.key,6210).viewers,0)
test.tick(20099);assert.equal(room.g.turn,0)
test.tick(20100);assert.equal(room.g.turn,1);assert(room.last.auto)
assert.throws(()=>test.throw(first,room.key,0,target,20101))
assert.throws(()=>test.throw(room.ids[1],room.key,1,target,room.ready-1))
test.enter('solo','s',21000)
const switched=test.view('v',room.key,21001,null,true)
assert.notEqual(switched.key,room.key)
assert.equal(test.view(first,room.key,21002).viewers,0)
assert.equal(test.view('v',switched.key,21003,null,false,0).delta,true)
assert.equal(throwFrom(120,120,0,90)[2],-0)
assert(throwFrom(120,120,0,90)[3]<0)
assert(throwFrom(120,120,40,0)[2]<0)
assert.equal(Math.abs(throwFrom(120,120,40,0,400)[2]),maxSpeed)
console.log('PASS live and timeout')
