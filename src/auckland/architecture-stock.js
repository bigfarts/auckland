// Approximate proportions of pitched, high-ceilinged houses and of
// compact or later forms on surrounding lots, at the same scale as the
// GHSL period estimate. Rural gaps retain a neutral prior.
import {stock} from './architecture-stock-data.js'

const pages=new Map()
export function localStock(x,z){
  const u=Math.floor(x*.01),v=Math.floor(z*.01)
  const i=Math.floor(u/12),j=Math.floor(v/12)
  const key=(i+512)*1024+j
  let page=pages.get(key)
  if(page===undefined){
    const source=stock[i+'_'+j]
    if(source){
      const raw=atob(source)
      page=new Uint8Array(144)
      if(raw.length===144)for(let k=0;k<144;k++)page[k]=raw.charCodeAt(k)
      else for(let k=0;k<raw.length;k+=2)page[raw.charCodeAt(k)]=raw.charCodeAt(k+1)
    }else page=null
    pages.set(key,page)
  }
  const n=page?.[(v-j*12)*12+u-i*12]
  return n?{old:(n&31)/31,recent:(n>>5)*.1}:{old:.37,recent:.28}
}
