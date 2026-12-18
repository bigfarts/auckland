// Māngere Town Centre, Waddon Place. LINZ Auckland urban 2024–25
// 7.5 cm orthophoto BB32_1000_0509, 2024 point cloud and mapped
// crossings 1203866952–1203867005. All lengths are metres along or
// normal to the shopping street. A shared row edge drives the paint,
// planted islands and clearances for the parked vehicles.
import {hash} from './world.js'

const x0=4166.849,z0=12752.26,a=Math.atan(.13824)
const c=Math.cos(a),s=Math.sin(a)
export const waddonPoint=(u,v)=>[x0+u*c-v*s,z0+u*s+v*c]
export const waddonLocal=(x,z)=>[(x-x0)*c+(z-z0)*s,(z-z0)*c-(x-x0)*s]
export const byWaddon=b=>Math.abs(b.cx-4156)<b.size*.5+162&&Math.abs(b.cz-12759)<b.size*.5+61
export function waddonFrame(g){g.transform(c,s,-s,c,x0,z0)}

// start, end and number of zebra stripes immediately beyond the island.
// Breaks at the building and central raised crossing are intentional.
export const northWalk=[
  [-108.7,-79.46,10],[-71.95,-62.3,8],[-55.4,-45.35,9],
  [-38.45,-28.75,8],[-21.75,-11.8,8],[-4.9,4.65,9],
  [12.35,22.1,7],[28.55,38.1,10,46.64],
  [60.83,64.45,8],[71.85,81.5,8],[88.6,98.55,8],
  [105.3,115.03,10],[124.5,132.95,0]
]
export const southWalk=[
  [-121.63,-112.36,8],[-105.1,-95.42,8],[-88.03,-79.25,8],
  [-71.95,-62.34,8],[-55.41,-45.36,8],[-38.42,-28.83,8],
  [-21.58,-11.8,8],[-4.9,4.65,8],[12.16,22.06,13],[32.98,47.4,0],
  [60.82,64.72,8],[71.6,81.5,8],[88.5,98.56,8],
  [105.43,115.03,7],[121.43,131.22,7,137.05]
]

// Back line, first and last divider, stalls on each side of the back
// line. Half rows stop short of the trolley return or planting pocket.
const rows=[]
function row(u,v,d,n,left=n,right=n){
  rows.push({u,v,d,n,left,right})
}
for(const u of [-83.91,-67.17,-50.43,-33.62,-16.85,-.12,16.68,33.41,76.66,93.4,110.2]){
  const l=u===-67.17||u===93.4?5:7
  const r=u===-67.17?5:u===110.2?6:7
  row(u,-4.407,-2.701,7,l,r)
}
for(const u of [-116.95,-100.53,-83.94,-67.22,-50.43,-33.62,-16.87,-.15,16.64]){
  const n=u< -74?4:7
  if(u< -74)row(u,12.406,2.511,n)
  else if(u===-67.22)row(u,12.482,2.581,6,5)
  else row(u,12.482,2.581,n)
}
for(const u of [76.66,93.4,110.29,126.87])row(u,12.565,2.598,7)
export const waddonRows=rows

// Paired spaces with the closed ends on the painted centre line. The
// cart return on the upper eastern bank displaces four spaces.
export function* waddonBays(){
  for(const {u,v,d,left,right} of rows){
    for(const sign of [-1,1])for(let i=0;i<(sign<0?left:right);i++){
      const w=4.728
      const y=v+i*d
      const end=u+w*sign
      yield {
        u,v:y+.5*d,sign,
        frame:[[end,y],[u,y],[u,y+d],[end,y+d],[end,y]]
      }
    }
  }
}

export function bayInSheet(s,frame){
  return frame.flatMap(([u,v])=>{
    const [x,z]=waddonPoint(u,v)
    return [(x-s.x)*10,(z-s.z)*10]
  })
}

const beds=[]
function bed(l,r,v,width,round=false,angle=0){
  const [x,z]=waddonPoint((l+r)*.5,v)
  const w=width*.5
  beds.push({x,z,tx:Math.cos(a+angle),tz:Math.sin(a+angle),length:r-l,width,strip:true,style:1,low:true,
    profile:[-w,w,-w,w],corner:round?w-.048:.122,key:hash(x,z,9035119)})
}
for(const row of [northWalk,southWalk])for(const [l,r] of row){
  if(r-l<6||r-l>11)continue
  bed(l+.064,r-.064,row===northWalk?-.117:9.242,1.407,true)
}
// Interrupted strips of planting at the back of each southern row.
bed(-154.511,-146.606,19.98,1.207,false,.4586)
// The narrow western strips follow the measured pairs of stems. Shift
// the second double planting by 5 cm to clear the larger trunk flare.
for(const [u,v] of [[-134.041,23.136],[-116.95,23.136],[-100.53,23.086],[-83.94,23.396]])
  bed(u-4.093,u+4.093,v,1.208)
bed(-69.94,-63.53,29.39,1.177)
bed(35.061,36.296,30.917,1.16)
for(const u of [-50.43,-33.62,-16.87,-.15,16.64,76.66,93.4,110.29,126.87])
  bed(u-4.096,u+4.096,u<80?31.416:31.536,1.099)
export const waddonBeds=beds
