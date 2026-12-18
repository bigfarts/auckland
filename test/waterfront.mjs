import {strict as assert} from 'node:assert'
import {district} from './district.mjs'
import {within} from '../src/auckland/world.js'
import {deckIndex} from '../src/auckland/quay-access.js'
import {buildPier} from '../src/auckland/quays.js'
import {channel} from '../src/auckland/quay-profile.js'
import {plazaOutline,plazaBeds,soundings,grating,kupenga,westPoint,west} from '../src/auckland/quay-plaza.js'
import {plazaDeck,westDeck,plazaBlocked,highFace,lowFace} from '../src/auckland/quay-terraces.js'

// Walking and rendering use one set of ring and cutout coordinates.
// The deck is independently surveyed. Underneath it the original wall
// must still separate land from the bare harbour bed.
const {world,area}=district()
area(1468,-1516,188)
const decks=[plazaDeck(),westDeck()],height=deckIndex(decks)
const round=t=>Math.round(10000*t)/10000
const exposed=[...highFace(),...lowFace()]
let areaM2=0,steepest=0
for(const [a,b,c] of exposed){
  const dx=b[0]-a[0],dz=b[2]-a[2],u=c[0]-a[0],v=c[2]-a[2]
  const p=b[1]-a[1],q=c[1]-a[1],det=dx*v-dz*u
  assert.ok(det<0)
  areaM2-=det*.5
  steepest=Math.max(steepest,Math.hypot(p*v-q*dz,q*dx-p*u)/-det)
}
assert.ok(areaM2>1300&&areaM2<1340&&steepest<.101)
let samples=0,soil=0,grate=0,net=0,holes=0
for(let a=0;a<642;a++)for(let b=0;b<382;b++){
  const x=1429.021+a*.125,z=-1537.017+b*.125
  if(!within(plazaOutline,x,z))continue
  const y=height(x,z)
  if(soundings.some(p=>within(p,x,z))){
    assert.ok(y===null&&plazaBlocked(x,z))
    holes++
  }else if(plazaBeds.some(p=>within(p,x,z))){
    assert.ok(y===null&&plazaBlocked(x,z))
    soil++
  }else{
    assert.ok(y>=2.5&&y<3.36,'no surface at '+[x,z])
    if(within(grating,x,z))grate++
    if(within(kupenga,x,z)){
      assert.ok(y<3.01)
      net++
    }
  }
  if(channel(x,z))assert.ok(world.terrain(x,z)<-.1)
  samples++
}
assert.ok(soil>12000&&net>1410&&holes>2600&&grate>330)
assert.ok(channel(...westPoint(.4,4)))
assert.equal(height(...westPoint(.4,4)),null)
assert.equal(height(...westPoint(.4,2)),west.y)
assert.ok(plazaBlocked(...westPoint(.8,west.gate)))
assert.ok(plazaBlocked(1495.45,-1497.3))
assert.equal(height(1458,-1529),2.86)
assert.ok(!plazaBlocked(1458,-1529))

// Walk from the street down the steps, along the western level entry,
// over the suspended net and across the ticket office seam to the terminal.
const paths=[
  [[1455.9,-1504.8],[1457.75,-1510],[1459.9,-1516.4],[1460.1,-1521.6],[1458.3,-1526.8],[1462.3,-1531.75]],
  [[1430.5,-1513.4],[1432.1,-1518.9],[1433.7,-1521.65],[1438.65,-1523.8],[1445.35,-1522.6],[1450.5,-1523.3],[1456.2,-1527.7]],
  [[1441.65,-1523.5],[1442,-1517],[1444.3,-1514.15]],
  [[1482,-1496],[1482.7,-1505],[1485.85,-1511.55],[1491.25,-1514.1],[1502.3,-1514.1],[1512.5,-1514.75]],
  [[1463.72,-1510.9],[1465,-1512],[1472.7,-1512],[1476.97,-1518.3],[1477.85,-1520.9],[1478.8,-1526.5],[1481.3,-1529],[1486.2,-1525],[1495.65,-1519.3]],
  [[1429.98,-1523.7],[1430.67,-1525.44],[1431.63,-1528.61]]
]
const maxRise=[]
for(const [index,path] of paths.entries()){
  let last,worst=0
  for(let j=1;j<path.length;j++){
    const [x,z]=path[j-1],[u,v]=path[j],count=Math.ceil(Math.hypot(x-u,z-v)/.055)
    for(let k=0;k<=count;k++){
      const a=x+(u-x)*k/count,b=z+(v-z)*k/count
      assert.ok(!plazaBlocked(a,b),'unexpected guard at '+[a,b])
      const y=height(a,b)??world.terrain(a,b)+.132
      if(last!==undefined)worst=Math.max(worst,Math.abs(last-y))
      last=y
      assert.ok(y>2.5&&y<3.4)
    }
  }
  maxRise.push(round(worst))
  assert.ok(worst<([.166,.034,.282,.042,.008,.04][index]),'rise on path '+[index,worst])
}

const triangles=[]
for(const level of [1,0]){
  const {parts}=buildPier({x:1200,z:-1600,level,decks,
    marks:[],walls:[],cranes:[],cargo:[],lights:[],ships:[]})
  if(level)for(const id of ['shelf','collar','boards'])assert.ok(parts.find(p=>p.id===id))
  for(const {p,u,n,i} of parts){
    assert.ok(p.every(Number.isFinite)&&u.every(Number.isFinite)&&i.length%3===0)
    assert.ok(i.every(j=>j*3<p.length))
    assert.equal(n.length,p.length)
    for(let j=0;j<n.length;j+=3)assert.ok(n[j]||n[j+1]||n[j+2])
  }
  triangles.push(parts.reduce((t,p)=>t+p.i.length/3,0))
}
console.log({samples,net,holes,soil,grate,areaM2:round(areaM2),steepest:round(steepest),maxRise,triangles})

