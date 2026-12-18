// node test/vegetation-outlook.mjs
// Exercise the Blob path used by the offline viewer, the native and
// bundled gzip readers, and the exact geometry-to-calendar handoff.
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {gunzipSync} from 'node:zlib'
import {Vector3} from '../vendor/three/three.module.js'
import {amendedCanopy,readCanopyChanges} from '../src/auckland/canopy-changes.js'
import {groveData,readGroveMix} from '../src/auckland/outlook-vegetation-data.js'
import {coarseBranch} from '../src/auckland/vegetation-twiglets.js'
import {crown} from '../src/auckland/vegetation-growth.js'
import {canopyTransition} from '../src/wgsl/canopy-transition.wgsl.js'
import {passes} from '../src/wgsl/passes.js'
import {scaffoldTree} from '../src/auckland/vegetation-ramification.js'
import {canopyCentre,coastalForks} from '../src/auckland/canopy-shape.js'
import {groveMaterials,crowns} from '../src/auckland/outlook-canopy.js'
import {forest} from '../src/auckland/outlook-build.js'
import {hash} from '../src/auckland/world.js'
import {palmSites} from '../src/auckland/vegetation-palm-survey.js'
import {whorledCrowns} from '../src/auckland/vegetation-norfolk.js'
import {treeAxes,treePacket} from '../src/auckland/vegetation-packet.js'
import {tallTreeHeight} from '../src/auckland/vegetation-materials.js'

// Opaque area in a separate 384² scanline projection. The walking
// trees have double-sided bark and overlapping twigs, so summing
// front-facing triangles would omit some shoots and count others twice.
function projectedArea(wood,azimuth,elevation){
  const n=384,screen=new Uint8Array(n*n)
  const eye=new Vector3().setFromSphericalCoords(1,Math.PI/2-elevation,azimuth)
  const right=new Vector3(Math.cos(azimuth),0,-Math.sin(azimuth))
  const up=eye.clone().cross(right)
  const {position}=wood.attributes,index=wood.index.array
  const points=Array.from({length:position.count},(_,k)=>{
    const p=new Vector3().fromBufferAttribute(position,k)
    p.y-=.5/.097
    return [n*(.5+p.dot(right)/12.8),n*(.5+p.dot(up)/12.8)]
  })
  function crossing(a,b,y){
    return a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1])
  }
  for(let j=0;j<index.length;j+=3){
    let a=points[index[j]],b=points[index[j+1]],c=points[index[j+2]]
    if(a[1]>b[1])[a,b]=[b,a]
    if(b[1]>c[1])[b,c]=[c,b]
    if(a[1]>b[1])[a,b]=[b,a]
    for(let y=Math.max(0,Math.ceil(a[1]-.5));y<n&&y+.5<c[1];y++){
      const x0=crossing(a,c,y+.5)
      const x1=y+.5<b[1]?crossing(a,b,y+.5):crossing(b,c,y+.5)
      const lo=Math.max(0,Math.ceil(Math.min(x0,x1)-.5))
      const hi=Math.min(n,Math.ceil(Math.max(x0,x1)-.5))
      if(hi>lo)screen.fill(1,y*n+lo,y*n+hi)
    }
  }
  return screen.reduce((s,p)=>s+p,0)*(12.8/n)**2
}

const localAssets=Object.create(null)
const native=globalThis.DecompressionStream
const groves=fileURLToPath(new URL('../public/assets/groves/',import.meta.url))
const folder=process.argv.find(x=>x.startsWith('--dir='))?.slice(6)||groves
globalThis.window={localAssets}
try{
  let bytes=0
  const updated=existsSync(join(folder,'changes.bin'))
  for(const name of updated?['stands','branches','seasons','changes']:['stands','branches','seasons']){
    const id='groves/'+name+'.bin'
    const dir=existsSync(join(folder,name+'.bin'))?folder:groves
    const data=readFileSync(join(dir,name+'.bin'))
    bytes+=data.length
    localAssets[id]=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}))
  }
  const canopyDay={value:196},wetness={value:.65},canopySample={value:{x:0,y:0,z:.7}}
  const plantEye={value:{x:1,y:2,z:3}}
  const {render,cast,ready}=groveMaterials({canopyDay,wetness,canopySample,plantEye},2260)
  await ready
  const packed=await groveData('seasons')
  const edits=updated&&await groveData('changes')
  globalThis.DecompressionStream=undefined
  assert.deepEqual(await groveData('seasons'),packed)
  if(edits)assert.deepEqual(await groveData('changes'),edits)
  globalThis.DecompressionStream=native
  const changes=edits&&readCanopyChanges(edits)
  const mix=readGroveMix(packed)
  assert.throws(()=>readGroveMix(packed.subarray(1)))
  assert.throws(()=>readGroveMix(packed.subarray(0,-1)))
  assert.equal(mix(-1e7,1e7),0)
  for(const name of ['canopyDay','stands','branches'])assert.equal(cast.uniforms[name],render.uniforms[name])
  assert.equal(render.uniforms.canopyDay,canopyDay)
  assert.equal(render.uniforms.wetness,wetness)
  assert.equal(render.uniforms.canopySample,canopySample)
  assert.equal(render.uniforms.plantEye,plantEye)
  assert(!cast.uniforms.canopySample&&!cast.uniforms.plantEye)
  const {fragment}=passes[render.wgslProgram](render.defines)
  assert(fragment.includes(canopyTransition))
  assert.match(fragment,/canopyRank\(g.position.xy\) >= g.crown.w/)
  const model=render.uniforms.stands.value.image
  const wood=render.uniforms.branches.value.image
  assert.deepEqual([model.width,model.height,model.depth],[240,96,96])
  assert.deepEqual([wood.width,wood.height],[2048,1536])

  // Each form has at least one empty voxel at the perimeter, so
  // interpolation cannot grow one form's branches from another.
  const densities=new Float64Array(20),moments=new Float64Array(20)
  for(let z=0,k=0;z<model.depth;z++)for(let y=0;y<model.height;y++)for(let x=0;x<model.width;x++,k+=4){
    const [r,g,b]=[x%48,y%48,z%48]
    const slot=Math.floor(x/48)+5*Math.floor(y/48)+10*Math.floor(z/48)
    const leaf=model.data[k],branch=model.data[k+1]
    if(Math.min(r,g,b)===0||Math.max(r,g,b)===47)assert.equal(leaf+branch,0)
    let mass=leaf
    if(slot===5||slot===13){
      // The upper endpoint of each Norfolk shelf is also the lower
      // endpoint of the next, guaranteeing continuous vertical sampling.
      if(g<47)assert.equal(model.data[k+3],model.data[k+4*model.width])
      mass=(leaf+2*model.data[k+2]+model.data[k+3])*.25
    }else assert(model.data[k+3]<=leaf)
    densities[slot]+=mass
    moments[slot]+=mass*((g+.5)*1.22/48-.0976)
  }
  assert(densities.every(x=>x>0))
  // The forest pine carries its sprays higher than an open-grown pine.
  // Mature Norfolk pines also have a second, elevated whorl of branches.
  const centre=i=>moments[i]/densities[i]
  assert.equal(canopyCentre.length,densities.length)
  for(let i=0;i<canopyCentre.length;i++)assert(Math.abs(canopyCentre[i]-centre(i))<.00051,'Atlas profile '+i)
  assert(centre(12)>centre(4)+.05)
  assert(centre(13)>centre(5)+.1)
  assert(centre(17)>centre(16)&&centre(16)>centre(7))
  assert(centre(19)<centre(18)&&centre(18)<centre(7))

  // The four basal boughs on each coastal form follow the simplified
  // walking mesh. Compare their centres and radii to one millimetre.
  const boughs=[]
  for(const form of ['coast','rock']){
    const links=new Map()
    for(const limb of scaffoldTree(form).limbs){
      if(limb.rank>1||limb.root&&limb.rank===1)continue
      const {path,r}=coarseBranch(limb,links,false)
      if(path[0].y>.21)continue
      boughs.push([0,path.length-1].flatMap(i=>{
        const {x,y,z}=path[i]
        return [x,y,z,r[i]].map(v=>Math.round(v*1000))
      }))
    }
  }
  assert.equal(boughs.length,8)
  assert.deepEqual(coastalForks,boughs)
  assert.equal(fragment.split('forkHit(joint, base, ray,').length-1,4)

  // Compare the unrounded survey height with the worker packet, the
  // shader's .97-scaled frame and the quarter-metre skyline record.
  for(const h of [4.75,4.87499,4.875,4.87501,4.89,4.9,5]){
    const t={x:0,y:0,z:0,dx:0,dz:0,h,key:47,rx:2,rz:2,light:12,form:'thicket'}
    const [{data}]=treePacket([t],1)
    const short=Math.round(h*4)<20
    assert.equal(h<tallTreeHeight,short)
    assert.equal(Math.fround(data[5]*10)<Math.fround(tallTreeHeight*.97),short)
    assert.equal(data[25],short?78**2:500**2)
  }

  // Recover both sizes of fan palm from their real packed bearing
  // and height. These stems can move a little to clear a footway.
  const stand={stem:new Float32Array(4*palmSites.length),spread:new Uint8Array(4*palmSites.length),
    kind:new Uint8Array(4*palmSites.length)}
  for(const [i,[a,b,h,r]] of palmSites.entries()){
    const x=a*.01,z=b*.01,yaw=Math.round(hash(x,z,1193)*.00421*128/Math.PI)
    stand.stem.set([Math.round(x*50)/50+.438,0,Math.round(z*50)/50,Math.round(.4*h)*.25],4*i)
    stand.spread.set([Math.round(r*.1),Math.round(r*.1),128,128],4*i)
    stand.kind.set([7,8,yaw,0],4*i)
  }
  const palms=crowns({i:0,j:0,trees:stand},render)
  for(const [i,[,,h,,,,datePalm]] of palmSites.entries())
    assert.equal(palms.geometry.attributes.survey.getY(i),datePalm?7:h>165?17:16)
  palms.geometry.dispose()

  // A shift off the source cell changes the coordinate hash. Recover
  // both tint and grain through the measured bearing after relocation.
  const whorls={stem:new Float32Array(4*whorledCrowns.length),kind:new Uint8Array(4*whorledCrowns.length)}
  for(const [i,[x,z,h]] of whorledCrowns.entries()){
    const yaw=Math.round(hash(x+.5,z+.5)*.00421*128/Math.PI)
    whorls.stem.set([x+.92,0,z+.32,Math.round(.8*h)*.25],4*i)
    whorls.kind.set([5,8,yaw,0],4*i)
  }
  const pines=crowns({i:0,j:0,trees:whorls},render)
  for(const [i,[x,z,h,slot]] of whorledCrowns.entries()){
    assert.equal(pines.geometry.attributes.survey.getY(i),slot??(h>=140?13:5))
    assert.equal(pines.geometry.attributes.kind.getW(i),hash(x+.5,z+.5)%152)
  }
  pines.geometry.dispose()

  // Every azimuth and elevation must retain a projected branch
  // silhouette and a meaningful depth before perspective projection.
  const visible=new Uint32Array(16*12)
  for(let y=0,k=0;y<1536;y++)for(let x=0;x<2048;x++,k+=2){
    const cover=wood.data[k],depth=wood.data[k+1]
    assert(depth<=cover)
    if(cover&&depth)visible[(x>>7)+16*(y>>7)]+=cover
  }
  assert(visible.every(x=>x>0))
  // Check all directions against the final walking mesh. A denser
  // level baked by mistake would more than double the winter area.
  for(const [row,form] of ['plane','poplar'].entries()){
    const [wood]=crown(form,2,new Map()).find(([,id])=>id.startsWith('treeWood'))
    for(let i=0;i<96;i++){
      const projected=projectedArea(wood,i%16*Math.PI/8,((i>>4)-1)*Math.PI/8)
      const opaque=visible[row*96+i]*(12.8/128)**2/255
      assert(Math.abs(opaque-projected)<.05*projected,form+' branch area '+i)
    }
  }
  // A real winter crown used to lose over half its visible timber
  // when it crossed from the middle to the last walking mesh.
  for(const form of ['plane','lime','poplar','verge','avenue']){
    const cache=new Map()
    const wood=[0,1,2].map(level=>crown(form,level,cache)[0][0])
    for(let i=0;i<4;i++){
      const [near,mid,far]=wood.map(g=>projectedArea(g,i*Math.PI/4,0))
      assert(mid>near*.85&&mid<near*1.15,form+' middle winter silhouette '+i)
      assert(far>mid*.70&&far<mid*1.15,form+' distant winter silhouette '+i)
    }
  }
  let trees=0,cells=0,matched=0
  const axes=new Float32Array(16)
  for(const [i,j] of [[1,-1],[-1,-1],[4,3],[3,-3]]){
    const page=new URL('../Auckland-data/outlook/'+i+'_'+j+'.js',import.meta.url)
    const src=gunzipSync(Buffer.from(readFileSync(page,'utf8').split('"')[3],'base64'))
    const view=amendedCanopy(new DataView(src.buffer,src.byteOffset,src.byteLength),changes)
    const raw=Buffer.from(view.buffer,view.byteOffset,view.byteLength)
    const count=raw.readUInt32LE(8)
    const stand=forest(i,j,count,view)
    const mesh=crowns({i,j,trees:stand},render)
    assert.equal(mesh.geometry.instanceCount,stand.stem.length/4)
    // Map-aligned crowns apply the survey radius after rotation. The
    // inverse shader transform should reconstruct a canonical branch
    // from the walking matrix within the yaw quantisation error.
    const {survey}=mesh.geometry.attributes
    for(let k=0;k<survey.count;k++){
      const t=4*k,key=hash(stand.stem[t],stand.stem[t+2])
      const model=survey.getY(k),bearing=survey.getX(k)
      const h=stand.stem[t+3],form=stand.kind[t],flags=stand.kind[t+1]
      if(form===4)assert.equal(model,(flags&16)&&h>=20?12:4)
      else if(form===5){
        const site=whorledCrowns.find(([x,z,height])=>
          Math.abs(x+.5-stand.stem[t])<4&&Math.abs(z+.5-stand.stem[t+2])<4&&
          Math.round(height*.8)===4*h&&
          (Math.round(hash(x+.5,z+.5)*.00421*128/Math.PI)&255)===stand.kind[t+2])
        assert.equal(model,site?.[3]??(h>=28?13:5))
      }
      else if(form===1)assert.equal(model,h<7?14:1)
      else if(form===7)assert(model===7||model>=16&&model<20)
      else if(form===9)assert.equal(model,(flags&64)||bearing&&(key&1)?15:9)
      else assert.equal(model,form)
      if(!bearing)continue
      const rx=stand.spread[t]*.1,rz=stand.spread[t+1]*.1
      const yaw=(bearing-1)*2*Math.PI/65534
      assert.equal(Math.round(key*.00421*128/Math.PI)&255,stand.kind[t+2])
      treeAxes(axes,0,{rx,rz,key,h:10,dx:0,dz:0},'broad')
      assert(Math.abs(axes[0]-.259*rx*Math.cos(yaw))<.0005)
      assert(Math.abs(axes[2]+.259*rz*Math.sin(yaw))<.0005)
      assert(Math.abs(axes[8]-.259*rx*Math.sin(yaw))<.0005)
      assert(Math.abs(axes[10]-.259*rz*Math.cos(yaw))<.0005)
      matched++
    }
    // The optical calendar is calculated from the effective tree rows.
    // The worker can add or filter a few stems after decoding.
    const weights=Array.from({length:400},()=>[12,0,0])
    for(let k=16;k<16+count*14;k+=14){
      const x=Math.max(0,Math.min(19,Math.floor((raw.readUInt16LE(k)*.02-24)/60)))
      const z=Math.max(0,Math.min(19,Math.floor((raw.readUInt16LE(k+2)*.02-24)/60)))
      const slot=raw[k+11],h=raw[k+6]*.25
      const radius=Math.sqrt(raw[k+7]*raw[k+8])*.1
      assert(slot<12&&h>0)
      const area=radius*(.65*h+.7*radius)
      const w=weights[x+20*z]
      w[0]+=area
      if(slot===1||slot===6)w[1]+=area
      if(slot===9)w[2]+=area
    }
    for(let k=0;k<400;k++){
      const x=i*1200+k%20*60,z=j*1200+Math.floor(k/20)*60
      const code=mix(x,z)
      assert.equal(mix(x+59.98,z+59.98),code)
      const [area,deciduous,coast]=weights[k]
      assert(Math.abs(deciduous*15/area-(code&15))<.501,'stale autumn fraction at '+[x,z])
      assert(Math.abs(coast*15/area-(code>>4))<.501,'stale flowering fraction at '+[x,z])
      cells++
    }
    trees+=count
  }
  assert(matched>0&&matched<trees)
  console.log({bytes,forms:densities.length,silhouettes:visible.length,trees,cells,matched})
}finally{
  globalThis.DecompressionStream=native
  for(const url of Object.values(localAssets))URL.revokeObjectURL(url)
  delete globalThis.window
}
