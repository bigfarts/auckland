// Some detached classroom blocks and prefab rooms have a house-type
// outline in the survey. The land-use raster also includes hospitals and
// universities, so a single education cell does not identify a school.
const teaching=/\b(?:school|pre-?school|college|kura|wharekura|k[ōo]hanga|kindergarten|kindy|puna reo|montessori|early (?:learning|childhood)|childcare|intermediate|grammar|kaupapa m[āa]ori|education network)\b/iu
const other=/\b(?:caretaker|house|homestead|residence|residential|church|scouts?|museum|dance|driving|cricket|sports? club|hospital|medical|clinic|dental|retirement|apartments?)\b/iu
const wing=/^(?:[a-z0-9]+ block|staffroom|classrooms?|hall|library|common room(?: & IT support)?|whare|horticulture)$/iu
const cache=new WeakMap()

function named(name){
  return typeof name==='string'&&teaching.test(name)&&!other.test(name)
}
export {named as schoolName}

function infer(m,region){
  const title=m.r[9]
  if(named(title))return title
  if(title&&!wing.test(title))return ''
  const {x,z}=m
  if(region?.zone?.(x,z)!==10||typeof region.houses!=='function')return ''
  // Require most of the building, rather than one corner, to sit on
  // campus. The centre may fall on a 4 m land-use boundary.
  const dx=(m.c-m.a)*.23,dz=(m.d-m.b)*.23
  if((region.zone(x-dx,z)===10)+(region.zone(x+dx,z)===10)+
     (region.zone(x,z-dz)===10)+(region.zone(x,z+dz)===10)<3)return ''
  let best=82*82,name=''
  for(const n of region.houses(x,z,82)){
    if(n.id===m.id||!named(n.r[9])||region.zone(n.x,n.z)!==10)continue
    const d=(n.x-x)**2+(n.z-z)**2
    if(d>=best)continue
    // Do not carry the use over a dividing road or a residential lot.
    const land=region.zone((x+n.x)*.5,(z+n.z)*.5)
    if(land!==10&&land!==4&&land!==7)continue
    best=d
    name=n.r[9]
  }
  return name
}

// Limit the override to domestic records. Ordinary k7 schools, sheds,
// shelters and purpose-built sports halls keep their existing treatment.
export function schoolTitle(m,region){
  if(m.r[6]!==1&&m.r[6]!==2)return ''
  if(!region)return named(m.r[9])?m.r[9]:''
  let hit=cache.get(m)
  if(hit===undefined){
    hit=infer(m,region)
    cache.set(m,hit)
  }
  return hit
}

export const schoolBuilding=(m,region)=>!!schoolTitle(m,region)
