import {readIndex} from '../auckland/archive.js'
import {forEachStreet} from '../auckland/streetscape-road-register.js'
import {coordinateQuery,coordinateText} from '../auckland/coordinates.js'

const forms={rd:'road',ave:'avenue',st:'street',dr:'drive',tce:'terrace',pl:'place',
  pde:'parade',ln:'lane',cres:'crescent',hwy:'highway',ct:'court',blvd:'boulevard'}
function normal(value){
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g,'')
    .replace(/[^a-z0-9]+/g,' ').trim().replace(/\bmt\b/g,'mount').replace(/\bharbor\b/g,'harbour')
    .replace(/(\S) (rd|ave|st|dr|tce|pl|pde|ln|cres|hwy|ct|blvd)\b/g,(_,p,s)=>p+' '+forms[s])
}

export function directory(names,read=readIndex){
  const list=[],packets=new Map()
  const add=(type,name,sub,x,z,count=0,id)=>{
    const key=normal(name),full=key+' '+normal(sub)
    list.push({type,name,sub,x,z,count,streetId:id,key,full})
  }
  for(const [name,,x,z,count] of names.areas)add('suburb',name,'Auckland',x,z,count)
  forEachStreet(names,([name,sub,x,z,count],id)=>add('street',name,sub||'Auckland',x,z,count,id))
  for(const [name,,x,z] of names.landmarks)add('place',name,'Place',x,z)
  function numbers(id){
    const i=id%128
    if(!packets.has(i)){
      if(packets.size>=16)packets.delete(packets.keys().next().value)
      packets.set(i,read('numbers/'+i).catch(error=>{packets.delete(i);throw error}))
    }
    return packets.get(i)
  }
  return async (text,centre)=>{
    const point=coordinateQuery(text)
    if(point)return point.outside?[]:[{...point,name:coordinateText(point.x,point.z),sub:'Coordinates',type:'point'}]
    const match=/^(?:\d+[a-z]?\s*\/\s*)?(\d+[a-z]?)\s+(.+)$/i.exec(text.trim())
    const term=normal(match?match[2]:text)
    if(!term)return []
    const words=term.split(' '),rank=[]
    for(const r of list){
      if(match&&(r.type!=='street'||!r.count)||!words.every(w=>r.full.includes(w)))continue
      let score=r.key===term||r.full===term?1100:r.full.startsWith(term)?700:r.key.startsWith(words[0])?410:0
      score+=r.type==='suburb'?86:r.type==='street'?32:0
      score+=Math.min(47,Math.sqrt(r.count))-.54*r.name.length
      score-=Math.min(72,Math.hypot(centre.x-r.x,centre.z-r.z)/230)
      rank.push({r,score})
    }
    rank.sort((a,b)=>b.score-a.score)
    if(!match)return rank.slice(0,12).map(a=>a.r)
    // Wait for a street name before touching address packets. Each packet
    // contains only a small shard of the regional number index.
    if(term.length<3)return []
    const rows=rank.slice(0,12)
    const pages=await Promise.all(rows.map(a=>numbers(a.r.streetId)))
    const hits=[]
    for(let j=0;j<rows.length;j++){
      const r=rows[j].r,values=pages[j][r.streetId]||[]
      for(let k=0;k<values.length;k+=3){
        if(String(values[k]).toLowerCase()!==match[1].toLowerCase())continue
        hits.push({...r,name:values[k]+' '+r.name,type:'address',road:r.name,x:r.x+values[k+1],z:r.z+values[k+2]})
        break
      }
    }
    return hits
  }
}
