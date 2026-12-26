import {shade} from '../mesh.js'
import {clamp} from './world.js'
import {ridgePlan} from './architecture-fold-plan.js'
import {fittedGreenhouse} from './architecture-service-greenhouse.js'
import {eaveCorners} from './roofs.js'

function glassFrame(h,ring){
  const a=ring.map(([x,z])=>h.u(x,z))
  const d=ring.map(([x,z])=>h.v(x,z))
  const start=Math.min(...a),length=Math.max(...a)-start
  // Glasshouses use the workshop's measured axis, with an origin at
  // the first valley. Offset wings may start halfway through a span.
  const valley=(Math.floor(Math.min(...d)/h.pitch+.5)-.5)*h.pitch
  const count=Math.ceil((Math.max(...d)-valley)/h.pitch)
  const origin=h.point(start,0,valley)
  const sections=count*h.chords
  const green=h.colour>>8&255,red=h.colour>>16,blue=h.colour&255
  const net=green>red+5&&blue>=red-4
  const colour=shade(net?0x799f98:green<151?0x9da9a3:0xc3ccc5,
    clamp(.36+(green+red+blue)*.00112,.62,1.064))
  return {origin:[origin[0],origin[2]],c:h.nz,s:-h.nx,length,count,sections,
    pitch:h.pitch,chords:h.chords,unit:h.pitch/h.chords,round:h.round,
    width:count*h.pitch,peak:h.peak,rise:h.rise,flat:false,colour,
    u:(x,z)=>h.u(x,z)-start,v:(x,z)=>h.v(x,z)-valley,
    top:t=>h.top(t+valley),rib:clamp(length/Math.max(1,Math.round(length/1.34)),.99,1.65)}
}

function glassWalls(b,h,lines,colour,low){
  const sheet=shade(colour,.81).getHex(),rail=shade(colour,.65).getHex()
  for(const e of lines){
    let a=e.x,d=e.z
    for(const t of h.bends(e).slice(1)){
      const x=e.x+t*(e.u-e.x),z=e.z+t*(e.v-e.z)
      b.face('far',sheet,[a,low,d],[x,low,z],[x,h(x,z),z],[a,h(a,d),d])
      a=x
      d=z
    }
    if(e.w>3.16)b.line(e.x,h.wall-.113,e.z,e.u,h.wall-.113,e.v,.122,.129,rail)
  }
}

// Split at every fold and every change in the plan, then intersect the
// two sides of a strip with the same pair of boundary edges. This clips
// the ribs and glazing to stepped and concave shed footprints.
function strips(b,h,ring,tone){
  const points=ring.map(([x,z])=>[h.u(x,z),h.v(x,z)])
  const limits=points.map(p=>p[1])
  const rows=h.creases(Math.min(...limits),Math.max(...limits))
  const cuts=[...limits,...rows].sort((a,d)=>a-d)
  const edges=[]
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [a,x]=points[j],[d,z]=points[i]
    if(Math.abs(z-x)<.000001)continue
    edges.push({lo:Math.min(x,z),hi:Math.max(x,z),at:t=>a+(d-a)*(t-x)/(z-x)})
  }
  function spans(v){
    return edges.filter(e=>v>e.lo&&v<e.hi).sort((a,d)=>a.at(v)-d.at(v))
  }
  const near=b.level<2,far=b.level===3
  const trim=shade(h.colour,1.056)
  const gutter=shade(h.colour,.73)
  const at=(u,v,y=0,side=v)=>h.point(u,h.top(v,side)+y,v)
  // At a concave plan corner the next strip can split in two, or
  // stop part way along the edge. Rounding a third vertex separately
  // from the long edge leaves a slit in the 1/32 m skyline. Give both
  // sides of each measured bay exactly the same edge vertices.
  const seam=far&&h.crest?new Map():null
  if(seam)for(const [u,v] of points){
    if(!seam.has(v))seam.set(v,[])
    seam.get(v).push(u)
  }
  const inside=(v,l,r)=>seam.get(v)?.filter(u=>u>l+.00001&&u<r-.00001).sort((x,y)=>x-y)
  const saved=b.mode
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],d=cuts[i]
    if(d-a<.00001)continue
    const mid=(a+d)*.5
    const steep=h.clerestory&&mid/h.pitch-Math.floor(mid/h.pitch)<h.short
    const glass=steep||h.nursery
    const material=glass?'growPane':'archIron'
    const colour=steep?0x536874:tone
    const interval=spans(mid)
    const gain=v=>.843+.155*(h.top(v,mid)-h.wall)/h.rise
    const va=steep?(1-(h.top(a)-h.wall)/h.rise):0
    const vd=steep?(1-(h.top(d)-h.wall)/h.rise):Math.hypot(d-a,h.top(a,mid)-h.top(d,mid))/.615
    const xScale=steep?1/1.196:1/.615
    if(far)b.mode=glass?18:19
    for(let j=1;j<interval.length;j+=2){
      const l=interval[j-1],r=interval[j]
      const x=l.at(a),y=l.at(d),u=r.at(a),v=r.at(d)
      const p=at(x,a,0,mid),q=at(y,d,0,mid),s=at(v,d,0,mid),t=at(u,a,0,mid)
      const uv=[x*xScale,va,y*xScale,vd,v*xScale,vd,u*xScale,va]
      const light=[gain(a),gain(d),gain(d),gain(a)]
      if(seam){
        const bottom=inside(a,x,u),top=inside(d,y,v)
        if(bottom?.length||top?.length){
          // Preserve the former p-s diagonal, subdividing its two
          // triangles independently. U still follows the roof axis.
          let last=y
          for(const end of [...(top||[]),v]){
            if(end-last>.00001)b.face(material,colour,p,at(last,d,0,mid),at(end,d,0,mid),null,
              [x*xScale,va,last*xScale,vd,end*xScale,vd])
            last=end
          }
          last=x
          for(const end of [...(bottom||[]),u]){
            if(end-last>.00001)b.face(material,colour,at(last,a,0,mid),s,at(end,a,0,mid),null,
              [last*xScale,va,v*xScale,vd,end*xScale,va])
            last=end
          }
          continue
        }
      }
      if(u-x<.0001)b.face(material,colour,p,q,s,null,uv.slice(0,6),light.slice(0,3))
      else if(v-y<.0001)b.face(material,colour,p,q,t,null,[...uv.slice(0,4),...uv.slice(6)],
        [light[0],light[1],light[3]])
      else b.face(material,colour,p,q,s,t,uv,light)
      // The opaque bars cast a shadow on the steep diffusing pane.
      if(steep&&near){
        const lo=Math.max(x,y)+.038,hi=Math.min(u,v)-.038
        const spacing=b.level?4.784:2.392
        for(let k=Math.ceil(lo/spacing)*spacing;k<hi;k+=spacing){
          b.line(...at(k,a,.016),...at(k,d,.016),.058,.075,trim,'metal')
        }
      }
    }
  }
  if(h.returns){
    if(far)b.mode=18
    for(const [v,low,high,reverse] of h.returns){
      const interval=spans(v)
      for(let j=1;j<interval.length;j+=2){
        let a=interval[j-1].at(v),d=interval[j].at(v)
        if(d-a<.001)continue
        if(reverse)[a,d]=[d,a]
        b.face(near?'batten':'far',far?tone:gutter,h.point(a,low,v),h.point(d,low,v),
          h.point(d,high,v),h.point(a,high,v),[a,0,d,0,d,high-low,a,high-low],[.49,.49,.81,.81])
        if(near)b.line(...h.point(a,high,v),...h.point(d,high,v),.133,.137,trim,'metal')
      }
    }
  }
  if(far)b.mode=saved
  if(!near)return
  for(const v of rows){
    if(h.returns?.some(q=>q[0]===v))continue
    const ridge=h.crest?h.crest(v):h.top(v)>h.wall+h.rise*.5
    const interval=spans(v)
    for(let j=1;j<interval.length;j+=2){
      const a=interval[j-1].at(v),d=interval[j].at(v)
      if(d-a<.157)continue
      if(ridge){
        b.line(...at(a,v,.017),...at(d,v,.017),.131,.089,trim,'metal')
      }else{
        b.line(...at(a,v,.031),...at(d,v,.031),.216,.108,gutter,'metal')
        if(!b.level)b.line(...at(a,v,.077),...at(d,v,.077),.092,.029,shade(gutter,.68),'paint')
      }
    }
  }
}

export function foldedRoof(b,m,ring,lines,wall,peak,colour,section=null){
  const h=ridgePlan(m,wall,peak,section)
  if(h)return drawFold(b,m,ring,lines,h,colour)
}

export function drawFold(b,m,ring,lines,h,colour){
  h.colour=colour
  if(h.nursery){
    const q=glassFrame(h,ring)
    if(b.level===3){
      // Packed skyline vertices take sRGB integers. The nearby builder
      // accepts both the linear material colour and its packed version.
      strips(b,h,ring,q.colour.getHex())
      b.mode=18
      glassWalls(b,h,lines,q.colour,m.r[2]*.1-6.86)
    }else fittedGreenhouse(b,m,ring,lines,m.r[2]*.1,q)
  }else{
    if(b.level<3)eaveCorners(lines)
    strips(b,h,ring,colour)
  }
  return h
}
