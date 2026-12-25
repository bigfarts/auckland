// Register low front gardens to the same footprint as the wall survey.
// The rows follow the fitted wall coordinates in metres. Their heights
// are local to each root, so stepping a bed down a bank keeps it grounded.
import {bandSurvey} from './architecture-band-plan.js'

// KartaView contributor 40982 and Grab, sequence 3644289, frames 130
// and 131 (23 May 2021). Heights and widths cross-checked against the
// LINZ Auckland 2024 point cloud BA32_4336. These forms stand in for
// mounded foliage and arching straps. The species are not identified.
// Each station records form, along, inward, height and spread radius.
const beds=new Map([
  [4075727,{stamp:1518231096,stations:[
    ['shrub',3.84,-2.24,.774,.428],
    ['shrub',3.76,-2.94,.833,.493],
    ['shrub',3.68,-3.64,1.025,.522],
    ['shrub',3.55,-4.26,.922,.489],
    ['shrub',-.87,-1.29,1.58,.427],
    ['shrub',-.82,-1.96,1.65,.443],
    ['shrub',-.76,-2.61,1.53,.447],
    ['shrub',-.71,-3.22,1.28,.404],
    ['lily',-.31,-1.96,.86,.412],
    ['lily',-.22,-2.66,.91,.441],
    ['lily',-.28,-3.34,.78,.413]
  ]}]
])

export function registeredBed(site,m,place){
  const row=beds.get(m.id)
  if(!row)return false
  const plan=bandSurvey(m.r)
  if(plan?.stamp!==row.stamp)return false
  const [ox,oz,tx,tz]=plan.sections.base
  for(const [form,u,w,height,r] of row.stations){
    const x=ox+tx*u+tz*w,z=oz+tz*u-tx*w
    const margin=r*(form==='shrub'?1.27:1.11)
    if(!site.vacant(x,z,margin))continue
    place(site,form,x,z,height,r,{bed:true,margin,wall:margin+.073,spread:margin,light:7.62})
  }
  return true
}
