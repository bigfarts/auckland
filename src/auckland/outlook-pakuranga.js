// Keep Rā Hihi continuous across the skyline and street meshes.
// Use the same station pairs as the road surface and assign each pair
// its own 60 m cell. A cell can be replaced independently of its neighbours.
import {pakurangaPoint as at,pakurangaRows as rows,pakurangaSpans as spans,pakurangaStation,
  pakurangaStart as begin,pakurangaEnd as end,pakurangaBarrier,pakurangaMasts} from './terrain-pakuranga.js'
import {activePakuranga} from './terrain-pakuranga-survey.js'
import {pakurangaSupports} from './terrain-pakuranga-piers.js'

const grey=0xb4b1a7,white=0xcac9be,metal=0x767a78

// Intersect a station normal with one of the surveyed two-lane approaches.
// The original road polygon follows those axes past the concrete landing,
// leaving a pale strip of the earlier construction site at each shoulder.
function tieIn(p,s,r,side){
  const path=r[7]
  let last
  for(let k=0;k<path.length;k+=2){
    const x=path[k]*.05+s.x-p.x,z=path[k+1]*.05+s.z-p.z
    const u=x*p.tx+z*p.tz,v=side*(x*p.tz-z*p.tx)
    if(last&&u*last.u<=0&&Math.abs(u-last.u)>.001){
      const centre=(u*last.v-last.u*v)/(u-last.u)
      if(centre>3&&centre<8)return centre
    }
    last={u,v}
  }
}

// Taper only the shoulders between each landing and the existing road.
// Draw beneath the street mask so the kerbs, junctions and paint on
// the ground-level carriageways have the final say.
export function pakurangaApron(g,s){
  if(!activePakuranga(s.i,s.j,s.r))return
  const east=s.i===9,start=east?begin:end
  for(const side of [-1,1]){
    const id=east?(side>0?1107687999:1107688000):(side>0?1120956451:1120956452)
    const r=s.r.find(t=>t[0]===id)
    if(!r||r[2]!==738)continue
    const outline=[],inside=[]
    for(let d=-4;d<=28;d+=2){
      const p=pakurangaStation(start+(east?-d:d))
      const centre=tieIn(p,s,r,side)
      if(centre===undefined)break
      const t=Math.max(0,d/28),w=t*t*(3-2*t)
      const inner=p.median*(1-w)+(centre-r[2]*.005)*w
      const outer=(p.half-.19)*(1-w)+(centre+r[2]*.005)*w
      outline.push(at(p,side*outer))
      inside.push(at(p,side*inner))
    }
    if(outline.length!==17)continue
    g.beginPath()
    g.moveTo(outline[0][0]-s.x,outline[0][2]-s.z)
    for(const [x,,z] of outline.concat(inside.reverse()))g.lineTo(x-s.x,z-s.z)
    g.closePath()
    g.fillStyle='#ff0000'
    g.fill()
  }
}

function section(p,s,open){
  const m=p.median,t=p.half,cap=pakurangaBarrier(p.u)
  const point=(v,h)=>at(p,s*v,h)
  return [point(0,0),point(t,0),point(t-.43,.01),point(t-.32,cap),
    point(t,cap),point(t,-.283),open?point(8.95,-1.573):point(t,-p.y-1),
    point(m,0),point(m-.23,cap),point(0,cap),
    point(m+.47,.066),point(m+.61,.066),point(m+7.47,.066),point(m+7.61,.066)]
}

export function pakurangaOutlook(b,i,j){
  const owns=(x,z)=>Math.floor(x/1200)===i&&Math.floor(z/1200)===j
  const line=(a,d,w,h,c)=>b.line(...a,...d,w,h,c)
  for(let k=1;k<rows.length;k++){
    const a=rows[k-1],d=rows[k],x=(a.x+d.x)*.5,z=(a.z+d.z)*.5
    if(a.u<begin-.001||d.u>end+.001||!owns(x,z))continue
    b.cell(x,z)
    const open=a.u>=spans[0]-.001&&d.u<=spans.at(-1)+.001
    for(const side of [-1,1]){
      const p=section(a,side,open),q=section(d,side,open)
      const face=(l,r,c)=>b.face('paint',c,p[l],q[l],q[r],p[r])
      // Match the exposed road material at the transition to the
      // textured street mesh. Sunlight is applied in outlook-town.
      face(0,1,0x403f3d)
      face(2,3,grey)
      face(3,4,white)
      face(4,5,grey)
      face(5,6,open?0xb5aea5:grey)
      face(7,8,grey)
      face(8,9,white)
      if(a.u>=begin+3&&d.u<=end-3){
        face(10,11,white)
        face(12,13,white)
      }
      if(!open){
        const t=Math.abs(d.u-spans[0])<.001?q:Math.abs(a.u-spans.at(-1))<.001?p:null
        if(t)b.face('paint',0x858479,t[0],t[1],t[6],[t[0][0],-1,t[0][2]])
        // The 12 m terrain recedes slightly at the street handoff.
        // Close the thin visible gap beneath each half of the road.
        const foot=Math.abs(a.u-begin)<.001?p:Math.abs(d.u-end)<.001?q:null
        if(foot)b.face('paint',0x585653,foot[0],foot[1],foot[6],[foot[0][0],-1,foot[0][2]])
      }
    }
    if(open)b.face('paint',0x888579,at(a,-8.95,-1.573),at(d,-8.95,-1.573),
      at(d,8.95,-1.573),at(a,8.95,-1.573))
  }
  for(const {p,x,z,offset} of pakurangaSupports){
    if(!owns(x,z))continue
    b.cell(x,z)
    line(at(p,-8.1,-2.075),at(p,8.1,-2.075),1.035,2.87,grey)
    line([x,-1,z],at(p,offset,-2.44),2.37,2.37,grey)
    for(const s of [-1,1])line(at(p,offset,-4.53),at(p,s*4.89,-2.42),1.11,2.37,grey)
  }
  for(const p of pakurangaMasts){
    if(!owns(p.x,p.z))continue
    b.cell(p.x,p.z)
    line(at(p,0,.88),at(p,0,10.63),.18,.18,metal)
    for(const s of [-1,1])line(at(p,0,10.57),at(p,s*2.897,11.076),.158,.17,metal)
  }
}
