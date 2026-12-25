// Indirect light needs the shape of the overhangs, independently of
// which detail level of a building is visible to the camera. Compile
// local survey rectangles and curved plans into light-grid footprints
// once. Repeated survey IDs can have different axes on adjoining wings.
import {stageVolumes} from './architecture-bandstands-plan.js'
import {houseVolumes} from './university-house-plan.js'
import {libraryVolumes} from './university-library-plan.js'
import {glennVolumes} from './university-glenn-plan.js'
import {scienceVolumes} from './university-science-plan.js'
import {clockVolumes} from './university-clock-volumes.js'
import {rotundaVolumes} from './vegetation-rotunda-volume.js'
import {publicVolumes} from './architecture-public-volumes.js'
import {symondsCanopy} from './terrain-wellesley-cut.js'

const survey=new Map()

export function localVolumes([x,z,angle],shapes){
  const volumes=[]
  const c=Math.cos(angle),s=Math.sin(angle)
  for(const shape of shapes){
    const [u,v,right,back]=shape
    const [bottom,top]=shape.slice(-2)
    const ring=Array.isArray(u)?u:[[u,v],[u,back],[right,back],[right,v]]
    const X=ring.map(([u,v])=>x+c*u-s*v)
    const Z=ring.map(([u,v])=>z+s*u+c*v)
    const path=X.flatMap((px,i)=>[px,Z[i]])
    volumes.push({path,bottom,top,x:Math.min(...X),z:Math.min(...Z),
      east:Math.max(...X),south:Math.max(...Z)})
  }
  return volumes
}

function include(records){
  for(const [id,axis,shapes] of records){
    const volumes=survey.get(id)??[]
    volumes.push(...localVolumes(axis,shapes))
    survey.set(id,volumes)
  }
}

include(houseVolumes)
include(libraryVolumes)
include(glennVolumes)
include(scienceVolumes)
include(clockVolumes)
include(rotundaVolumes)
include(stageVolumes)
include(publicVolumes)

// Keep the gap between the two Symonds Street covers. Their edges are
// skewed to the carriageway and rise independently along the bridge.
for(const side of [-1,1]){
  const {half,roof}=symondsCanopy(side)
  const corner=(f,r)=>{
    const [x,,z]=roof(f,r)
    return [x,z]
  }
  const spans=[]
  for(let i=0;i<4;i++){
    const a=i/4,b=(i+1)/4,h=roof((a+b)*.5,0)[1]
    const ring=[corner(a,-half),corner(b,-half),corner(b,half),corner(a,half)]
    spans.push([ring,h-.218,h])
  }
  include([[side<0?3919416:3919415,[0,0,0],spans]])
}

// The Northern Underpass shelter is drawn as street furniture. Its
// old survey outline is omitted from the regional buildings altogether.
include([[null,[1884.25,-526.4,Math.atan2(-34.5,-34.25)],[
  [25.88,-5.8,30.812,3.042,39.076,39.285]
]]])
export const campusShelters=survey.get(null)

// An empty array deliberately suppresses a superseded survey outline.
// Undefined keeps the existing ground-up extrusion and all roof layers.
export const campusVolumes=id=>survey.get(id)
