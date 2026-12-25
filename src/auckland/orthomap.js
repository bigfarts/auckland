import * as T from '../../vendor/three/three.module.js'
import {FlightDetail} from './flight-detail.js'
import {orthoPage,cellOf,keyOf,SPAN} from './archive.js'

// Both the cadastral ground and the outer DEM sample the same 1.2 km
// page in NZTM. Uniforms are stable even when the actual image is evicted.
// The same light response is used on both meshes at their join.
export class OrthoPages{
  constructor(archive,quality,changed,opts){
    this.archive=archive
    this.flight=new FlightDetail(quality,opts,changed)
    this.reach=opts.get('aerial')==='0'?0:[1330,2370,3180][quality]
    this.anisotropy=quality?8:4
    this.pool=quality?4:2
    this.queue=[]
    this.pages=new Map()
    this.running=0
    this.loaded=0
    this.bytes=0
    this.changed=changed
    this.fineRadius=opts.get('surface')==='0'||!this.reach?0:[0,428,672][quality]
    this.fineCount=0
    this.high=new Set()
    if(this.fineRadius)archive.index('texture').then(keys=>{
      this.high=new Set(keys.map(([i,j])=>keyOf(i,j)))
      if(Number.isFinite(this.x))this.plan(this.x,this.z)
    }).catch(err=>console.warn('Aerial detail',err))
  }
  page(i,j){
    const id=keyOf(i,j)
    if(!this.pages.has(id))this.pages.set(id,{
      i,j,stage:0,fine:false,
      uniforms:{...this.flight.uniforms,aerialImage:{value:null},streetImage:{value:null},streetRadius:{value:0},photoArea:{value:new T.Vector3(i*SPAN,j*SPAN,0)}}
    })
    return this.pages.get(id)
  }
  at(x,z){
    return this.page(...cellOf(x,z)).uniforms
  }
  plan(x,z){
    if(!this.reach)return
    const margin=this.reach+275
    const wanted=[]
    const [i0,j0]=cellOf(x-margin,z-margin),[i1,j1]=cellOf(x+margin,z+margin)
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const id=keyOf(i,j)
      if(!this.archive.known.has(id))continue
      const dx=Math.abs(x-(i+.5)*SPAN),dz=Math.abs(z-(j+.5)*SPAN)
      const distance=Math.hypot(Math.max(0,dx-600),Math.max(0,dz-600))
      if(distance>margin)continue
      const target=this.page(i,j)
      const fine=this.high.has(id)&&distance<this.fineRadius+(target.fine?227:0)
      target.desired=fine
      if(target.stage===0||target.stage===2&&fine!==target.fine)
        wanted.push({target,rank:dx*dx+dz*dz+(!fine&&target.fine?2700000:0)})
    }
    this.queue=wanted.sort((a,b)=>a.rank-b.rank)
    this.x=x;this.z=z
    for(const p of this.pages.values()){
      if(p.stage===2&&!this.keep(p))this.drop(p)
    }
    this.run()
  }
  drop(p){
    const {aerialImage,photoArea}=p.uniforms
    const texture=aerialImage.value
    if(texture){
      this.bytes-=p.size
      this.loaded--
      if(p.fine)this.fineCount--
      texture.dispose()
      texture.image.close()
      aerialImage.value=null
      photoArea.value.z=0
    }
    p.stage=0
    p.fine=false
  }
  keep(p){
    const dx=Math.abs(this.x-(p.i+.5)*SPAN),dz=Math.abs(this.z-(p.j+.5)*SPAN)
    return Math.hypot(Math.max(0,dx-600),Math.max(0,dz-600))<=this.reach+631
  }
  run(){
    while(this.running<this.pool&&this.queue.length){
      const {target}=this.queue.shift()
      if(target.stage!==0&&(target.stage!==2||target.desired===target.fine))continue
      target.stage=1
      ++this.running
      this.get(target).catch(err=>{
        target.stage=target.uniforms.aerialImage.value?2:-1
        console.warn('Aerial sheet',target.i,target.j,err)
      }).finally(()=>{this.running--;this.run()})
    }
  }
  async get(p){
    // Keep the previous level available to every material until its
    // replacement is decoded. A jump can invalidate a pending request.
    let fine=p.desired,page
    try{page=await orthoPage(p.i,p.j,fine)}
    catch(error){
      if(!fine)throw error
      console.warn('Falling back to standard aerial sheet',p.i,p.j,error)
      this.high.delete(keyOf(p.i,p.j))
      fine=p.desired=false
      page=await orthoPage(p.i,p.j)
    }
    if(!this.keep(p)){page.close();this.drop(p);return}
    this.drop(p)
    p.fine=fine
    if(fine)this.fineCount++
    const texture=new T.Texture(page)
    texture.flipY=false
    texture.colorSpace=T.SRGBColorSpace
    texture.anisotropy=this.anisotropy
    texture.needsUpdate=true
    p.uniforms.aerialImage.value=texture
    p.uniforms.photoArea.value.z=1-2/page.width
    this.bytes+=p.size=page.width*page.height*4
    this.loaded++
    p.stage=2
    if(fine!==p.desired)this.queue.unshift({target:p})
    this.changed()
  }
}
