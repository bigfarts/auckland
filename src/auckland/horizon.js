import * as T from '../../vendor/three/three.module.js'
import {landCoverage} from './ridge-mesh.js'
import {distantApron} from './quay-profile.js'
import {hillRanges} from './mesh-ranges.js'
import {ReliefWorker} from './workers.js'
import {payload,home,toVilla} from './archive.js'
import {Outlook} from './outlook.js'
import {CanopyDistance} from './vegetation-distance.js'
import {OrthoPages} from './orthomap.js'
import {sunDir} from '../materials.js'

function carriageway(layer,material){
  const g=new T.BufferGeometry()
  g.setIndex(new T.BufferAttribute(layer.index,1))
  g.setAttribute('position',new T.BufferAttribute(layer.points,3))
  g.setAttribute('uv',new T.BufferAttribute(layer.uv,2))
  g.setAttribute('section',new T.BufferAttribute(layer.profile,3))
  g.setAttribute('owner',new T.BufferAttribute(layer.owners,2))
  g.boundingSphere=new T.Sphere(new T.Vector3().fromArray(layer.bounds),layer.bounds[3])
  return new T.Mesh(g,material)
}

const decoder=new Map()
function indices(n,sets=1,stride=1){
  const id=n+'_'+sets+'_'+stride
  if(decoder.has(id))return decoder.get(id)
  const a=[]
  for(let m=0;m<sets;m++)for(let z=0;z<n-1;z+=stride)for(let x=0;x<n-1;x+=stride){
    const i=m*n*n+z*n+x
    a.push(i,i+stride*n,i+stride,i+stride*n,i+(n+1)*stride,i+stride)
  }
  const index=new T.Uint16BufferAttribute(a,1)
  decoder.set(id,index)
  return index
}
function landscape(d,material){
  const g=new T.BufferGeometry()
  g.setIndex(indices(d.n,d.sets))
  if(d.lower)g.setAttribute('lower',new T.BufferAttribute(d.lower,1))
  if(d.n===101)g.setAttribute('parent',new T.BufferAttribute(d.parent,2))
  g.setAttribute('position',new T.BufferAttribute(d.position,3))
  g.setAttribute('aerial',new T.BufferAttribute(d.colour,4,true))
  g.boundingSphere=new T.Sphere(new T.Vector3().fromArray(d.bounds),d.bounds[3])
  return new T.Mesh(g,material)
}
function massing(d,material,s){
  const g=new T.InstancedBufferGeometry()
  const positions=[],normal=[],uv=[],index=[]
  for(let i=0;i<4;i++){
    const a=i*Math.PI*.5,c=Math.round(Math.cos(a)),z=Math.round(Math.sin(a))
    const f=(u,h)=>[c*u+.5*z,h,.5*c-z*u]
    const wall=[f(-.5,0),f(.5,0),f(.5,1),f(-.5,1)]
    for(let roof=0;roof<=1;roof++){
      const j=positions.length/3
      for(const point of wall){
        const [x,y,u]=point
        positions.push(x,y+roof,u)
        normal.push(z,roof,c)
      }
      uv.push(0,0,1,0,1,1,0,1)
      index.push(j,j+1,j+2,j,j+2,j+3)
    }
  }
  // A zero-pitch roof spans all the way to the ridge. On an exactly
  // square footprint each pair of triangles closes at a common apex.
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('centre',new T.InstancedBufferAttribute(d.origin,4))
  g.setAttribute('dimensions',new T.InstancedBufferAttribute(d.dims,4))
  g.setAttribute('coating',new T.InstancedBufferAttribute(d.rgb,4,true))
  g.instanceCount=d.dims.length/4
  const mesh=new T.Mesh(g,material)
  if(!s)mesh.frustumCulled=false
  else g.boundingSphere=new T.Sphere(new T.Vector3(s.x,124,s.z),1033)
  return mesh
}

function materials(pivot,weather){
  const set={}
  const uniforms={...weather,pivot:{value:pivot},sunlight:{value:sunDir}}
  for(const wide of [true,false]){
    const defines=wide?{WIDE:1}:{}
    const code=wide?'outer':'inner'
    set[code]={
      road:new T.ShaderMaterial({wgslProgram:'horizon/road',uniforms,side:T.DoubleSide}),
      ground:new T.ShaderMaterial({wgslProgram:'horizon/ground',defines,uniforms}),
      towers:new T.ShaderMaterial({wgslProgram:'horizon/towers',defines,uniforms,side:T.DoubleSide})
    }
  }
  set.hills=new T.ShaderMaterial({wgslProgram:'horizon/hills',defines:{HILLS:1},uniforms})
  return set
}

function free(object){
  object.removeFromParent()
  object.traverse(n=>{
    if(n.isMesh){
      if(n.geometry.attributes.aerial){
        n.geometry.setIndex(null)
        if(n.material.uniforms.aerialImage)n.material.dispose()
      }
      n.geometry.dispose()
    }
  })
}

export function reliefRadius(quality,opts){
  return opts.get('reliefDistance')==='0'?0:[435,734,984][quality]
}

export class Horizon{
  constructor(view,initial,roads,archive,quality,opts){
    this.ortho=new OrthoPages(archive,quality,()=>{this.change=true},opts)
    this.view=view
    const worker=this.worker=new ReliefWorker()
    worker.postMessage({id:'freeways',raw:roads})
    this.pending=new Map()
    this.near=new Map()
    this.wide=new Map()
    this.hills=new Map()
    this.hillLimit=opts.get('hills')==='0'?0:[9310,12400,14850][quality]
    this.formDetail=[1875,2210,3170][quality]
    this.hillPages=landCoverage()
    this.groups=new Map()
    this.root=new T.Group()
    this.root.name='Auckland horizon'
    const [x,z]=toVilla(0,0)
    this.root.position.set(x,-home.alt,z)
    this.root.rotation.y=-home.angle
    this.x=this.z=1e6
    this.change=false
    this.pivot=new T.Vector2()
    this.outlook=new Outlook(this,quality,opts)
    this.mat=materials(this.pivot,view.weather)
    this.ridge=reliefRadius(quality,opts)
    const ol=this.outlook
    if(ol.trees)this.forests=new CanopyDistance(ol,quality,()=>{this.change=true;this.scale()})
    const {w,h,coverage}=distantApron()
    const coast=new T.DataTexture(coverage,w,h,T.RedFormat)
    coast.magFilter=coast.minFilter=T.LinearFilter
    coast.needsUpdate=true
    Object.assign(this.mat.inner.ground.uniforms,ol.sun.uniforms,{
      coastMask:{value:coast},
      groundCoverage:{value:landCoverage()},
      hillPages:{value:this.hillPages},
      formDetail:{value:this.formDetail},
      hillLimit:{value:this.hillLimit},
      ridgeRadius:{value:this.ridge},
      fullSkyline:ol.enabled,
      forestRadius:{value:ol.worker&&ol.trees?ol.sight:438}
    })
    view.scene.add(this.root)
    worker.onerror=e=>{
      console.error('Horizon',e.message)
      for(const {reject} of this.pending.values())reject(Error(e.message))
      this.pending.clear()
    }
    worker.onmessage=({data})=>{
      const {id,layers,error}=data
      if(!this.pending.has(id))return
      const {resolve,reject}=this.pending.get(id)
      this.pending.delete(id)
      if(error){reject(Error(error));return}
      if(id.startsWith('hills/')){
        const key=id.slice(6),ref=this.wide.get(key)
        const tile=layers[0].ground
        const mesh=landscape(tile,this.mat.hills)
        if(tile.ranges)hillRanges(mesh,tile.ranges,this.pivot,this.hillLimit)
        mesh.name='Auckland ridgelines '+key
        this.hills.set(key,mesh)
        this.root.add(mesh)
        this.hillPage(ref,true)
        this.scale()
        this.change=true
        resolve()
        return
      }
      const far=id==='distant'
      const mat=far?this.mat.outer:this.mat.inner
      const group=new T.Group()
      group.name=far?'Regional terrain':'Landform '+id
      const index=far?this.wide:this.near
      for(const layer of layers){
        if(layer.name==='landmarks'){
          if(layer.lots){
            this.coarseSky=massing(layer.lots,mat.towers)
            group.add(this.coarseSky)
          }
          continue
        }
        const [i,j]=far?layer.name.split('_').map(Number):[layer.i,layer.j]
        const size=far?4800:1200
        const key=i+'_'+j
        const x=(i+.5)*size,z=(j+.5)*size
        const material=far?mat.ground:new T.ShaderMaterial({
          wgslProgram:'horizon/ground',
          uniforms:{...mat.ground.uniforms,...this.ortho.page(i,j).uniforms,photoRadius:{value:this.ortho.reach}}
        })
        const terrain=landscape(layer.ground,material)
        const town=layer.lots?massing(layer.lots,mat.towers,{x,z}):null
        group.add(terrain)
        if(town)group.add(town)
        const road=layer.express?carriageway(layer.express,mat.road):null
        if(road)group.add(road)
        index.set(key,{x,z,terrain,town,id,road})
      }
      if(!far)this.groups.set(id,group)
      this.root.add(group)
      this.scale()
      this.change=true
      resolve()
    }
    this.coarse=this.load('distant',initial)
  }
  hillPage(ref,active){
    const i=Math.floor(ref.x/4800),j=Math.floor(ref.z/4800)
    this.hillPages.image.data[(i&31)+(j&31)*32]=active?255:0
    this.hillPages.needsUpdate=true
  }
  load(id,source){
    if(this.groups.has(id))return Promise.resolve()
    const job=this.pending.get(id)
    if(job)return job.promise
    let resolve,reject
    const promise=new Promise((a,b)=>{resolve=a;reject=b})
    this.pending.set(id,{promise,resolve,reject})
    ;(source||payload(id.startsWith('hills/')?id:'landform/'+id)).then(raw=>{
      this.worker.postMessage({id,raw},[raw.buffer])
    }).catch(error=>{
      this.pending.delete(id)
      reject(error)
    })
    return promise
  }
  scale(){
    const x=this.pivot.x,z=this.pivot.y
    for(const layer of this.wide.values()){
      const d=Math.hypot(x-layer.x,z-layer.z)
      layer.terrain.visible=d<23400
      this.forests?.update(layer.terrain,d,true)
    }
    if(this.coarseSky)this.coarseSky.visible=!this.outlook.enabled.value
    for(const [key,mesh] of this.hills){
      const layer=this.wide.get(key),d=Math.hypot(x-layer.x,z-layer.z)
      mesh.visible=d<this.hillLimit+3410&&d>2250
    }
    for(const [key,{x:u,z:v,terrain,town,road,id}] of this.near){
      const d=Math.hypot(x-u,z-v)
      terrain.visible=d<(this.hills.has(id)?6551:7421)
      this.forests?.update(terrain,d,false)
      if(terrain.visible)terrain.geometry.setIndex(indices(101,1,d<this.formDetail+865?1:2))
      if(town)town.visible=d<4330&&!this.outlook.tiles.get(key)?.active
      if(road)road.visible=d<5420
    }
  }
  async seek(x,z,force=false){
    this.pivot.set(x,z)
    this.outlook.plan(x,z)
    this.scale()
    if(!force&&Math.hypot(this.x-x,this.z-z)<434)return
    this.x=x;this.z=z
    this.ortho.plan(x,z)
    await this.coarse
    const queue=[],peaks=[]
    for(const [id,layer] of this.wide){
      const d=Math.hypot(x-layer.x,z-layer.z)
      const distance=Math.hypot(Math.max(0,Math.abs(x-layer.x)-2400),Math.max(0,Math.abs(z-layer.z)-2400))
      if(distance<=6690)queue.push({d,id})
      if(this.hillLimit&&distance<this.hillLimit+831&&!this.hills.has(id)){
        peaks.push({d,id:'hills/'+id})
      }else if(this.hills.has(id)&&distance>this.hillLimit+2020){
        const hill=this.hills.get(id)
        free(hill)
        this.hills.delete(id)
        this.hillPage(layer,false)
        this.change=true
      }
    }
    for(const [id,group] of this.groups){
      const centre=this.wide.get(id)
      if(Math.hypot(x-centre.x,z-centre.z)>11700){
        free(group);this.groups.delete(id)
        for(const [key,s] of this.near)if(s.id===id)this.near.delete(key)
      }
    }
    const jobs=queue.sort((a,b)=>a.d-b.d).map(t=>this.load(t.id))
    const hills=peaks.sort((a,b)=>a.d-b.d).map(t=>this.load(t.id).catch(error=>{
      console.warn('Using broad terrain for '+t.id,error)
    }))
    const [done]=await Promise.all([Promise.all(jobs),Promise.all(hills)])
    this.view.info.horizon=done.length
    this.scale()
  }
}
