import assert from 'node:assert/strict'
import {fresh,sink,simulate,cpu,ranking} from './engine.mjs'
import {Arena} from './arena.mjs'
import {service} from './service.mjs'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
let g=fresh()
sink(g,0);sink(g,0);sink(g,2);assert.deepEqual(g.score,[0,7,6,7])
assert.deepEqual(simulate(fresh(),[320,220,0,0]).g.score,[2,6,6,6])
for(const shot of [[20,60,-300,0],[620,60,300,0],[60,20,0,-300],[60,420,0,300]]){
 const b=simulate(fresh(),shot).g.balls[0];assert(b.x>30&&b.x<610&&b.y>30&&b.y<410)
}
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
assert.throws(()=>svc.request(players[1],{key:watch.key,turn:0,shot:[50,50,0,0]}))
svc.request(players[0],{key:watch.key,turn:0,shot:[50,50,0,0]})
assert.throws(()=>svc.request(players[0],{key:watch.key,turn:0,shot:[50,50,0,0]}))
for(let i=1;i<=20;i++)svc.tick(Date.now()+i*30000)
svc.close()
let tx=[]
svc=service(file,async e=>{tx.push(e);return true})
await svc.flush();await svc.flush()
assert.deepEqual(tx.map(e=>e.amount),[10,5,2])
svc.close()
for(let i=0;i<30;i++){
 let g=fresh()
 while(g.turn<20){
  g=simulate(g,cpu(g),false).g;assert.equal(g.score.reduce((a,b)=>a+b),20)
 }
}
console.log('PASS')
import {power} from './engine.mjs'
assert(power(50)>power(450)&&power(450)>power(1100))
assert.equal(power(1500),90)
for(const [x,y,u,v] of [[20,120,-1080,0],[620,120,1080,0],[140,20,0,-1080],[140,420,0,1080]]){
 const r=simulate(fresh(),[x,y,u,v])
 assert.deepEqual(r.g.score,[2,6,6,6])
 assert.equal(r.events[0].kind,'out')
}
let victim=fresh()
victim.balls.push({x:550,y:110,u:0,v:0,c:1})
const hit=simulate(victim,[515,110,1100,0])
assert.deepEqual(hit.g.score,[6,4,5,5])
assert(hit.events.some(e=>e.kind==='out'))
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
const settings=JSON.parse(readFileSync('settings.json','utf8'))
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
 {input:{...settings.input,holdMs:0}},
 {appearance:{...settings.appearance,colors:['</script>',...settings.appearance.colors.slice(1)]}}]){
 assert.throws(()=>compileSettings({...settings,...bad}))
}
const updated=structuredClone(settings)
updated.appearance.colors[0]='#f24133'
updated.physics.radius=14
const preview=compileSettings(updated)
assert(preview(source('template')).includes('#f24133'))
assert(preview(source('engine.template')).includes('x<14'))
console.log('PASS settings and distribution consistency')
