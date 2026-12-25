import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla} from '../src/auckland/archive.js'
import {blocks} from '../src/auckland/outlook-build.js'
import {cityHeights} from '../src/auckland/architecture-canyon.js'
import {homes} from '../src/auckland/homes.js'
import {achillesPlan,applyAchilles,commerce,customs,point} from '../src/auckland/architecture-achilles-plan.js'
import {achillesHouse} from '../src/auckland/architecture-achilles.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'

const {world,area}=district()
area(1640,-1227,224)
const id=3972880
const m=[...world.houses(1640,-1227,33,true)].find(m=>m.id===id)
const path=new URL('../Auckland-data/skyline.js',import.meta.url)
const raw=gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
const sky=JSON.parse(raw.toString()).skyline.find(([i,j])=>i===1&&j===-2)
const row=sky[2].find(t=>t[0]===id)
assert(achillesPlan(row)&&achillesPlan(m.r))
assert.equal(structureStamp(row),2975362672)
assert.equal(structureStamp(m.r),4178620707)
assert.deepEqual(m.r.slice(2,5),[35,225,247])
for(const r of [row,m.r]){
  for(const modify of [s=>s[0]++,s=>s[1][0]++,s=>s[2]++,s=>s[4]++,
    s=>s[7]++,s=>s[11]=[[1,2,3,4,5,6]],s=>s.push('new field')]){
    const s=structuredClone(r)
    modify(s)
    const list=[s]
    applyAchilles(list)
    assert.equal(list[0],s)
    assert(!achillesHouse(null,{r:s}))
  }
}
const rows=[row]
applyAchilles(rows)
assert.deepEqual(rows[0][1],m.r[1])
assert.equal(row[4],640)
const city=blocks([[1,-2,[row]]])
const {index,position,owner}=city
assert.deepEqual(position,blocks([[1,-2,[m.r]]]).position)
assert(index.every(i=>i<position.length/3))
assert(owner.every((v,i)=>v===(i%2?-21:27)))
assert.equal(cityHeights(city).reduce((a,b)=>Math.max(a,b),0),28)

// Both ends of the three hips, two plant housings and the crown over
// each street must survive every mesh simplification and streaming handoff.
const peaks=[[5.157,4.31,27.166],[5.742,27.323,27.129],[12.986,4.23,27.164],
  [13.308,27.222,27.191],[21.499,4.591,27.554],[21.755,21.859,27.573],
  [16.464,6.743,28.169],[20.433,12.227,28.204],
  [...customs.at(-11.7915,.221),26.726],[...commerce.at(13.66,.221),26.744]]
function verify(parts,ox,oz){
  for(const [u,v,h] of peaks){
    const [x,z]=point(u,v)
    const found=parts.some(({p})=>{
      for(let i=0;i<p.length;i+=3){
        if(Math.abs(p[i]+ox-x)<.001&&Math.abs(p[i+1]-h)<.001&&Math.abs(p[i+2]+oz-z)<.001)return true
      }
    })
    assert(found,'Missing measured vertex '+[u,v,h])
  }
}
verify([{p:position}],0,0)
const triangles=[]
for(const level of [0,1,2]){
  const b=new District(world,1620,-1260,60,level,1)
  assert(achillesHouse(b,m))
  const {parts,labels}=b.finish()
  let sashes=0,count=0
  for(const {p,u,i,n,id} of parts){
    assert(p.every(Number.isFinite)&&u.every(Number.isFinite))
    assert(i.every(t=>t<p.length/3))
    for(let k=0;k<p.length;k+=3){
      assert(Math.hypot(n[k],n[k+1],n[k+2])>=124)
      assert(p[k+1]<28.21)
    }
    if(id==='urbanGlass')for(let k=0;k<u.length;k+=2)if(u[k]>=1024&&u[k]<1057)sashes++
    count+=i.length/3
  }
  assert.equal(sashes,4*5*(7+8))
  verify(parts,1620,-1260)
  if(level===0){
    const texts=labels.map(l=>l[0])
    assert(texts.includes('8')&&texts.includes('ACHILLES HOUSE'))
    assert(!texts.some(t=>/Kebabs|Maison| -/.test(t)))
  }
  triangles.push(count)
}
triangles.push(index.length/3)
assert(triangles.every((n,i)=>n<[21500,8900,2600,900][i]))
const batch=new District(world,1620,-1260,60,0,1)
homes(batch)
assert.equal(batch.finish().labels.filter(l=>l[0]==='ACHILLES HOUSE').length,1)

// The covered footpaths meet without a wall, step or post across the
// corner. Approach the grille in both directions, stop at the actual door.
const walker=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
  gardenSteps:{at(){return -Infinity}}
})
let samples=0,rise=0
function walk(path){
  for(const line of [path,path.slice().reverse()]){
    let last=null
    for(let k=1;k<line.length;k++){
      const [u,v]=line[k-1],[a,c]=line[k]
      const count=Math.ceil(Math.hypot(a-u,c-v)*20)
      for(let j=0;j<=count;j++){
        const p=u+j*(a-u)/count,q=v+j*(c-v)/count
        const [x,z]=toVilla(...point(p,q))
        const h=walker.floor(x,z,last)
        assert(Number.isFinite(h)&&!walker.blocked(x,z,last),'Blocked at '+[p,q,h])
        if(last!=null)rise=Math.max(rise,Math.abs(h-last))
        last=h
        samples++
      }
    }
  }
}
for(const d of [.61,1.2,1.8]){
  walk([customs.at(-24.76,d),customs.at(0,d),commerce.at(0,d),commerce.at(30.7,d)])
}
for(const offset of [-.49,0,.49])walk([commerce.at(14.206+offset,2.39),commerce.at(14.206+offset,0)])
for(const pt of [commerce.at(14.2,-.43),commerce.at(12.93,0),commerce.at(15.56,0),
  commerce.at(7.4,-.51),customs.at(-18.27,-.49),[8.4,29.45]]){
  const [x,z]=toVilla(...point(...pt))
  assert(walker.blocked(x,z),'Open wall at '+pt)
}
assert(rise<.16,'Largest rise '+rise)
console.log('Achilles House',{triangles,samples,rise})
