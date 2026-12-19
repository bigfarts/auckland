// CPU packet checks by default. With URL set, also exercise real WebTransport
// sessions against the running Vite viewer and its loopback server.
import assert from 'node:assert/strict'
import {endpoint,newRoom,invitation,shareWalk,encodePose,readPoses,validName} from '../src/auckland/walk-session.js'

const link={room:newRoom(),url:'https://meet.example.org:4433/walk'}
assert.match(link.room,/^[0-9a-f]{32}$/)
assert.notEqual(newRoom(),link.room)
const url=shareWalk('https://example.org/walk/?here=1,2,3,4',link)
assert.deepEqual(invitation(url),link)
assert(!url.split('#')[0].includes(link.room))
assert.deepEqual(invitation(url+'&pin=abcd'),link)
assert.equal(invitation('https://example.org/#walk=bad'),undefined)
assert.equal(endpoint('https://meet.example.org:4433'),link.url)
for(const target of ['http://meet.example.org','wss://example.org','data:,foo','https://you@foo.com/','https://abc/?x','https://abc/#abc','https://example.org/elsewhere']){
  assert(!endpoint(target))
}
assert(validName('Tāmaki Makaurau'))
for(const bad of ['too long'.repeat(5),'test\nx','\u202euser','<tag>',null])assert(!validName(bad))

const pose={x:-572.55659,alt:53.12,z:3091.2571,yaw:-1.84672,pitch:-.05418,mode:0}
const bytes=new Uint8Array(67),d=new DataView(bytes.buffer)
function write(id,seq,pos=pose,k=2){
  d.setUint32(k,id,true)
  bytes.set(encodePose(seq,pos),k+4)
}
const peers=new Map([[1,{}],[2,{}]]),seen=[]
function read(n=1){readPoses(bytes.subarray(2,2+n*32),peers,0,(id,p)=>seen.push([id,p]))}
write(1,0xffffffff);write(2,11,pose,34);read(2)
assert.deepEqual(seen.map(row=>row[0]),[1,2])
for(const [,p] of seen)for(const k of Object.keys(pose))assert(Math.abs(p[k]-pose[k])<.001,k)
write(1,0);read();read();write(1,0xffffffff);read()
assert.equal(seen.length,3)
for(const id of [0,3]){write(id,20);read()}
for(const p of [{...pose,alt:Infinity},{...pose,x:NaN},{...pose,mode:12},{...pose,z:1e6}]){
  write(2,19,p);read()
}
write(2,19);bytes[6]=66;read()
assert.equal(seen.length,3)
write(2,19);read()
assert.equal(seen.length,4)
console.log('Invitation isolation, pose packing, reordering, wraparound and invalid samples passed')

if(process.env.URL){
  const {chromium}=await import('playwright-core')
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{
    const page=await browser.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.addInitScript(()=>document.addEventListener('DOMContentLoaded',()=>{
      const icon=document.createElement('link')
      icon.rel='icon';icon.href='data:,';document.head.append(icon)
    }))
    await page.goto(new URL('package.json',process.env.URL).href)
    const result=await page.evaluate(async pose=>{
      window.WebSocket=class{constructor(){throw Error('Unexpected network transport')}}
      const {newRoom,localServer,walkConnection}=await import('./src/auckland/walk-session.js')
      const cfg=await localServer()
      if(!cfg)throw Error('Start the local server first')
      const wait=async condition=>{
        const end=performance.now()+10000
        while(!condition()){
          if(performance.now()>end)throw Error('Timed out waiting for '+condition)
          await new Promise(done=>setTimeout(done,25))
        }
      }
      const clients=[]
      const connect=(room,name)=>{
        const c={name,peers:[],received:[]}
        c.session=walkConnection({...cfg,room,name},{
          roster(self,peers){c.self=self;c.peers=peers},
          ended(reason){c.reason=reason},
          moved(id,p){c.received.push({id,p})}
        })
        clients.push(c)
        return c
      }
      try{
        const room=newRoom()
        const a=connect(room,'Tāmaki'),b=connect(room,'Rimu'),c=connect(newRoom(),'Other')
        await wait(()=>clients.every(p=>p.self||p.reason))
        if(clients.some(p=>!p.self))throw Error(JSON.stringify(clients.map(p=>p.reason)))
        await wait(()=>a.peers.length===1&&b.peers.length===1)
        const id=a.self.id
        const pulse=setInterval(()=>a.session.send(pose),70)
        try{await wait(()=>b.received.length>0)}finally{clearInterval(pulse)}
        a.session.leave()
        await wait(()=>b.peers.length===0)
        const group=[b,...Array.from({length:15},(_,i)=>connect(room,'Guest '+i))]
        await wait(()=>group.every(p=>p.peers.length===15))
        if(new Set(group.map(p=>p.self.colour)).size!==16)throw Error('Missing colour')
        const extra=connect(room,'Full')
        await wait(()=>extra.reason)
        const gone=group.pop()
        gone.session.leave()
        await wait(()=>group.every(p=>p.peers.length===14))
        const newGuest=connect(room,'Rākau')
        await wait(()=>newGuest.peers.length===15&&group.every(p=>p.peers.length===15))
        if(gone.self.id===newGuest.self.id)throw Error('Recycled ID')
        return [id,b.received[0],a.received.length,c.peers.length,c.received.length,extra.reason]
      }finally{
        for(const c of clients)c.session.leave()
      }
    },pose)
    assert.equal(result[0],result[1].id)
    assert(Math.abs(result[1].p.x-pose.x)<.001)
    assert.deepEqual(result.slice(2,5),[0,0,0])
    assert.match(result[5],/walk is full/)
    assert.deepEqual(errors,[])
    console.log('Chrome joined two WebTransport rooms, relayed motion, isolated strangers and checked full room rejection and re-entry')
  }finally{await browser.close()}
}
