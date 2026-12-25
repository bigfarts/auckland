// Apparent east and south displacement in the urban orthomosaic per
// metre above local terrain. Sample at the plan centre and share the
// result between its roof planes. Do not shift walls or ground geometry.
import measurements from './flight-slope-data.js'

const pages=new Map()
function node(u,v){
  const i=Math.floor(u/20),j=Math.floor(v/20)
  const key=i+'_'+j
  let page=pages.get(key)
  if(page===undefined){
    const text=measurements[key]
    page=null
    if(text){
      page=new Int32Array(400)
      const raw=atob(text)
      for(let p=0;p+4<raw.length;p+=5){
        const row=raw.charCodeAt(p)|raw.charCodeAt(p+1)<<8
        page[row&511]=(row>>>9)<<24|raw.charCodeAt(p+4)<<16|
          raw.charCodeAt(p+3)<<8|raw.charCodeAt(p+2)
      }
    }
    if(pages.size>=64)pages.delete(pages.keys().next().value)
    pages.set(key,page)
  }
  return page?.[u-20*i+20*(v-20*j)]||0
}

function interpolate(x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z))return null
  const a=x/60-.5,b=z/60-.5,u=Math.floor(a),v=Math.floor(b)
  const fx=a-u,fz=b-v
  let weight=0,area=0,east=0,south=0,grade=0,spread=0,support=0
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity
  for(let k=0;k<4;k++){
    const i=k&1,j=k>>1
    const w=(i?fx:1-fx)*(j?fz:1-fz)
    if(w<.025)continue
    const p=node(u+i,v+j)
    if(!p)continue
    const dx=(p<<24>>24)/240,dz=(p<<16>>24)/240,c=(p>>>16&255)/255
    const q=c*w
    weight+=q
    area+=w
    east+=q*dx
    south+=q*dz
    grade+=q*c
    spread+=q*(dx*dx+dz*dz)
    support=Math.max(support,p>>>24)
    if(w>=.11){
      minX=Math.min(minX,dx)
      maxX=Math.max(maxX,dx)
      minZ=Math.min(minZ,dz)
      maxZ=Math.max(maxZ,dz)
    }
  }
  // Do not interpolate across a photo seam, extrapolate from a remote
  // corner or move a roof when the measured shift is indistinct.
  if(area<.34||maxX-minX>.136||maxZ-minZ>.136)return null
  east/=weight
  south/=weight
  const size=east*east+south*south
  if(size<.043**2)return null
  const variance=Math.max(0,spread/weight-size)
  if(variance>.061**2)return null
  const confidence=grade/weight*(.58+.42*area)*(1-74*variance)
  return confidence>=.376?[east,south,confidence,support]:null
}

// Project a position P as P + slope * (roofY - groundY). Confidence
// describes the local fit and coverage. It is not a probability.
export function flightSlope(x,z){
  const p=interpolate(x,z)
  if(p)p.length=3
  return p
}

// Largest number of contributing plans in one supporting patch.
// Adjacent neighbourhoods can share roofs, so never add their counts.
export function flightSupport(x,z){
  return interpolate(x,z)?.[3]||0
}
