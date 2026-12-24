// Close and distant instances share the same 2 cm stem coordinates.
// Match the original footprint before shrinking it. This also prevents
// narrowing an already corrected regional page a second time.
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
  const cells={spread:unpack(altoPages[id],unpack(spreadPages[id])),habit:unpack(habitPages[id])}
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
  const {spread:cells,habit}=page(i,j)
  if(!cells&&!habit)return
  for(let k=0;k<stem.length;k+=4){
    if(kind[k]!==1||stem[k+3]<5||stem[k+3]>=13)continue
    const u=Math.round(stem[k]*50)-i*60000,v=Math.round(stem[k+2]*50)-j*60000
    if(u<0||u>=60000||v<0||v>=60000)continue
    const key=u*65536+v,shape=habit?.get(key),entry=cells?.get(key)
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
