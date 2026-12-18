// Derived from the July 2026 Auckland Council character overlay. The
// classifications are neighbourhood evidence, not per-property dates.
// See scripts/auckland/architecture-character.py and public/credits.txt.
import {characterData} from './architecture-character-data.js'
import {noise,clamp} from './world.js'
import {suburbanStyle} from './architecture-epochs.js'

const pages=new Map()
function indices(source){
  const raw=atob(source)
  const page=new Map()
  let offset=0
  for(let i=0;i<raw.length;){
    let code=0,shift=0,byte
    do{
      byte=raw.charCodeAt(i++)
      code|=(byte&127)<<shift
      shift+=7
    }while(byte&128)
    offset+=code>>>4
    page.set(offset,code&15)
  }
  return page
}

export function localCharacter(x,z){
  // Only occupied two-metre bins are stored. Border cells are assigned
  // by the same footprint-bounds centre in the survey script.
  const u=Math.floor(x*.5+1e-6),v=Math.floor(z*.5+1e-6)
  const i=Math.floor(u/600),j=Math.floor(v/600)
  const id=(i+512)*1024+j
  let page=pages.get(id)
  if(page===undefined){
    const src=characterData[i+'_'+j]
    page=src?indices(src):null
    pages.set(id,page)
  }
  return page?.get((v-j*600)*600+u-i*600)||0
}

// Give the measured form the final say. A high-rise in a conservation
// area is still a high-rise and a flat-roof extension does not become a
// peaked timber house. Profile probabilities vary by broad building era.
export function characterPeriod(m,family,pitch,red,r,tile){
  const r0=m.r
  const wall=r0[3],rise=r0[4]-wall,n=r0[7],shape=r0[8]
  if(n>2||wall>83||wall<21)return null
  if(family===6&&n===1&&wall<42)return 'bungalow'
  if(family===5){
    if(!shape||shape===3||pitch<.189)return tile<.81?'bevel':'modern'
    if(tile<(red?.774:.436))return 'brick'
    if(n===1&&rise>13&&r<.253)return 'bungalow'
    return r<.889?'bevel':'modern'
  }
  if(!shape||shape===3||rise<7)return null
  const terraced=r0[6]===2
  const timber=family===1||family===8
  const garden=family===2
  const early=family===3
  const california=family===4
  const tram=family===9
  const weight=timber?.971:garden?.824:california?.937:early?.754:tram?.934:.812
  if(r>weight-(terraced?.096:0)-(wall<24?.238:0))return null
  // Higher main roof pitch and narrow elevated rooms support the
  // Victorian type. Allow overlap with lower-pitched transitional villas.
  const threshold=timber?.244:garden?.118:california?-.189:tram?.096:.108
  const inclination=california?1.286:1.873
  const p=clamp(threshold+(pitch-.292)*inclination+(r0[4]>68?.091:0)-
    (red?.147:0)-(wall<26?.19:0),california?.045:.098,california?.341:.968)
  if(garden&&red&&pitch<.377&&tile>.697)return 'brick'
  return tile<p?'villa':'bungalow'
}

export function characterDetails(m,period){
  const family=localCharacter(m.x,m.z)
  const q=noise(m.x,m.z,m.id+1863)
  const [,,,wall,,,,n,shape]=m.r
  const narrow=Math.min(m.c-m.a,m.d-m.b)<10.731&&Math.max(m.c-m.a,m.d-m.b)<17.9
  const small=n===1&&narrow&&wall<39
  const cottage=period==='bungalow'&&(family===6||small&&q<(family===3?.638:family===4?.31:.117))
  const craft=period==='bungalow'&&!cottage&&(family===4||family===9||q<.56)
  const pavilion=period!=='villa'&&period!=='bungalow'&&period!=='shed'&&n<3&&
    (family===5&&(!shape||shape===3||q<.639)||period==='bevel'&&(!shape||shape===3)&&q<.64)
  const eraStyle=family||cottage||craft||pavilion?null:suburbanStyle(m,period)
  return {family,cottage,craft,pavilion,eraStyle}
}
