// The date code belongs to a neighbourhood, never an individual building.
// 1 is already established in 1975. Subsequent groups crossed half of their
// recent coverage by 1990, 2000, 2010 and 2020. Add five for lower density.
import {epochs} from './architecture-epochs-data.js'

const pages=new Map()
function decode(raw){
  const page=new Uint8Array(144)
  const src=atob(raw)
  let start=0
  for(let i=0;i<src.length;i++){
    const block=src.charCodeAt(i)
    const end=start+(block>>4)+1
    page.fill(block&15,start,end)
    start=end
  }
  return page
}

export function neighbourhood(x,z){
  const u=Math.floor(x*.01),v=Math.floor(z*.01)
  const i=Math.floor(u/12),j=Math.floor(v/12)
  const key=(i+512)*1024+j
  let page=pages.get(key)
  if(page===undefined){
    const src=epochs[i+'_'+j]
    page=src?decode(src):null
    pages.set(key,page)
  }
  return page?.[(v-j*12)*12+u-i*12]||0
}
