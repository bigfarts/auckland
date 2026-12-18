// Soil and grazing marks on the volcanic reserves. Every 30 cm
// sample stores a four-bit dry fraction and four bits of directional
// light-corrected reflectance. The empty code leaves ordinary vegetation,
// rocky foreshore and other land uses completely undisturbed.
const spacing=.3
const cache=new WeakMap()
function masks(tile){
  if(cache.has(tile))return cache.get(tile)
  const data=tile.pasture,rects=[]
  const view=new DataView(data.buffer,data.byteOffset,data.byteLength)
  for(let k=0;k<data.length;){
    const x=tile.i*4000+view.getUint16(k,true),z=tile.j*4000+view.getUint16(k+2,true)
    const w=view.getUint16(k+4,true),h=view.getUint16(k+6,true)
    if(!w||!h||k+8+w*h>data.length)throw Error('Incomplete pasture mask')
    rects.push({x,z,w,h,pixels:data.subarray(k+8,k+8+w*h)})
    k+=8+w*h
  }
  cache.set(tile,rects)
  return rects
}

export function pastureAt(world,x,z){
  const tile=world.at(x,z)
  if(!tile?.pasture)return 0
  const u=Math.floor(x/spacing),v=Math.floor(z/spacing)
  for(const r of masks(tile)){
    if(u<r.x||v<r.z||u>=r.x+r.w||v>=r.z+r.h)continue
    const value=r.pixels[u-r.x+(v-r.z)*r.w]
    if(value)return value
  }
  return 0
}

// Blend across survey page boundaries before the mask is resampled.
// Copy just the active ground block and one extra pixel on each edge.
// Green 39–53 and blue 7–37 are otherwise unused below the trails.
export function pastureMask(g,b,pad){
  const {region,cx,cz}=b,r=b.size*.5+pad+spacing
  let canvas,context,image
  const u0=Math.floor((cx-r)/spacing),v0=Math.floor((cz-r)/spacing)
  const width=Math.ceil((cx+r)/spacing)-u0,height=Math.ceil((cz+r)/spacing)-v0
  for(const tile of region.near(cx,cz,r)){
    if(!tile.pasture)continue
    for(const m of masks(tile)){
      const x=Math.max(m.x,u0),z=Math.max(m.z,v0)
      const u=Math.min(m.x+m.w,u0+width),v=Math.min(m.z+m.h,v0+height)
      if(x>=u||z>=v)continue
      if(!canvas){
        canvas=new OffscreenCanvas(width,height)
        context=canvas.getContext('2d',{willReadFrequently:true})
        image=context.createImageData(width,height)
      }
      const data=image.data
      for(let j=z;j<v;j++){
        let src=(j-m.z)*m.w+x-m.x,dst=4*((j-v0)*width+x-u0)
        for(let i=x;i<u;i++,src++,dst+=4){
          const value=m.pixels[src]
          if(!value)continue
          data[dst+1]=38+(value>>4)
          data[dst+2]=7+2*(value&15)
          data[dst+3]=255
        }
      }
    }
  }
  if(!canvas)return
  context.putImageData(image,0,0)
  g.drawImage(canvas,u0*spacing,v0*spacing,width*spacing,height*spacing)
}
