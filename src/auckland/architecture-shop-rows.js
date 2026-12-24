// A run of tenants perpendicular to its postal street. Parking stripes
// and lane polygons establish the public side. Coupled wall offsets
// keep the roofs, sheltered walk, signage and collision edges together.
// See scripts/auckland/shop-rows.md. Distances are in metres.
import {eaveStamp} from './architecture-eaves.js'

const courts=new Map([
  [3681610,{stamp:2593561051,edge:3,end:4,turn:2,street:29175878,aisle:985100901,
    units:4,inset:{2:1.67,3:2.31},deck:3.78,returnDeck:3.73}],
  [3821716,{stamp:1393667194,edge:4,end:3,street:147835737,aisle:517197965,
    units:4,inset:{4:1.82},deck:3.84,apron:3.12,apronEnd:3.08,
    // Surveyed return to the public path. Along the eave from its
    // centre, then out towards the stalls. The two dark strips meet
    // the road and the first parking bay respectively.
    returns:[
      [true,[[-23.58,-9.54],[-20.88,-9.54],[-20.88,8.33],[-23.58,8.33]]],
      [true,[[-16.54,2.98],[-13.46,2.98],[-13.46,8.33],[-16.54,8.33]]],
      [false,[[-21.13,-9.54],[-16.39,-9.54],[-14.76,-1.91],[-14.41,-1.82],
        [-14.41,3.14],[-15.84,3.39],[-16.33,3.91],[-16.41,8.33],[-21.02,8.33]]]
    ]}]
])

export function surveyedCourt(r){
  const row=courts.get(r[0])
  if(row&&eaveStamp(r)===row.stamp&&!r[9]&&!r[10]?.length&&!r[11]?.length)return row
}

// The existing hardstand stops at the edge of the marked stalls.
// Seal the observed gap to the eave over the public walkway.
export function courtApron(m,outer,pads){
  const q=surveyedCourt(m.r)
  if(!q?.apron)return
  const {x,z,u,v,cx,cz,nx,nz}=outer[q.edge]
  const point=(x,z,d)=>[x+nx*d,z+nz*d]
  // The seal runs around the far corner and meets the mapped lot three
  // metres beyond the roof. Keep the standing surface under that return.
  const end=q.apronEnd||0,a=u+nz*end,b=v-nx*end
  pads.push({points:[point(x,z,-.22),point(a,b,-.22),point(a,b,q.apron),point(x,z,q.apron)],sealed:true})
  for(const [sealed,ring] of q.returns||[]){
    const points=ring.map(([s,d])=>point(cx+nz*s,cz-nx*s,d))
    pads.push({points,sealed})
  }
}
