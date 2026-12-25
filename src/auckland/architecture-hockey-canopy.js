// Continuous low roof, two short rising hips and the high fold above
// the Cello 1 grandstand. The west lip returns upward beyond a gutter.
import {hockeyEdge as edge} from './architecture-hockey-centre-plan.js'

const top=0xdfdfdc,liner=0xd1d0c8,rim=0x394040,join=0x747c7e
const change=-34.5,gutter=-33.47,peak=-54.58
const low=v=>40.58-.0785*(v-change)
const high=v=>40.58-.1735*(v-change)
export function hockeyRoof(u,v){
  if(v>gutter)return low(gutter)+.101*(v-gutter)
  return Math.max(low(v),Math.min(high(v),high(v)+(u-6.26)*.416,high(v)+(32.97-u)*.416))
}

// Each light has a raised corner. The diagonal side of that corner
// is dark glazing, not a box-shaped piece of rooftop plant.
const lights=[
  [-20.13,-15.92,-48.36,-41.74,2.25],
  [-2.74,-5.89,-42.72,-36.88,1.99],
  [.72,3.94,-46.53,-41.53,1.62],
  [12.17,15.58,-44.36,-38.84,1.94],
  [24.43,21.05,-44.36,-38.84,1.94],
  [39.14,42.5,-43.06,-36.98,2.06]
]

function lantern(f,[a,b,v,w,h]){
  const p=[a,hockeyRoof(a,v)-.022,v],q=[b,hockeyRoof(b,v)-.022,v]
  const foot=[b,hockeyRoof(b,w)-.036,w],crest=[b,hockeyRoof(b,w)+h,w]
  const tri=(col,A,B,C)=>a<b?f.face(col,A,C,B):f.face(col,A,B,C)
  tri(top,p,q,crest)
  tri(0x344950,p,crest,foot)
  tri(0x737d7e,q,foot,crest)
  if(f.coarse)return
  for(const t of [p,q,foot])f.line(t,crest,.073,0xc6c9c7)
  for(const t of [.33,.67]){
    const at=q=>q.map((x,i)=>p[i]+(x-p[i])*t)
    f.line(at(foot),at(crest),.043,join)
  }
}

export function hockeyCanopy(f){
  const at=([u,v],d=0)=>[u,hockeyRoof(u,v)+d,v]
  const depth=.878
  const a=[6.26,change],b=[32.97,change]
  // The underside follows the same planes across all seven faces,
  // with no side closure at their shared diagonals.
  function sheet(...points){
    const q=points.map(p=>typeof p==='number'?edge[p]:p)
    const above=q.map(p=>at(p)),under=q.reverse().map(p=>at(p,-depth))
    f.face(top,...above)
    f.face(liner,...under)
  }
  sheet(18,a,16,17)
  sheet(a,15,16)
  sheet(a,b,14,15)
  sheet(b,13,14)
  sheet(b,11,12,13)
  sheet(19,10,11,18)
  for(const i of [0,2,4,6,8]){
    const l=edge[i],r=edge[i+1]
    sheet(l,r,i===8?10:[r[0],gutter],i===0?19:[l[0],gutter])
  }

  for(let i=0;i<edge.length;i++){
    const p=edge[i],q=edge[(i+1)%edge.length]
    f.face(rim,at(p,-depth),at(q,-depth),at(q,.109),at(p,.109),25)
    // Flashing folded over the raised perimeter returns. No metal
    // ribs across the white membrane.
    if(!f.coarse){
      f.line(at(p,.056),at(q,.056),.117,0xa0a5a3,.1)
      f.line(at(p,-depth),at(q,-depth),.061,0x212627,.08)
    }
  }
  for(const l of lights)lantern(f,l)
  if(f.coarse)return
  f.line(at(edge[19],.009),at(edge[10],.009),.04,join,.219)
  for(const [p,q] of [[a,edge[16]],[b,edge[13]],[a,edge[15]],[b,edge[14]]])
    f.line(at(p,.005),at(q,.005),.033,0xbbc0c0,.056)
  // Transverse welded joints on the sloped sheets.
  for(let u=-24;u<51;u+=1.81){
    if((u>1.7&&u<6.4)||(u>32.9&&u<37.6))continue
    const end=u>6.26&&u<32.97?peak:-53.55
    f.line(at([u,change]),at([u,end]),.013,0xc9ccca,.037)
  }
}
