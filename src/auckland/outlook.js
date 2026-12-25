import * as T from '../../vendor/three/three.module.js'
import {sunDir} from '../materials.js'
import {keyOf,cellOf,payload} from './archive.js'
import {LongSun} from './outlook-sun.js'
import {envelopeMesh,townMaterial} from './outlook-town.js'
import {crowns,groveMaterials} from './outlook-canopy.js'
import {groveData} from './outlook-vegetation-data.js'
import {OutlookWorker} from './workers.js'
import {packedDormers} from './architecture-dormer-plan.js'
import {packedArrays} from './architecture-solar.js'

const gap=(x,z,i,j)=>Math.hypot(Math.max(0,Math.abs(x-i*1200-600)-600),Math.max(0,Math.abs(z-j*1200-600)-600))

// Only send roofs from sheets already fetched for the street survey.
function measuredRoofs(sheet){
  if(sheet)return {
    x:sheet.x,z:sheet.z,b:sheet.b.filter(r=>r[13]?.length),
    solar:packedArrays(sheet),dormers:packedDormers(sheet)
  }
}

export class Outlook{
  constructor(horizon,quality,opts){
    const {view,root}=horizon
    this.horizon=horizon
    this.root=root
    this.info=view.info
    this.tiles=new Map()
    this.queue=[]
    this.pending=new Set()
    this.failed=new Set()
    this.retryReads=new Map()
    this.quality=quality
    this.n=quality?3:2
    this.vectorSize=opts.get('roadPages')==='0'?0:[948,1504,2200][quality]
    // The seasonal stand geometry and canopy terrain share this cutoff.
    // Loading another ring of AKV2 sheets for individual crowns also
    // unpacked several million hidden building vertices at high detail.
    this.sight=[974,1460,1940][quality]
    this.solid=[897,1376,1796][quality]
    this.trees=opts.get('groves')!=='0'
    this.x=Infinity;this.z=Infinity
    this.enabled={value:false}
    this.sun=new LongSun(view,root,quality,opts)
    const map=view.scene.children.find(o=>o.renderOrder===100).material.uniforms
    const built=new T.DataTexture(new Uint8Array(256),16,16,T.RedFormat)
    built.needsUpdate=true
    const uniforms=this.uniforms={built:{value:built},firstBlock:{value:new T.Vector2()},sunlight:{value:sunDir},
      sky:map.sky,offset:map.offset,...this.sun.uniforms,...view.weather}
    this.towns=townMaterial(uniforms)
    this.groves=groveMaterials({...uniforms,plantEye:{value:view.camera.position}},this.sight,this.trees&&opts.get('outlook')!=='0')
    this.groves.ready.then(()=>{
      this.sun.dirty++
      this.horizon.change=true
    }).catch(error=>console.warn('Auckland canopy volumes',error))
    if(opts.get('outlook')==='0'){view.drawLandscapeShadows=null;return}
    const worker=this.worker=new OutlookWorker()
    // Fetch once in parallel with the skyline. Transfer the packed row
    // updates before the first local sheet. Old offline bundles still
    // draw native AKV2 trees if the optional data cannot be read.
    if(this.trees)this.canopyUpdates=groveData('changes',{signal:globalThis.AbortSignal?.timeout?.(10000)})
      .then(changes=>worker.postMessage({changes},[changes.buffer]))
      .catch(error=>console.warn('Auckland canopy updates',error))
    horizon.ortho.archive.listeners.add(sheet=>this.lateRoofs(keyOf(sheet.i,sheet.j),sheet))
    worker.onerror=e=>console.warn('Auckland outlook',e.message)
    worker.onmessage=({data})=>{
      const {id,error}=data
      try{
        if(error)throw Error(error)
        if(id.startsWith('fixtures/'))this.fitRoof(id.slice(9),data.fixtures)
        else if(data.size)this.markings(data)
        else this.attach(data)
      }catch(e){this.fail(id,e)}
      this.pending.delete(id)
      this.run()
    }
    this.begin('skyline')
  }
  maskSize(distance){
    return this.quality&&distance>760?910:this.vectorSize
  }
  begin(id){
    this.pending.add(id)
    const route=id.startsWith('sheets/')
    const key=route?id.slice(7):id
    const archive=this.horizon.ortho.archive
    // The near survey may be in flight already. Its elevation deltas
    // have been integrated in place before this private copy is made.
    const loaded=route&&(archive.tiles.get(key)||archive.loads.get(key))
    let request
    if(loaded)request=Promise.resolve(loaded).then(sheet=>new Uint8Array(sheet.heights.buffer).slice())
    else if(id==='skyline'){
      request=archive.skyline||payload(id)
      archive.skyline=null // the worker takes ownership of the buffer
    }else request=payload(route?id:'outlook/'+id)
    request.then(async raw=>{
      if(id!=='skyline'&&!route&&this.canopyUpdates)await this.canopyUpdates
      const roofs=!route&&id!=='skyline'?measuredRoofs(archive.tiles.get(key)):null
      let size=0
      if(route){
        const tile=this.tiles.get(key)
        const d=tile?gap(this.x,this.z,tile.i,tile.j):Infinity
        size=this.maskSize(d)
        if(!tile?.active||d>this.solid+160||tile.drawn>=size){
          this.pending.delete(id)
          this.run()
          return
        }
      }
      this.worker.postMessage({id,raw,roofs,size,integrated:!!loaded},[raw.buffer])
      // The guide and skyline list the same 1.2 km sheets. Once the
      // worker has its skyline job, start the first one or two local
      // reads while it still builds the landmark meshes. Keep the
      // low-detail fallback visible until the actual skyline arrives.
      if(id==='skyline'&&archive.known){
        this.available=archive.known
        if(Number.isFinite(this.x))this.plan(this.x,this.z,true)
      }
    },e=>{
      // A failed transfer can recover on a later visit. Keep malformed
      // meshes and worker exceptions out of this retry path.
      this.retryReads.set(id,performance.now()+15000)
      this.fail(id,e)
      this.pending.delete(id)
      this.run()
    }).catch(e=>{this.fail(id,e);this.pending.delete(id);this.run()})
  }
  fail(id,error){
    this.failed.add(id)
    console.warn('Could not prepare the view of '+id,error)
  }
  run(){
    while(this.queue.length&&this.pending.size<this.n){
      // A cached line sheet can finish before a cold building sheet.
      // markings() attaches to the owner, so never start it until that
      // owner exists. Keep its place even when the camera stands still.
      const at=this.queue.findIndex(q=>!q.id.startsWith('sheets/')||this.tiles.has(q.id.slice(7))||this.failed.has(q.id.slice(7)))
      if(at<0)break
      const {id}=this.queue.splice(at,1)[0]
      if(id.startsWith('sheets/')&&!this.tiles.get(id.slice(7))?.active)continue
      if(!this.tiles.has(id)&&!this.pending.has(id)&&!this.failed.has(id))this.begin(id)
    }
    this.info.outlook=this.tiles.size
  }
  // When flying into a previously distant tile the shell may have
  // arrived first. Reuse its geometry rather than fetching it again.
  lateRoofs(key,sheet){
    const tile=this.tiles.get(key)
    if(!tile?.town||!sheet||tile.fitted)return
    const roofs=measuredRoofs(sheet)
    tile.fitted=true
    const id='fixtures/'+key
    if(!roofs.b.length&&!roofs.solar?.length&&!roofs.dormers?.length||this.pending.has(id))return
    const g=tile.town.geometry
    const {position,coating,owner}=g.attributes
    const shell={position:position.array,colour:coating.array,owner:owner.array,index:g.index.array}
    this.pending.add(id)
    this.worker.postMessage({id,roofs,shell})
  }
  fitRoof(key,city){
    const tile=this.tiles.get(key)
    if(!tile?.town||!city||tile.fixtures)return
    // Reuse the material and 60 m owner mask so the walking replacement
    // hides each fitting on the same frame as its underlying roof.
    const mesh=envelopeMesh({city,i:tile.i,j:tile.j},tile.town.material)
    mesh.name='Auckland rooftop fittings'
    mesh.visible=tile.active
    tile.fixtures=mesh
    tile.nodes.push(mesh)
    tile.shadows.push(this.sun.caster(mesh))
    this.root.add(mesh)
    this.horizon.change=true
  }
  markings({id,lines,size}){
    const tile=this.tiles.get(id.slice(7))
    if(!tile||!tile.active)return
    if(tile.drawn>=size)return
    tile.drawn=lines?size:this.vectorSize
    if(!lines)return
    const {streetImage,streetRadius}=this.horizon.ortho.page(tile.i,tile.j).uniforms
    const texture=new T.DataTexture(lines,size,size,T.RGBAFormat,T.UnsignedShort4444Type)
    texture.generateMipmaps=true
    texture.minFilter=T.LinearMipmapLinearFilter
    texture.magFilter=T.LinearFilter
    texture.anisotropy=this.quality?8:4
    texture.needsUpdate=true
    streetImage.value?.dispose()
    streetImage.value=texture
    streetRadius.value=this.solid
    // A fast approach can outrun a queued coarse raster. Keep that
    // layer visible until its replacement arrives, with no downgrade
    // while the sheet remains resident.
    if(size<this.maskSize(gap(this.x,this.z,tile.i,tile.j)))
      this.queue.unshift({id,rank:0})
    this.horizon.change=true
  }
  clearPaint(tile){
    if(!tile.drawn)return
    tile.drawn=false
    const {streetImage,streetRadius}=this.horizon.ortho.page(tile.i,tile.j).uniforms
    streetImage.value?.dispose()
    streetImage.value=null
    streetRadius.value=0
  }
  // The wharves, viaduct and central business district are low-density
  // shipping and commercial sheets already dominated by skyline geometry.
  // Resolve their smaller buildings from the far side of the harbour too.
  shellRadius(i,j){
    return (i===0||i===1)&&(j===-1||j===-2)?[1778,2924,3206][this.quality]:this.solid
  }
  attach(data){
    const {id,i,j,trees,city}=data
    const wide=id==='skyline'
    if(!wide&&gap(this.x,this.z,i,j)>Math.max(this.sight,this.shellRadius(i,j))+433)return
    const nodes=[],shadows=[]
    let town
    if(city){
      const page=wide?null:this.horizon.ortho.page(i,j).uniforms
      town=envelopeMesh(data,page?townMaterial(this.towns.uniforms,page):this.towns)
      this.root.add(town)
      nodes.push(town)
      shadows.push(this.sun.caster(town))
    }
    if(wide){
      this.available=new Set(data.cells)
      this.enabled.value=true
      this.info.landmarks=city?.index.length/3||0
      if(Number.isFinite(this.x))this.plan(this.x,this.z,true)
    }else{
      if(trees&&this.trees){
        const canopy=crowns(data,this.groves.render)
        this.root.add(canopy)
        nodes.push(canopy)
        shadows.push(this.sun.caster(canopy,this.groves.cast))
      }
      const active=gap(this.x,this.z,i,j)<this.shellRadius(i,j)+60
      if(town)town.visible=active
      const fitted=data.fixtures!==undefined
      this.tiles.set(id,{i,j,nodes,shadows,town,active,fitted})
      if(fitted)this.fitRoof(id,data.fixtures)
      else this.lateRoofs(id,this.horizon.ortho.archive.tiles.get(id))
    }
    this.horizon.scale()
    this.horizon.change=true
  }
  plan(x,z,force=false){
    if(!force&&Math.hypot(this.x-x,this.z-z)<118)return
    this.x=x;this.z=z
    // Only reconsider an exhausted download when movement would trigger
    // a new view plan. Superseded off-screen tiles stay off the queue.
    if(this.retryReads?.size){
      const now=performance.now()
      for(const [id,at] of this.retryReads)if(now>=at){
        this.retryReads.delete(id)
        this.failed.delete(id)
        if(id==='skyline'&&!this.pending.has(id))this.begin(id)
      }
    }
    if(!this.available)return
    for(const [id,tile] of this.tiles){
      const d=gap(x,z,tile.i,tile.j)
      const reach=this.shellRadius(tile.i,tile.j)
      if(d>Math.max(this.sight,reach)+433){
        this.clearPaint(tile)
        for(const n of tile.shadows)n.removeFromParent()
        tile.town?.material.dispose()
        for(const n of tile.nodes){n.removeFromParent();n.geometry.dispose()}
        this.tiles.delete(id)
        this.sun.dirty++
        continue
      }
      tile.active=d<reach+(tile.active?112:0)
      if(tile.town)tile.town.visible=tile.active
      if(tile.fixtures)tile.fixtures.visible=tile.active
      if(!tile.active||d>this.solid+160)this.clearPaint(tile)
    }
    const margin=Math.max(this.sight,this.shellRadius(0,-1))+164
    const [i0,j0]=cellOf(x-margin,z-margin),[i1,j1]=cellOf(x+margin,z+margin)
    const queue=[]
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
      const id=keyOf(i,j)
      if(!this.available.has(id)||gap(x,z,i,j)>Math.max(this.sight,this.shellRadius(i,j))+164)continue
      const dx=(i+.5)*1200-x,dz=(j+.5)*1200-z
      const rank=dx*dx+dz*dz
      if(!this.tiles.has(id)&&!this.pending.has(id))queue.push({id,rank})
      const d=gap(x,z,i,j)
      if(this.vectorSize&&d<this.solid&&(this.tiles.get(id)?.drawn||0)<this.maskSize(d))
        queue.push({id:'sheets/'+id,rank:rank+1170*1170})
    }
    this.queue=queue.sort((a,b)=>a.rank-b.rank)
    this.run()
  }
  coverage(groups){
    const first=this.uniforms.firstBlock.value
    const texture=this.uniforms.built.value
    const {pivot}=this.horizon
    const i0=Math.floor(pivot.x/60)-8,j0=Math.floor(pivot.y/60)-8
    let update=i0!==first.x||j0!==first.y
    first.set(i0,j0)
    const area=texture.image.data
    for(let i=0;i<16;i++)for(let j=0;j<16;j++){
      const k=i+j*16
      const value=groups.has('block'+(i+i0)+'_'+(j+j0))?255:0
      if(value!==area[k])update=true
      area[k]=value
    }
    if(update)texture.needsUpdate=true
  }
}
