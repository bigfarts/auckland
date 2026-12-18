import * as T from '../../vendor/three/three.module.js'
import {Build} from '../mesh.js'
import {gateState} from './streetscape-gate-clock.js'
import {mountYard,walkGates} from './streetscape-gate-motion.js'

const lens=new T.MeshBasicMaterial({color:new T.Color(6.82,.022,.004)})
const open=-.154,red=0xaf2f23,white=0xf3f1e6
function blade(group,mat,length){
  const node=new T.Group()
  node.name='Half barrier'
  group.add(node)
  node.position.set(.255,.951,-.424)
  node.rotation.z=open
  const b=new Build(node,mat)
  const n=Math.max(7,Math.round(length/.431)),d=length/n
  b.box(0,-.187,0,.146,.376,.096,white)
  for(let i=0;i<n;i++){
    const a=d*i
    b.box(0,a+d*.115,0,.145,d*.232,.096,white)
    b.box(0,a+d*.5,0,.146,d*.541,.096,red)
    b.box(0,a+d*.885,0,.145,d*.232,.096,white)
    b.box(0,a+d*.5,.052,.057,.054,.012,0xd75643)
  }
  b.box(0,-.213,-.082,.283,.328,.178,0x454945)
  b.flush('Rail barrier')
  return node
}
function lenses(group){
  return [-1,1].map(side=>{
    const bulb=new T.Mesh(new T.CircleGeometry(.111,18),lens)
    bulb.position.set(.421*side,1.832,.281)
    bulb.name='Rail warning light'
    bulb.visible=false
    group.add(bulb)
    return bulb
  })
}
function create(region,row){
  const {x,z,y,tx,tz,half,slope,lo,hi,reach}=row
  const key=x+':'+z
  const width=half-.272
  const south=lo+Math.min(slope*width,0)-3.426
  const north=hi+Math.max(-slope*width,0)+3.426
  const sites=region.crossings??=new Map()
  const gate={x,z,y,key,tx,tz,nx:tz,nz:-tx,lo,hi,slope,half,reach,north,south,oneWay:row.oneWay,units:[],down:0}
  sites.set(key,gate)
  return gate
}
export function mountGates(region,group,data){
  mountYard(region,group,data)
  const batch=new Map()
  for(const row of data.decor){
    if(row.kind!=='railCrossing')continue
    const key=row.x+':'+row.z
    if(!batch.has(key))batch.set(key,create(region,row))
    const p=batch.get(key)
    const node=new T.Group()
    node.position.set(row.a-data.x,row.height,row.c-data.z)
    node.rotation.y=row.yaw
    group.add(node)
    const arm=row.length?blade(node,region.mat,row.length):null
    if(arm){
      if(row.dir>0)p.south=Math.min(p.south,row.u-1.185)
      else p.north=Math.max(p.north,row.u+1.185)
    }
    p.units.push({arm,lights:lenses(node)})
  }
  if(batch.size)group.addEventListener('removed',()=>{
    for(const [key,gate] of batch)if(region.crossings.get(key)===gate)region.crossings.delete(key)
  })
}
export function gateFrame(region,dt){
  if(region)region.gatesMoving=walkGates(region,dt)
  if(!region?.crossings?.size)return
  const active=[]
  for(const p of region.crossings.values()){
    const train=region.trains?.approach?.(p.x,p.z,36)
    gateState(p,train,dt)
    if(p.warning)active.push(p)
    for(const {arm,lights} of p.units){
      if(arm)arm.rotation.z=p.angle
      lights[0].visible=p.flash===0
      lights[1].visible=p.flash===1
    }
  }
  return active
}
