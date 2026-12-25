// Close and distant instances share the same 2 cm stem coordinates.
// Match the original footprint before shrinking it. This also prevents
// narrowing an already corrected regional page a second time.
import {roofLeans} from './vegetation-roof-crowns.js'
import {leanPages} from './vegetation-lean-data.js'
import {habitPages} from './vegetation-habit-data.js'
import {altoPages} from './vegetation-alto-data.js'
import {spreadPages} from './vegetation-spread-data.js'

const seen=new Map()
function page(i,j){
  const key=i*1024+j
  if(seen.has(key))return seen.get(key)
  const id=i+'_'+j
  function unpack(text,cells){
    if(!text)return cells
    cells??=new Map()
    const bits=atob(text)
    const word=n=>bits.charCodeAt(n)+256*bits.charCodeAt(n+1)
    for(let n=0;n<bits.length;n+=8){
      const address=word(n)+65536*word(n+2)
      cells.set(address,word(n+4)+65536*word(n+6))
    }
    return cells
  }
  let lean
  if(leanPages[id]){
    const bytes=Uint8Array.from(atob(leanPages[id]),c=>c.charCodeAt(0))
    const view=new DataView(bytes.buffer)
    lean=new Map()
    for(let n=0;n<bytes.length;n+=12)
      lean.set(view.getUint32(n,true),bytes.subarray(n+4,n+12))
  }
  if(roofLeans[id])for(const [u,v,...bytes] of roofLeans[id]){
    lean??=new Map()
    const cell=u*65536+v
    if(!lean.has(cell))lean.set(cell,bytes)
  }
  const cells={lean,spread:unpack(altoPages[id],unpack(spreadPages[id])),habit:unpack(habitPages[id])}
  if(seen.size>=64)seen.delete(seen.keys().next().value)
  seen.set(key,cells)
  return cells
}

const signature=(h,x,z)=>h+(x<<8)+(z<<16)
const scale=entry=>entry&0x8000000?.7:entry&0x4000000?.9:.8
// The top two bits of a habit record encode a separate size only when
// no earlier contraction was accepted for that tree.
export const habitWidth=code=>1-.1*(code>>>6)
const forms=['road-verge','road-plane','road-lime']

// Large, isolated crowns. Match the original root, height, both radii,
// both lean components and growth habit before rotating the lean.
// Run before the usual contact and clearance checks at walking distance.
const sameStem=(r,h,x,z,dx,dz,kind)=>r[0]===h&&r[1]===x&&r[2]===z&&r[3]===dx&&r[4]===dz&&r[5]===kind
export function surveyedLean(t,treeForm){
  if(t.h<11.4||t.h>25.4||t.kind!==0||t.form||t.tagged||t.beside||t.reference||t.grove||t.bank||
     t.avenue||t.deck||t.berm||t.wet||t.pit!==undefined||t.vault!==undefined||t.well||t.inferred)return t
  const i=Math.floor(t.x/1200),j=Math.floor(t.z/1200)
  const x=(t.x-i*1200)*50,z=(t.z-j*1200)*50
  const r=page(i,j).lean?.get(x*65536+z)
  if(!r||x%50!==25||z%50!==25)return t
  const form=treeForm(t),kind=form==='broad'?0:form==='lime'||form==='plane'?1:-1
  if(!sameStem(r,Math.round(t.h*4),Math.round(t.rx*10),Math.round(t.rz*10),
     Math.round(t.dx*12+128),Math.round(t.dz*12+128),kind))return t
  return {...t,dx:(r[6]-128)/12,dz:(r[7]-128)/12}
}

// A hedge, a roof edge or the next tree can inflate the apparent radius
// of a roadside canopy. Retain the original root, lean, top and branch
// form. Apply only the confirmed contraction after clearance fitting.
export function surveyedSpread(t,treeForm){
  if(!t.raised||!t.beside||t.kind!==0||t.h<4.9||t.h>=13||t.form||t.tagged||
      t.reference||t.grove||t.berm||t.avenue||t.pit!==undefined||t.vault!==undefined||t.well)return t
  const i=Math.floor(t.x/1200),j=Math.floor(t.z/1200)
  // Match canopy-records.mjs exactly, including half cells on negative
  // coordinates. Rounding the world coordinate first can shift a stem.
  const x=Math.round((t.x-i*1200+24)*50)-1200,z=Math.round((t.z-j*1200+24)*50)-1200
  const {spread,habit}=page(i,j),key=x*65536+z
  const width=spread?.get(key),shape=habit?.get(key)
  if(!width&&!shape)return t
  const size=signature(Math.round(t.h*4),Math.round(t.rx*10),Math.round(t.rz*10))
  const form=treeForm(t)
  if(shape&&(shape&0xffffff)===size&&form===forms[shape&0x20000000?2:1])
    t={...t,streetHabit:shape>>>24}
  if(!width||(width&0xffffff)!==size||form!==forms[width>>24&3])return t
  return scaledCrown(t,scale(width))
}

export function scaledCrown(t,f){
  if(f===1)return t
  const fittedAxes=t.fittedAxes?.slice()
  if(fittedAxes)for(const k of [0,2,8,10])fittedAxes[k]*=f
  return {...t,rx:t.rx*f,rz:t.rz*f,fittedAxes}
}

// The same evergreen test drives the mid-range instances and the
// distant calendar. Widths are compared before any spread correction.
export const regionalHabits=(i,j)=>page(i,j).habit
export function keepsLeaves(habits,x,z,h,rx,rz){
  const shape=habits.get(x*65536+z)
  return !!(shape&0x10000000)&&(shape&0xffffff)===signature(h,rx,rz)
}

export function regionalSpread(i,j,{stem,spread,kind}){
  const {spread:cells,habit,lean}=page(i,j)
  if(!cells&&!habit&&!lean)return
  for(let k=0;k<stem.length;k+=4){
    const h=stem[k+3]
    const tall=lean&&h>=11.25&&h<=25.5&&kind[k]<2&&!(kind[k+1]&112)
    if(!tall&&(kind[k]!==1||h<5||h>=13))continue
    const u=Math.round(stem[k]*50)-i*60000,v=Math.round(stem[k+2]*50)-j*60000
    if(u<0||u>=60000||v<0||v>=60000)continue
    const key=u*65536+v
    if(tall){
      const r=lean.get(key)
      if(r&&sameStem(r,h*4,spread[k],spread[k+1],spread[k+2],spread[k+3],kind[k])){
        spread[k+2]=r[6]
        spread[k+3]=r[7]
      }
      if(kind[k]!==1||h>=13)continue
    }
    const shape=habit?.get(key),entry=cells?.get(key)
    if(!shape&&!entry)continue
    const size=signature(stem[k+3]*4,spread[k],spread[k+1])
    let f=1
    if(shape&&(shape&0xffffff)===size){
      if(shape&0x10000000)kind[k]=0
      f=habitWidth(shape>>>24)
    }
    if(entry&&(entry&0xffffff)===size)f*=scale(entry)
    if(f===1)continue
    spread[k]=Math.round(spread[k]*f)
    spread[k+1]=Math.round(spread[k+1]*f)
  }
}
