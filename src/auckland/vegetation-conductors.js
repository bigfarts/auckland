// The 2024 surface grid follows high wires over streets, roofs and fields.
// Match only cells whose measured cross sections and overhead profile
// agree with a mapped span. See scripts/auckland/vegetation-conductors.py.
import records from './vegetation-conductor-data.js'

const cache=new Map()
const address=(u,v)=>u+v*65536
function conductorPage(i,j){
  const key=i*1024+j
  if(cache.has(key))return cache.get(key)
  const source=records[i+'_'+j]
  let page
  if(source){
    page={peaks:new Map(),stems:new Map()}
    const bytes=atob(source)
    const word=k=>bytes.charCodeAt(k)|bytes.charCodeAt(k+1)<<8
    const signed=k=>word(k)<<16>>16
    for(let k=0;k<bytes.length;){
      const packed=word(k)|word(k+2)<<16
      k+=4
      const x=packed&2047,z=packed>>>11&2047,h=packed>>>22&255
      page.peaks.set(x+z*2048,h)
      // Old AKV2 holds resolved stems on a 2 cm grid. The high bits
      // identify a podocarp proxy and a stem offset, respectively.
      let u=x*50+25,v=z*50+25
      if(packed<0){
        u+=signed(k)
        v+=signed(k+2)
        k+=4
      }
      const form=packed&0x40000000?3:4
      page.stems.set(address(u,v),Math.round(h*.8)*16+form)
    }
  }
  if(cache.size>=48)cache.delete(cache.keys().next().value)
  cache.set(key,page)
  return page
}

export function conductorPeak(t){
  if(t.kind!==3||t.h<17||t.whorlProfile!==undefined)return false
  const i=Math.floor(t.x/1200),j=Math.floor(t.z/1200)
  const page=conductorPage(i,j)
  if(!page)return false
  const x=t.x-i*1200-.5,z=t.z-j*1200-.5
  return Number.isInteger(x)&&Number.isInteger(z)&&page.peaks.get(x+z*2048)===Math.round(t.h*5)
}

export function conductorStems(i,j){
  const page=conductorPage(i,j)
  if(!page)return
  return (x,z,height,form)=>{
    if(height<17||form!==3&&form!==4)return false
    const where=address(Math.round((x-i*1200)*50),Math.round((z-j*1200)*50))
    return page.stems.get(where)===height*64+form
  }
}
