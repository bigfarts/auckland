// The walk heights and rendered deck vertices use independent paths.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {decodeDeck,deckIndex} from '../src/auckland/quay-access.js'
import {buildPier} from '../src/auckland/quays.js'
import {shedLandings} from '../src/auckland/coastal-boatshed-piers.js'
import {boathouses} from '../src/auckland/coastal-boatshed-data.js'
import {replacedSeaWall} from '../src/auckland/coastal-tamaki-sites.js'

const source=readFileSync(new URL('../Auckland-data/docks.js',import.meta.url),'utf8')
const data=JSON.parse(gunzipSync(Buffer.from(source.split('"')[3],'base64')))
const decks=data.decks.map(decodeDeck).filter(m=>!replacedSeaWall(m))
const all=shedLandings(decks),plans=all.filter(m=>m.shed)
assert.equal(plans.length,28)
assert.equal(all.length,decks.length-5+plans.length)
assert.equal(shedLandings(all),all)
assert(!all.some(m=>m.id===1078358821))
for(const id of [1078358822,1078358825,1078358830,1078358838,1078358823,1078358824,1078358831,1078358833,1078358837])
  assert.equal(all.filter(m=>m.id===id&&m.shed).length,1)
for(const id of [1078358821,1078358822,1078358825,1078358830,1078358838]){
  const stale=decks.map(m=>m.id===id?{...m,ring:[m.ring[0]+.1,...m.ring.slice(1)]}:m)
  assert.equal(shedLandings(stale),stale)
}
const extra=[...decks,{...plans[0],id:-734}]
assert.equal(shedLandings(extra),extra)

const at=deckIndex(all),stats={decks:plans.length,walk:0,wet:0,triangles:[0,0]}
function separate(a,b){
  for(const p of [a,b])for(let k=0;k<p.length;k+=2){
    const dx=p[k]-p[(k+2)%p.length],dz=p[k+1]-p[(k+3)%p.length]
    const dots=q=>Array.from({length:q.length/2},(_,i)=>q[2*i]*dz-q[2*i+1]*dx)
    const u=dots(a),v=dots(b)
    if(Math.max(...u)<Math.min(...v)+.00001||Math.max(...v)<Math.min(...u)+.00001)return true
  }
  return false
}

const origin=[4800,-400]
for(const [i,m] of plans.entries()){
  for(const [,,,r] of boathouses){
    const ring=r[1].map((v,j)=>v*.1+(j%2?-1200:4800))
    assert(separate(m.ring,ring),'Access through wall on '+r[0])
  }
  for(const other of plans.slice(0,i))assert(separate(m.ring,other.ring),'Pier crossing')
  const tile={x:origin[0],z:origin[1],decks:[m],walls:[],marks:[],cranes:[],lights:[],cargo:[],ships:[]}
  for(const level of [1,0]){
    const {parts}=buildPier({...tile,level})
    assert(parts.length>0)
    for(const part of parts){
      assert(part.p.every(Number.isFinite)&&part.u.every(Number.isFinite))
      assert(part.i.every(k=>k<part.p.length/3))
      stats.triangles[level]+=part.i.length/3
    }
    if(!level)continue
    const deck=parts.find(q=>['boards','shelf','landing'].includes(q.id))
    const v=deck.p
    assert(v.length===12&&deck.n[1]>70)
    for(let d=1;d<97;d++)for(const width of [.07,.5,.93]){
      const [x,y,z]=[0,1,2].map(k=>v[k]+(v[k+3]-v[k])*d/97+(v[k+9]-v[k])*width)
      const h=at(x+origin[0],z+origin[1])
      if(y<.271){
        assert.equal(h,null)
        stats.wet++
      }else{
        assert(h!=null&&Math.abs(h-y)<.00005,'Detached floor on '+m.id)
        stats.walk++
      }
    }
  }
}
assert.equal(stats.walk,6975)
assert.equal(stats.wet,1089)
assert(stats.triangles[1]<4800&&stats.triangles[0]<9500)
console.log(stats)
