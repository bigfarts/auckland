// The date code belongs to a neighbourhood, never an individual building.
// 1 is already established in 1975. Later groups crossed 56% of their
// recent coverage by 1990, 2000, 2010 and 2020. Add five for lower density.
import {epochs} from './architecture-epochs-data.js'
import {noise} from './world.js'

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

export function planArea(path){
  let twice=0
  for(let i=0,j=path.length-2;i<path.length;j=i,i+=2){
    twice+=path[j]*path[i+1]-path[i]*path[j+1]
  }
  return Math.abs(twice)*.005
}

// The area of the original footprint, roof profile and number of floors
// distinguish compact cottages from long split-level houses and infill.
// Apply these clues to the joinery and porches, retaining the surveyed
// masses, roof colours and the shared access and planting plan.
export function suburbanStyle(m,period){
  if(period==='villa'||period==='bungalow'||period==='shed')return null
  const [,path,,wall,peak,,kind,n,shape]=m.r
  if(kind!==1&&kind!==2||wall<21||wall>96||n>3)return null
  const epoch=neighbourhood(m.x,m.z)
  if(!epoch)return null
  const era=(epoch-1)%5+1
  const area=planArea(path)
  if(area<44||area>474)return null
  const q=noise(m.x,m.z,m.id+1940)
  const r=noise(m.x,m.z,m.id+1973)
  const pitched=shape!==0&&shape!==3&&peak-wall>=7
  if(period==='modern'||period==='terrace'||era>3){
    if(q<(era>3?.827:n>1?.597:.376))return 'recent'
    return null
  }
  if(!pitched||n>2||wall>74)return null
  if(epoch>5&&area>113&&kind===1&&n===1&&q<.58)return 'country'
  if(n===1&&wall<41&&area<172&&era===1){
    const compact=area<128&&path.length<=28
    if(r<(compact?.791:.364))return 'postwar'
  }
  if(era!==1&&peak-wall>=13&&r<(period==='brick'?.393:.208))return 'colonial'
  if(era===1&&peak-wall>=16&&r>.897)return 'colonial'
  if(area>=78&&Math.max(m.c-m.a,m.d-m.b)>10.62&&q<(era===3?.497:.786))return 'ranch'
  return null
}
