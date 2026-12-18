// Verify that the building and footpath workers choose the same threshold,
// and that a lobby survives in actual meshes on both sides of a LOD switch.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {profile} from '../src/auckland/architecture-elevation.js'
import {arcades} from '../src/auckland/architecture-arcades.js'
import {apartmentProfile} from '../src/auckland/architecture-apartment-plan.js'
import {lobbyEntries} from '../src/auckland/architecture-lobby-entry.js'
import {plateUV} from '../src/auckland/architecture-plate.js'
import {retailWalk} from '../src/auckland/architecture-walk.js'
import {commercial} from '../src/auckland/architecture-commercial.js'
import {roofColour} from '../src/auckland/homes.js'
import {hash} from '../src/auckland/world.js'
import {withSeed} from '../src/mesh.js'

const areas=[
  [2335,-8016],[-5771,6102],[3437,7509],[-8201,-6914],[1519,-189],[591,-381],
  [617,-349],[721,-469],[3018,7503],[1610,-1086],[1918,-730],[1365,1824],
  [936,-824],[1244,-606],[-3028,843],[-3912,3152],[6816,1300],[-8735,3406],
  [-9461,7253],[-8078,-6964],[12195,14436],[-65,-875.5],[-755.2,1143.1]
]
const {world,area}=district()
const seen=new Set(),entries=new Set(),styles=new Set()
const triangles=[0,0]
let marked=0,tagged=0,queries=0,shops=0,upper=0,tiers=0
for(const [x,z] of areas){
  area(x,z,396)
  for(const m of world.houses(x,z,188)){
    if(seen.has(m.id))continue
    seen.add(m.id)
    const p=apartmentProfile(m,profile(m))
    if(!p.suite)continue
    const outline=corners(m.r[1],m.s),lines=edges(outline),walk=retailWalk(m,world)
    const doors=lobbyEntries(world,m)
    assert(doors.length<=1,m.id)
    for(const level of [0,1]){
      const b=new District(world,m.x-59,m.z-59,118,level,1)
      const fronts=arcades(b,m,walk.lines||lines,p)
      const rows=[...fronts.values()]
      const primary=rows.filter(a=>a.lobby?.door)
      const top=p.suite.upper
      if(top){
        if(!level)upper++
        primary.push(top.a)
      }
      assert.equal(primary.length,doors.length,m.id)
      for(const a of rows)for(const {label:q} of a.units){
        if(!q||!q.k||q.name===p.title)continue
        assert(!a.lobby,m.id+' replaced '+q.name)
        if(!level)shops++
      }
      queries++
      if(!primary.length)continue
      const {lobby}=primary[0],{door:d}=lobby
      for(const k of ['x','z','nx','nz','w','t','grade','slope']){
        assert(Number.isFinite(d[k]),k)
        assert.equal(d[k],doors[0][k],m.id+' '+k)
      }
      assert(d.w>=1.1&&Math.abs(d.t)+d.w*.5<d.e.w*.5,m.id)
      assert(d.slope<=.293&&(top||d.grade+2.41<=(m.r[2]+m.r[3])*.1),m.id)
      entries.add(m.id)
      styles.add(p.suite.style)
      withSeed(hash(m.x,m.z,m.id),()=>commercial(b,m,outline,lines,m.r[2]*.1,null,roofColour(m.r[5])))
      const {parts,labels}=b.finish()
      if(!level)for(const {a,grade} of p.suite.tenants||[]){
        for(const {label} of a.units){
          if(!label)continue
          const names=labels.filter(r=>r[0]===label.name)
          assert(names.length,m.id+' missing '+label.name)
          for(const row of names)assert(row[2]>grade,m.id+' buried '+label.name)
          tiers++
        }
      }
      const before=tagged
      let closer=0,vertices=0
      for(const part of parts){
        for(const v of [part.p,part.n,part.c,part.u])assert(v.every(Number.isFinite),m.id+' '+part.id)
        triangles[level]+=part.i.length/3
        if(part.id!=='balustrade')continue
        for(let i=0,j=0;i<part.p.length;i+=3,j+=2){
          if(part.u[j]!==plateUV[0]||part.u[j+1]!==plateUV[1])continue
          const a=part.p[i]+b.ox-d.x,c=part.p[i+2]+b.oz-d.z
          const along=a*d.nz-c*d.nx,depth=a*d.nx+c*d.nz
          const rise=part.p[i+1]-(d.grade+.149)
          if(Math.abs(along)>d.w*.5+.01||Math.abs(depth)>.132)continue
          if(rise<.07&&rise>=0)closer++
          if(rise>2.039)vertices++
          tagged++
        }
      }
      assert(tagged>before&&closer>=2&&vertices>=2,m.id+' missing glass door')
      if(!level&&lobby.number)marked++
    }
  }
}
assert(upper>0&&tiers>=2&&entries.size>=68&&styles.size>=7&&shops>0)
for(const id of [3919916,3919944,3919984,3922341,-1002166259])assert(entries.has(id),id)
console.log({entries:entries.size,styles:styles.size,upper,tiers,marked,shops,queries,tagged,triangles})
