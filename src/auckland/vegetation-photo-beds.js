// Register low front gardens to the same footprint as the wall survey.
// The rows follow the fitted wall coordinates in metres. Their heights
// are local to each root, so stepping a bed down a bank keeps it grounded.
import {frontagePlan} from './streetscape-access.js'
import {bandSurvey} from './architecture-band-plan.js'

// KartaView contributor 40982 and Grab, sequence 3644289, frames 108–122, 130
// and 131 (23 May 2021). Heights and widths cross-checked against the
// LINZ Auckland 2024 point cloud BA32_4335 and BA32_4336.
// These forms stand in for
// mounded foliage and arching straps. The species are not identified.
// Each station records form, along, inward, height and spread radius.
const beds=new Map([
  // White palings. Low clumps stand on the street side, leaving a gap
  // at the pedestrian gate. The last two larger masses are behind it.
  [4075709,{yard:true,stations:[
    ['shrub',.044,-6.637,.832,.381],
    ['shrub',.943,-6.756,.958,.443],
    ['shrub',2.783,-6.661,.745,.32],
    ['shrub',5.324,-6.937,1.069,.455],
    ['shrub',6.11,-6.975,1.148,.528],
    ['shrub',6.919,-6.784,.757,.337],
    ['shrub',9.238,-6.836,.688,.316],
    ['shrub',10.495,-6.822,.662,.321],
    ['shrub',11.91,-6.927,.753,.371],
    ['shrub',12.786,-6.996,.885,.431],
    ['shrub',13.548,-6.989,.924,.413],
    ['shrub',10.081,-4.286,1.858,.892],
    ['shrub',12.499,-4.178,3.494,1.252]
  ]}],
  // Higher crowns just behind the cream wall.
  [4075712,{yard:true,stations:[
    ['shrub',.172,-3.848,2.233,.763],
    ['shrub',1.172,-3.794,2.367,.812],
    ['shrub',2.178,-3.917,2.184,.682],
    ['shrub',7.285,-3.79,2.422,.841],
    ['shrub',8.293,-3.656,2.545,.896],
    ['shrub',9.314,-3.776,2.791,.837],
    ['shrub',10.441,-4.019,1.923,.684],
    ['shrub',11.62,-3.945,1.805,.712]
  ]}],
  // Arching leaves inside the stepped screen.
  [4075750,{yard:true,stations:[
    ['lily',.68,-4.869,1.173,.589],
    ['lily',1.424,-4.596,1.361,.748],
    ['lily',6.594,-4.602,1.84,.744],
    ['lily',7.423,-4.749,1.931,.583],
    ['lily',9.786,-4.463,1.076,.594],
    ['lily',10.743,-4.56,1.278,.71]
  ]}],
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
  // Only plant the outside of a surveyed screen if the same yard,
  // including its path and road registration, was installed.
  const base=row.yard?frontagePlan(site.block,m)?.yard?.base:
    plan?.stamp===row.stamp&&plan.sections.base
  if(!base)return false
  const [ox,oz,tx,tz]=base
  for(const [form,u,w,height,r] of row.stations){
    const x=ox+tx*u+tz*w,z=oz+tz*u-tx*w
    const margin=r*(form==='shrub'?1.27:1.11)
    if(!site.vacant(x,z,margin))continue
    place(site,form,x,z,height,r,{bed:true,margin,wall:margin+.073,spread:margin,light:7.62})
  }
  return true
}
