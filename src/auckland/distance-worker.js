// Unpack the broad landscape away from the walking thread. The coarse
// and intermediate surfaces sample the exact same 4 m DEM vertices.
import {sphere} from './xyz-bounds.js'
import {atPort,profile,quayGrade} from './quay-profile.js'
import {Earthworks} from './express.js'
import {pakurangaBank,pakurangaAxes,pakurangaEnd} from './terrain-pakuranga.js'
import {stationGrade} from './station-terrain.js'
let earthworks
const text=new TextDecoder()
const read=(view,a)=>view.getInt16(a,true)
function integrate(buffer,offset,n){
  const h=new Int16Array(buffer.slice(offset,offset+n*n*2))
  for(let j=0;j<n;j++){
    const row=j*n
    for(let i=1;i<n;i++)h[row+i]+=h[row+i-1]
    if(j)for(let i=0;i<n;i++)h[row+i]+=h[row-n+i]
  }
  return h
}

// Intermediate summits share every second post with the 12 m terrain,
// and every fifth one with the 120 m panorama. Interpolate the latter
// along its actual triangles for the final, distant transition.
function hills(raw){
  const view=new DataView(raw.buffer)
  if(view.getUint32(0,true)!==0x31524b41)throw Error('Unknown ridge page')
  const n=51,block=n*n,sets=view.getUint32(4,true)
  if(sets>16||raw.length!==8+sets*(4+block*5))throw Error('Incomplete ridge page')
  const position=new Float32Array(3*block*sets)
  const colour=new Uint8Array(4*block*sets)
  const lower=new Float32Array(block*sets)
  const ranges=new Float32Array(8*sets),length=6*(n-1)**2
  let cursor=8,v=0
  for(let s=0;s<sets;s++){
    const ox=read(view,cursor)*1200,oz=read(view,cursor+2)*1200
    const h=integrate(raw.buffer,cursor+4,n)
    let low=Infinity,high=-Infinity
    const rgb=cursor+4+2*block,cover=rgb+2*block
    for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++,v++){
      const tint=view.getUint16(rgb+2*k,true)
      low=Math.min(low,h[k]);high=Math.max(high,h[k])
      position[3*v]=ox+24*i;position[3*v+1]=h[k]/32;position[3*v+2]=oz+24*j
      colour[4*v]=tint>>11<<3;colour[4*v+1]=(tint>>5&63)<<2
      colour[4*v+2]=(tint&31)<<3;colour[4*v+3]=raw[cover+k]
      const x=Math.min(9,(i/5)|0)*5,z=Math.min(9,(j/5)|0)*5
      const a=x+z*n,u=(i-x)/5,w=(j-z)/5
      lower[v]=(u+w<=1?h[a]*(1-u-w)+h[a+5]*u+h[a+5*n]*w:
        h[a+5*(n+1)]*(u+w-1)+h[a+5]*(1-w)+h[a+5*n]*(1-u))/32
    }
    // Coarse heights interpolate the same posts. Include the lower
    // panorama transition (-1.3 m) and maximum canopy lift (+5.955 m).
    ranges.set([s*length,(s+1)*length,ox,low/32-2,oz,ox+1200,high/32+6,oz+1200],s*8)
    cursor=cover+block
  }
  return {position,colour,lower,n,sets,ranges}
}

function landscape(segments,wide){
  const resolution=wide?10:100,n=resolution+1,step=1200/resolution
  const count=segments.length*n*n
  const position=new Float32Array(count*3),colour=new Uint8Array(count*4)
  let v=0,min=Infinity,max=-Infinity
  for(const {i,j,ground,cover,pixels} of segments){
    const elev=ground
    const flyover=!wide&&j===5&&(i===8||i===9)
    const southern=!wide&&(i===14&&j===23||i===10&&(j===27||j===28))
    for(let z=0;z<=resolution;z++)for(let x=0;x<=resolution;x++){
      const k=x+z*n,px=Math.min(x,resolution-1)+Math.min(z,resolution-1)*resolution
      const col=pixels[px]
      let y=elev[k]*.03125
      // Keep the hard edge flush with the distant landform. Only the
      // colour pass on this mesh clips to the water polygon.
      const a=i*1200+x*step,c=j*1200+z*step
      if(!wide&&atPort(a,c)){
        const q=profile(a,c,17.01)
        if(q){
          if(q.wet)y=q.h-.223
          else y=quayGrade(a,c,y)
        }
      }
      // Retain the abutment grade as the 2 m blocks blend into this
      // 12 m grid. One extra post beside the western approach keeps the
      // interpolated triangle below the outer shoulder on the inside bend.
      if(flyover){
        y=pakurangaBank(a,c,y)
        if(a>10352&&a<10439&&c>6702&&c<6761){
          const p=pakurangaAxes(a,c)
          if(p&&p.u>pakurangaEnd-39&&p.u<pakurangaEnd+12&&Math.abs(p.v)<p.half+6)
            y=Math.min(y,p.y-.04)
        }
      }
      // These two forecourts were built after the height survey.
      if(southern)y=stationGrade(a,c,y)
      min=Math.min(min,y);max=Math.max(max,y)
      position[v*3]=i*1200+x*step;position[v*3+1]=y;position[v*3+2]=j*1200+z*step
      colour[v*4]=col>>11<<3
      colour[v*4+1]=(col>>5&63)<<2
      colour[v*4+2]=(col&31)<<3
      colour[v*4+3]=cover?cover[px]:0
      v++
    }
  }
  return {position,colour,n,sets:segments.length,min,max}
}

function skyline(lots,i=0,j=0,global=false){
  const qty=lots.length
  if(!qty)return null
  const origin=new Float32Array(qty*4),dims=new Float32Array(qty*4),rgb=new Uint8Array(qty*4)
  for(let m=0;m<qty;m++){
    const b=lots[m],offset=m*4
    const [x,z,w,d,a,low,wall,high,tint,kind,shape]=global?b.slice(2):b
    const angle=a*Math.PI/360
    origin[offset]=x*.5+(global?b[0]:i)*1200
    origin[offset+1]=low*.1
    origin[offset+2]=z*.5+(global?b[1]:j)*1200
    origin[offset+3]=angle
    dims[offset]=w*.486;dims[offset+1]=d*.486
    dims[offset+2]=wall*.1;dims[offset+3]=Math.max(0,high-wall)*.1
    rgb[offset]=tint>>16;rgb[offset+1]=tint>>8&255;rgb[offset+2]=tint&255
    rgb[offset+3]=kind
  }
  return {origin,dims,rgb}
}

function coarserHeights({position,colour,n}){
  const a=new Float32Array(n*n*2)
  for(let i=0,k=0;i<n;i++)for(let j=0;j<n;j++,k++){
    const off=i%2?n-j%2:j%2
    const lo=k-off,hi=k+off
    a[k*2]=(position[3*lo+1]+position[3*hi+1])*.5
    a[k*2+1]=(Math.min(15,colour[4*lo+3]*.4)+Math.min(15,colour[4*hi+3]*.4))*.1985
  }
  return a
}
function transfer(layers){
  const list=[]
  for(const section of layers){
    if(section.ground?.lower)list.push(section.ground.lower.buffer,section.ground.ranges.buffer)
    if(section.express){
      section.express.bounds=sphere(section.express.points)
      for(const field of Object.values(section.express))list.push(field.buffer)
    }
    if(section.ground){
      const tile=section.ground
      tile.bounds=sphere(tile.position)
      list.push(tile.position.buffer,tile.colour.buffer,tile.bounds.buffer)
      if(tile.n===101){
        tile.parent=coarserHeights(tile)
        list.push(tile.parent.buffer)
      }
    }
    if(section.lots)list.push(section.lots.origin.buffer,section.lots.dims.buffer,section.lots.rgb.buffer)
  }
  return list
}

self.onmessage=e=>{
  const {raw,id}=e.data
  try{
    if(id==='freeways'){earthworks=new Earthworks(raw);return}
    if(id.startsWith('hills/')){
      const layers=[{ground:hills(raw)}]
      self.postMessage({id,layers},transfer(layers))
      return
    }
    const view=new DataView(raw.buffer)
    const size=view.getUint32(0,true)
    let start=4
    const layers=[]
    if(id==='distant'){
      const regions=new Map()
      const count=view.getUint32(4,true)
      start+=4
      for(let item=0;item<size;item++){
        const i=read(view,start),j=read(view,start+2)
        const key=Math.floor(i/4)+'_'+Math.floor(j/4)
        if(!regions.has(key))regions.set(key,[])
        const ground=integrate(raw.buffer,start+4,11)
        const pixels=new Uint16Array(raw.buffer,start+4+242,100)
        regions.get(key).push({i,j,ground,pixels})
        start+=446
      }
      for(const [name,items] of regions)layers.push({name,ground:landscape(items,true)})
      layers.push({name:'landmarks',lots:skyline(JSON.parse(text.decode(raw.subarray(start,start+count))),0,0,true)})
      start+=count
    }else{
      for(let item=0;item<size;item++){
        const i=read(view,start),j=read(view,start+2),len=view.getUint32(start+4,true)
        const ground=integrate(raw.buffer,start+8,101)
        const base=start+8+20402
        const cover=raw.subarray(base,base+10000)
        const pixels=new Uint16Array(raw.buffer.slice(base+10000,base+30000))
        const houses=JSON.parse(text.decode(raw.subarray(base+30000,base+30000+len)))
        const land=landscape([{i,j,ground,pixels,cover}],false)
        layers.push({i,j,ground:land,express:earthworks?.shape(land,i,j),lots:skyline(houses,i,j)})
        start=base+30000+len
      }
    }
    if(start!==raw.byteLength)throw Error('Incomplete landscape '+id)
    self.postMessage({id,layers},transfer(layers))
  }catch(e){self.postMessage({id,error:e.stack||String(e)})}
}
