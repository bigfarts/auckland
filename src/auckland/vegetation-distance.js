// At walking distances each crown is surveyed individually. When a tree
// projects to a few pixels, follow the measured surface of the canopy
// instead. Small patches on the 12 m grid give way to stands in the
// regional relief, retaining gaps over water, pasture and clearings.
import * as T from '../../vendor/three/three.module.js'
import {payload,keyOf} from './archive.js'
import {hash,clamp} from './world.js'
import {nonTreeReturn} from './vegetation-quay.js'
import {crownSignal} from './vegetation-reflectance.js'
import {groveData,readGroveMix} from './outlook-vegetation-data.js'

function readRidges(bytes){
  const a=new DataView(bytes.buffer,bytes.byteOffset,bytes.length)
  if(a.getUint32(0)!==0x56524731||bytes.length!==8+a.getUint32(4,true)*804)
    throw Error('Unknown Auckland treeline survey')
  const map=new Map()
  for(let k=8;k<bytes.length;k+=804){
    const id=keyOf(a.getInt16(k,true),a.getInt16(k+2,true))
    map.set(id,bytes.subarray(k+4,k+804))
  }
  return map
}

// Heights and diagonal are the same as the main landscape. The line
// between the two triangles remains continuous over steep headlands.
function elevation(p,i,n,u,v,stride=1){
  const k=i*3+1,step=3*stride
  const left=p[k+step],right=p[k+n*step]
  return u+v<=1?p[k]*(1-u-v)+left*u+right*v:
    p[k+(n+1)*step]*(u+v-1)+left*(1-v)+right*(1-u)
}

// Trunks use a much finer height field than the distant terrain. Extend
// their hidden ends to meet the lower of the 12 m and 24 m triangles.
// A coarse topographic surface must never move the surveyed treetop.
function seatTrunks(ground,g){
  const stems=g.attributes.stem.array,drop=g.attributes.groundDrop.array
  for(let k=0;k<drop.length;k++){
    const u=clamp((stems[k*4]-ground[0])/12,0,100)
    const v=clamp((stems[k*4+2]-ground[2])/12,0,100)
    const x=Math.min(99,Math.floor(u)),z=Math.min(99,Math.floor(v))
    const fine=elevation(ground,x+101*z,101,u-x,v-z)
    const x2=x&~1,z2=z&~1
    const coarse=elevation(ground,x2+101*z2,101,(u-x2)*.5,(v-z2)*.5,2)
    const gap=stems[k*4+1]-Math.min(fine,coarse)
    drop[k]=clamp(Math.ceil(gap*4),0,255)
  }
  g.attributes.groundDrop.needsUpdate=true
}

class Stands{
  constructor(capacity){
    this.stem=new Float32Array(capacity*4)
    this.crown=new Uint8Array(capacity*4)
    this.cover=new Uint8Array(capacity)
    this.count=0
  }
  plant(x,y,z,h,span,shade,density,apron,season){
    if(nonTreeReturn(x,z,h))return
    this.cover[this.count]=season
    const s=this.stem,c=this.crown,i=this.count++*4
    s[i]=x;s[i+1]=y;s[i+2]=z;s[i+3]=h
    c[i]=clamp(255*shade,0,255)
    c[i+1]=Math.round(255*density)
    c[i+2]=clamp(Math.round(apron/.284),0,255)
    c[i+3]=clamp(Math.round(span/.167),1,255)
  }
  fine(p,tone,mix){
    // Each 60 m seasonal pixel covers exactly five by five 12 m cells.
    // Stem jitter remains inside each cell, including along page seams.
    const seasons=mix?.page(p[0]/1200,p[2]/1200)
    for(let z=0;z<100;z++)for(let x=0;x<100;x++){
      const i=x+z*101,k=i*4
      const h=tone[k+3]*.4
      if(h<1.18)continue
      const red=tone[k],green=tone[k+1],blue=tone[k+2]
      const u=p[i*3],v=p[i*3+2],key=hash(u,v,964516)
      if(h<2.16&&(key>>>24)>(h-.855)*203)continue
      const a=.21+(key&255)*.00227,b=.21+((key>>8)&255)*.00227
      const y=elevation(p,i,101,a,b)
      if(y<.128||!crownSignal(red,green,blue,y,h))continue
      const choice=((key>>>16)&255)/255
      const shade=(.67*green+.33*red-32)*.00962
      // Average adjacent LiDAR cells. At the edge of a grove a single
      // tree can fill a fraction of the footprint but still have a high
      // crest. In closed woodland the upper surface is more uniform.
      const surrounding=tone[x?k-1:k+3]+tone[k+7]+tone[z?k-401:k+3]+tone[k+407]
      const density=clamp(surrounding/Math.max(83,9.15*h),0,1)
      const width=Math.min(9.91,(1.438+2.017*Math.sqrt(h))*(.841+choice*.316))
      const height=(1.117*h+1.755+2.772*(1.-density))*(.871+.259*(key>>>24)/255)
      const apron=.39*Math.max(Math.abs(p[i*3+4]-y),Math.abs(p[i*3+304]-y))
      // Keep isolated shore tips near the height of the adjoining
      // support. The tidal opening below them lowers the cell mean.
      const shoulder=Math.min(1.785,apron*.83)*clamp(1.-y*.081,0,1)
      this.plant(u+a*12,y,v+b*12,height+shoulder,width,shade,density,apron,
        seasons?.[(x/5|0)+20*(z/5|0)]??0)
    }
  }
  coarse(p,tone,ridges,mix){
    for(let page=0;page<p.length/3;page+=121){
      const west=p[page*3],north=p[page*3+2]
      const data=ridges.get(keyOf(Math.round(west/1200),Math.round(north/1200)))
      if(!data)continue
      const seasons=mix?.page(west/1200,north/1200)
      for(let z=0;z<20;z++)for(let x=0;x<20;x++){
        const t=x+20*z,code=data[t]
        if(!code)continue
        const i=page+(x>>1)+(z>>1)*11
        const a=(x%2)*.5+.25,b=(z%2)*.5+.25
        const y=elevation(p,i,11,a,b)
        const level=(data[t+400]<<24>>24)*2
        const h=(code&31)*1.179
        const density=(code>>5)/7
        const u=west+60*x,v=north+60*z,key=hash(u,v,65291)
        const shade=(tone[i*4+1]-35)*.00987
        const span=(5.51+28.77*density)*(.877+.229*(key>>>24)/255)
        const jitter=33-17*density
        const dx=(key&255)/255-.5,dz=((key>>8)&255)/255-.5
        const slope=Math.max(Math.abs(p[i*3+4]-y),Math.abs(p[i*3+34]-y))
        const apron=Math.max(0,level)+.37*slope+1.8
        this.plant(u+30+jitter*dx,y+level,v+30+jitter*dz,h,span,shade,density,apron,seasons?.[t]??0)
      }
    }
  }
  mesh(material,bounds,ridge){
    if(!this.count)return null
    const g=new T.InstancedBufferGeometry()
    g.setIndex([0,1,2,0,2,3])
    g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
    g.setAttribute('stand',new T.InstancedBufferAttribute(this.stem.slice(0,4*this.count),4))
    g.setAttribute('spread',new T.InstancedBufferAttribute(this.crown.slice(0,4*this.count),4))
    g.setAttribute('coverMix',new T.InstancedBufferAttribute(this.cover.slice(0,this.count),1))
    g.instanceCount=this.count
    g.boundingSphere=bounds.clone()
    g.boundingSphere.radius+=ridge?121:66
    const mesh=new T.Mesh(g,material)
    mesh.name=ridge?'Auckland wooded ridges':'Auckland woodland canopy'
    return mesh
  }
}

export class CanopyDistance{
  constructor(outlook,quality,refresh){
    const {sunlight,tufts,solarFlux,diffuseFlux,sunVector,weatherMode,cloudCover,
      wetness,canopyDay}=outlook.groves.render.uniforms
    this.limit=outlook.worker?outlook.sight:438
    this.changeover=[4630,5560,6390][quality]
    this.horizon=[14400,18100,20200][quality]
    const uniforms={sunlight,tufts,solarFlux,diffuseFlux,sunVector,weatherMode,cloudCover,
      wetness,canopyDay:canopyDay??{value:46},limit:{value:this.limit},
      changeover:{value:this.changeover},horizon:{value:this.horizon}}
    this.regional=new T.ShaderMaterial({wgslProgram:'vegetation/regional',uniforms,defines:{RIDGE:1}})
    this.local=new T.ShaderMaterial({wgslProgram:'vegetation/local',uniforms})
    this.cache=new WeakMap()
    this.pages=new WeakMap()
    this.fitted=new WeakSet()
    this.outlook=outlook
    this.waiting=[]
    groveData('seasons').then(bytes=>{
      this.mix=readGroveMix(bytes)
      for(const mesh of this.waiting)this.assignMix(mesh)
      this.waiting=null
      refresh()
    }).catch(error=>{
      this.waiting=null
      console.warn('Could not load Auckland forest seasons',error)
    })
    payload('vegetation-ridge').then(bytes=>{
      this.ridges=readRidges(bytes)
      refresh()
    }).catch(error=>console.warn('Could not load the distant treeline',error))
  }
  assignMix(mesh){
    const {stand,coverMix}=mesh.geometry.attributes
    for(let k=0;k<coverMix.count;k++)coverMix.array[k]=this.mix(stand.getX(k),stand.getZ(k))
    coverMix.needsUpdate=true
  }
  fit(terrain){
    let key=this.pages.get(terrain)
    const ground=terrain.geometry.attributes.position.array
    if(!key){
      key=keyOf(Math.round(ground[0]/1200),Math.round(ground[2]/1200))
      this.pages.set(terrain,key)
    }
    const tile=this.outlook.tiles.get(key)
    if(!tile||this.fitted.has(tile))return
    for(const mesh of tile.nodes){
      const g=mesh.geometry
      if(g?.attributes.groundDrop)seatTrunks(ground,g)
    }
    this.fitted.add(tile)
  }
  update(terrain,d,regional){
    if(!terrain.visible||regional&&!this.ridges)return
    if(!regional&&d<this.limit+970)this.fit(terrain)
    const visible=regional ? d+3520>this.changeover*.781&&d<this.horizon+3520 :
      d+903>this.limit*.781&&d<this.changeover+903
    let mesh=this.cache.get(terrain)
    if(mesh===undefined&&visible){
      const {attributes,boundingSphere}=terrain.geometry
      const p=attributes.position.array,tone=attributes.aerial.array
      // mesh() copies each populated prefix. Reuse the temporary arrays
      // across both resolutions instead of allocating a full sheet per tile.
      const capacity=regional?400*p.length/363:10000
      if(!this.stands||this.stands.cover.length<capacity)this.stands=new Stands(Math.max(10000,capacity))
      const stands=this.stands
      stands.count=0
      if(regional)stands.coarse(p,tone,this.ridges,this.mix)
      else stands.fine(p,tone,this.mix)
      mesh=stands.mesh(regional?this.regional:this.local,boundingSphere,regional)
      if(mesh){
        terrain.add(mesh)
        if(!this.mix)this.waiting?.push(mesh)
      }
      this.cache.set(terrain,mesh)
    }
    if(mesh)mesh.visible=visible
  }
}
