// The loose line layer omits the original way numbers. Match its entire
// ordered path in regional decimetres. This also handles the multiple
// copies of a path stored at the meeting point of several survey sheets.
import encoded from './streetscape-fence-data.js'

let entries
function read(){
  const bytes=atob(encoded),a=new Uint8Array(bytes.length)
  for(let i=0;i<bytes.length;i++)a[i]=bytes.charCodeAt(i)
  return new DataView(a.buffer)
}

export function fenceRecord(k,path,x,z){
  if(k<4||k>6)return 0
  let h=k
  for(let i=0;i<path.length;i+=2){
    h=Math.imul(h^(x*10+path[i]),16777619)
    h=Math.imul(h^(z*10+path[i+1]),16777619)
  }
  h>>>=0
  entries??=read()
  let left=0,right=entries.byteLength/6-1
  while(left<=right){
    const i=(left+right)>>>1
    const id=entries.getUint32(i*6,true)
    if(id===h)return entries.getUint16(i*6+4,true)
    if(id<h)left=i+1
    else right=i-1
  }
  return 0
}

// Low five bits are an estimated decimetre crest. The following three
// restore extra wall / panel types and identify probable pasture runs.
// Upper byte is a named colour where OSM provides one.
const colours=[0,0x97332a,0x765442,0x8a8c88,0x436486,0xe7e6df,0x272b2b]
export function fenceTint(record){
  return colours[record>>8]
}

export function fenceKind(k,spec,record){
  if(k===8||k===10)return 'rail'
  const type=(record>>5)&7
  if(type===1||spec==='stone'||spec==='dry_stone'||spec==='rock')return 'basalt'
  if(type===2||spec==='brick')return 'brick'
  if(type===3||spec==='concrete_block')return 'block'
  if(type===5||spec==='net')return 'net'
  if(type===6||spec==='glass')return 'glass'
  if(type===7||spec==='palisade'||spec==='wrought_iron')return 'palisade'
  if(k!==4)return spec==='wood'?'sleeper':'wall'
  if(type===4&&!spec)return 'stock'
  switch(spec){
    case 'electric':case 'barbed_wire':case 'split_rail':
    case 'post_and_rail':case 'knee_rail':case 'picket':return spec
    case 'slatted':return 'slat'
    case 'bars':case 'steel':return 'steel'
    case 'corrugated_metal':return 'sheet'
    case 'wall':case 'concrete':return 'wall'
  }
  return /wire|chain|farm/i.test(spec)?'wire':/metal|rail/i.test(spec)?'steel':'timber'
}

export function fenceHeight(k,h,kind,record,mesh){
  if(h)return h
  if(mesh?.sport)return mesh.h
  const measured=(record&31)/10
  if(measured)return measured
  if(mesh)return mesh.h
  if(kind==='knee_rail')return .545
  if(kind==='electric')return 1.011
  if(kind==='stock'||kind==='barbed_wire'||kind==='split_rail')return 1.125
  return k===6?.777:k===8?.69:k===10?1:k===4?1.278:1.121
}
