// Signed source IDs include negative, compound OSM outline references.
// Six bytes represent these exactly. The original four-byte signatures
// continue to protect the complete wall plan and approach geometry.
export function* approachRecords(text,lawn=false){
  if(!text)return
  const data=Uint8Array.from(atob(text),c=>c.charCodeAt(0))
  const v=new DataView(data.buffer),stride=lawn?10:12
  if(data.length%stride)return
  for(let i=0;i<data.length;i+=stride){
    const id=v.getUint32(i,true)+v.getInt16(i+4,true)*4294967296
    const stamp=v.getUint32(i+6,true)
    yield lawn?{id,stamp,lawn}:{id,stamp,code:v.getUint16(i+10,true)}
  }
}

// Bind exact IDs once per loaded sheet. A duplicate owner, missing
// building or stale approach cannot borrow a neighbour's evidence.
export function approachReader(records,lawns){
  const cache=new WeakMap()
  return ({s,r})=>{
    if(!s?.b)return
    let page=cache.get(s)
    if(page===undefined){
      const key=s.i+'_'+s.j
      page=null
      if(records[key]||lawns?.[key]){
        page=new Map()
        for(const q of approachRecords(records[key]))page.set(q.id,q)
        // A recorded walk takes precedence even when its stamp is stale.
        if(lawns)for(const q of approachRecords(lawns[key],true))if(!page.has(q.id))page.set(q.id,q)
        for(const row of s.b){
          const pick=page.get(row[0])
          if(pick)pick.row=pick.row===undefined?row:null
        }
      }
      cache.set(s,page)
    }
    const pick=page?.get(r[0])
    if(pick?.row===r)return pick
  }
}
