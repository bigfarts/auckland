// Evidence describes the same plan in several surveys. It cannot certify
// the age of today's walls, extensions, paint or individual windows.
import {translatedSource} from './architecture-placement.js'
import {datedStyle} from './architecture-interval.js'
import {historyPages} from './architecture-history-data.js'
import {structureStamp} from './architecture-plan-stamp.js'
import {characterDetails} from './architecture-character.js'
import {evidence} from './architecture-evidence.js'
import {appearanceFor} from './architecture-appearance.js'

const cache=new WeakMap()
function page(s){
  if(cache.has(s))return cache.get(s)
  const data=historyPages[s.x/1200+'_'+s.z/1200]
  if(!data){cache.set(s,null);return}
  const str=atob(data),rows=new Map()
  let k=0,id=0
  const read=()=>str.charCodeAt(k++)
  while(k<str.length){
    let delta=0,shift=0,part
    do{
      part=read()
      delta|=(part&127)<<shift
      shift+=7
    }while(part&128)
    id+=delta>>>3
    const stamp=(read()|read()<<8|read()<<16|read()<<24)>>>0
    rows.set(id,{stamp,era:delta&7})
  }
  cache.set(s,rows)
  return rows
}

export function roofHistory(m){
  const {s,r}=m
  if(!s||r[0]<=0||r[6]!==1||r[7]>2||r[10]?.length||r[11]?.length)return
  const q=page(s)?.get(r[0])
  if(!q)return
  if(q.stamp===structureStamp(r))return q.era
  const source=translatedSource(r,s)
  if(source&&q.stamp===structureStamp(source))return q.era
}

// The numbers below name survey groups, independent of neighbourhood.
// They only constrain a prior when the present geometry is compatible.
// The surrounding building stock still guides small architectural details.
export function historicalStyle(m,p,era){
  if(!era||p.shed||m.r[6]!==1)return
  const [,,,wall,peak,,,levels,shape]=m.r
  const known=appearanceFor(m.id)
  if(known?.finish||known?.wall!=null||levels>2||wall>76||wall<23||shape>2)return
  if(era===5){
    // Bare ground through 2000. Keep established heritage districts
    // and any already contemporary treatment.
    if(p.family||p.modern||p.eraStyle==='recent')return
    return 'recent'
  }
  if(levels!==1||wall>45||peak-wall<8||!shape)return
  const q=evidence(m)
  if(era===1){
    // A pre-1950 silhouette still recognisable in three later flights.
    if(p.old||q.pitch<.238||q.infill>.43)return
    return q.pitch>.448&&q.heritage>.526&&wall>=34&&!p.brick?'villa':'bungalow'
  }
  if(era===2){
    // Already present in the 1950–60 survey. Keep earlier features when
    // the first usable flight does not distinguish older housing stock.
    if(p.old||p.eraStyle==='postwar'||wall>42||q.pitch<.212||p.family&&p.family!==5)return
    return 'postwar'
  }
  if(era===3){
    // An open plot in the 1950–60 survey and a persistent roof by 1975.
    if(p.family||wall>43||q.area<79||q.pitch>.499)return
    const style=q.width<9.6&&q.pitch>.345&&q.area<137?'postwar':'ranch'
    if(p.eraStyle!==style)return style
  }
  // A strong 1975 match alone only rules against a recent-build prior.
  if(era===4&&p.modern&&p.eraStyle==='recent'&&!p.family&&q.area>=81&&q.pitch<=.45)return 'ranch'
}

// Keep the roof, chimney evidence, cladding colour and access plan from
// the original draws. Decide the street-facing woodwork and glazing
// afterwards so a dated opening cannot change the distant shell.
export function datedDetails(m,base,live=m){
  const era=roofHistory(m)
  const style=era?historicalStyle(m,base,era):datedStyle(live)
  if(!style)return base
  const modern=style==='recent',bungalow=style==='bungalow'
  const old=style==='villa'||bungalow
  const period=old?style:modern?'modern':base.brick?'brick':'bevel'
  const p={...base,...characterDetails(m,period),period,modern,old,bungalow,
    eraStyle:old?null:style}
  // Ground-to-roof change can inform joinery. It says nothing about
  // eave widths, extra storeys or an overhanging deck. Keep the form
  // used to place the roof and outline before dating the openings.
  if(!era){
    p.shellForm=base
    p.pavilion=base.pavilion
  }
  if(old){
    p.trim=[0xebe9d9,0xf0efe6,0xe9e8df][p.salt%3]
    p.frame=p.salt%5?p.trim:0x405047
  }
  if(modern){
    p.frame=p.trim=[0x364044,0x454743,0x333436,0x26272a][p.salt%4]
    p.cedar=p.accent=0x926747
    p.surround=p.salt%3?p.frame:p.cedar
  }
  return p
}
