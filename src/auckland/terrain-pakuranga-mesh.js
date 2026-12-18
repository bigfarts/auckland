// Pakūranga flyover, looking from Pakūranga Road toward SH1.
// Curved carriageways, raised barriers, soffits and approaches all
// use the same fitted frames as walking and the road network.
import {pakurangaStation as frame,pakurangaPoint as at,pakurangaRows as rows,
  pakurangaSpans as spans,pakurangaStart as begin,pakurangaEnd as end,
  pakurangaBarrier,pakurangaMasts} from './terrain-pakuranga.js'
import {pakurangaPiers} from './terrain-pakuranga-piers.js'
import {laneAt} from './terrain-lanes.js'

const grey=0xb5b4a9,shadow=0x858479,white=0xeeeada,steel=0x898d8c
const low=spans[0],high=spans.at(-1)
function line(b,a,d,width,depth,c,id='pierFace'){
  b.line(...a,...d,width,depth,c,id)
}
function road(b,a,d){
  // Crown, runoff, two 3.5 m traffic lanes and a narrow shoulder
  // on either side. Fade the markings over the existing road paint
  // just short of the join with the ground-level approaches.
  const surface=(p,r=0)=>[at(p,-p.half,r),at(p,0,r),at(p,p.half,r)]
  const s=surface(a),t=surface(d)
  for(const j of [0,1]){
    const q=[s[j],t[j],t[j+1],s[j+1]]
    b.face('bridgeRoad',0xd9d8d1,...q,q.flatMap(([x,,z])=>[x/4.65,z/4.65]))
    for(const [p,k] of [[a,j],[d,j],[d,j+1],[a,j+1]]){
      const v=(k-1)*p.half
      laneAt(b,(j?v-p.median-.541:v+p.median+7.541)/3.5,3.5,2)
    }
  }
  const mark=(side,p,q,dist,size,c=white,h=.009)=>{
    const point=(r,f)=>at(r,side*(r.median+dist)+f*size*.5,h)
    b.face('stripe',c,point(p,-1),point(q,-1),point(q,1),point(p,1))
  }
  const dash=12,fill=3
  for(const s of [-1,1]){
    if(a.u>=begin+3&&d.u<=end-3){
      mark(s,a,d,.541,.137)
      mark(s,a,d,7.541,.147)
    }
    if(b.level===2)continue
    for(let u=Math.floor(a.u/dash)*dash;u<d.u;u+=dash){
      if(u+fill<=a.u)continue
      mark(s,u<=a.u?a:frame(u),u+fill>=d.u?d:frame(u+fill),4.041,.134)
    }
    // High-friction red surfacing on the bend, as in the opening-day
    // aerial. Leave both edge lines and median distinct.
    if(d.u>94.66&&a.u<102.4){
      const p=a.u<94.66?frame(94.66):a,q=d.u>102.4?frame(102.4):d
      mark(s,p,q,4.041,6.837,0xa34137,.004)
    }
  }
  // Rubber nosings across each expansion joint.
  if(b.level!==2&&spans.includes(a.u)){
    const p=frame(a.u+.061)
    for(const s of [-1,1]){
      const v=s*a.half
      b.face('stripe',0x413f36,at(a,0,.011),at(p,0,.011),at(p,v,.011),at(a,v,.011))
    }
  }
}

function barrier(b,a,d){
  for(const side of [-1,1]){
    const profile=(p)=>{
      const m=p.median,t=p.half
      const cap=1.042,scale=pakurangaBarrier(p.u)/cap
      const points=[
        [m,-.107],[m-.013,.137],[m-.183,.456],[m-.223,cap-.043],[m-.265,cap],[0,cap],
        [t-.627,-.102],[t-.616,.179],[t-.42,.459],[t-.358,cap-.026],[t-.312,cap],
        [t-.035,cap],[t,cap-.058],[t,-.292],[t-.13,-.346]
      ]
      return points.map(([v,h])=>at(p,v*side,h>0?h*scale:h))
    }
    const p=profile(a),q=profile(d)
    // Both half-barriers share the same edge along the centre line.
    for(let k=0;k<14;k++){
      if(k===5)continue
      const c=k===0||k===6?0x868379:k===1||k===7?0xc2c0b5:k===12?0xb9b7ae:0xd0d0c6
      b.face('pierFace',c,p[k],q[k],q[k+1],p[k+1])
    }
    if(b.level!==0)continue
    // Face-mounted rectangular reflectors on approach to each curve.
    const u=Math.ceil(a.u/12)*12
    if(u>=d.u||u<begin+6||u>end-6)continue
    const r=frame(u)
    for(const [v,c] of [[r.median-.151,0xe5ab34],[r.half-.471,0xe9ebdc]]){
      const sign=v<r.half*.5?1:-1
      const edge=(l,shift)=>at(frame(u+l),side*(v+sign*shift),.721)
      line(b,edge(-.116,0),edge(.116,0),.142,.083,0x5a5d57,'paint')
      line(b,edge(-.074,.046),edge(.074,.046),.072,.042,c,'paint')
    }
  }
}

function beams(b,a,d){
  const open=a.u>=low-.001&&d.u<=high+.001
  if(!open){
    // The retained approaches are filled, with a full return across
    // each end. Do not close off the through road and path beneath.
    const toe=(p,s)=>{
      const [x,,z]=at(p,s*p.half)
      return [x,Math.min(p.y-.52,b.ground(x,z)-.973),z]
    }
    for(const s of [-1,1]){
      const p=at(a,s*a.half,-.283),q=at(d,s*d.half,-.283)
      const l=toe(a,s),r=toe(d,s)
      b.face('pierFace',grey,l,r,q,p,null,[.51,.51,1,1])
      if(!b.level&&p[1]-l[1]>1.14){
        line(b,l,p,.033,.023,0x77776e)
        for(let k=1;k<=6;k++){
          const y=k*1.192
          if(y>Math.min(p[1]-l[1],q[1]-r[1]))break
          line(b,[p[0],p[1]-y,p[2]],[q[0],q[1]-y,q[2]],.023,.031,0x77776e)
        }
      }
    }
    const p=Math.abs(d.u-low)<.001?d:Math.abs(a.u-high)<.001?a:null
    if(p){
      for(const s of [-1,1]){
        const v=s*p.half
        const [x,,z]=at(p)
        b.face('pierFace',shadow,[x,b.ground(x,z)-1,z],toe(p,s),at(p,v,-.174),at(p,0,-.174))
      }
    }
    return
  }
  const web=(v,h,r,k,c)=>{
    const q=[at(a,v,h),at(d,v,h),at(d,r,k),at(a,r,k)]
    b.face('pierFace',c,...q,[a.u/2,0,d.u/2,0,d.u/2,1,a.u/2,1])
  }
  if(b.level===2){
    web(-8.95,-1.573,8.95,-1.573,0x888579)
  }else{
    // Eight Super T girder webs per span, with dark open seams
    // between the webs up to the deck plate.
    web(-8.96,-.258,8.96,-.258,0x67675e)
    for(let i=0;i<8;i++){
      const v=(i-3.5)*2.184
      web(v-.927,-.235,v-.566,-1.554,0x908e84)
      web(v+.566,-1.554,v+.927,-.235,0x949285)
      web(v-.566,-1.554,v+.566,-1.554,0xa4a295)
    }
  }
  for(const s of [-1,1]){
    const v=s*8.965
    web(v,-.201,s*8.825,-1.534,0xb4b1a4)
    web(s*8.825,-1.534,s*8.106,-1.564,shadow)
    if(!b.level){
      line(b,at(a,v,-.393),at(d,v,-.393),.129,.091,0xbdbbb0)
      line(b,at(a,s*8.86,-1.477),at(d,s*8.86,-1.477),.144,.106,grey)
    }
  }
}

function lighting(b){
  for(const p of pakurangaMasts){
    if(!b.covers(p.x,p.z))continue
    const pos=(v,h)=>at(p,v,h)
    b.pipe(pos(0,.88),pos(0,10.138),.128,steel,'paint',.061,b.level?6:9)
    if(!b.level)b.pipe(pos(0,1.02),pos(0,1.579),.159,0x747a7a,'paint',.152,10)
    for(const side of [-1,1]){
      b.pipe(pos(0,10.071),pos(side*.684,10.829),.067,steel,'paint',.058,6)
      b.pipe(pos(side*.684,10.829),pos(side*2.339,11.026),.058,steel,'paint',.049,6)
      line(b,pos(side*2.043,10.999),pos(side*2.897,11.076),.169,.357,0x565c5b,'paint')
      if(!b.level)line(b,pos(side*2.148,10.902),pos(side*2.792,10.954),.049,.314,0xd2d1c5,'paint')
    }
  }
}

export function pakurangaMesh(b){
  if(b.cx<10311||b.cx>11008||b.cz<6200||b.cz>6850)return
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],d=rows[i]
    if(a.u<begin-.001||d.u>end+.001||!b.covers((a.x+d.x)*.5,(a.z+d.z)*.5))continue
    road(b,a,d)
    barrier(b,a,d)
    beams(b,a,d)
  }
  pakurangaPiers(b)
  lighting(b)
}
