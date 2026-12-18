import {V,TAU,PI,Build,rgb,shade} from './mesh.js'
import * as T from '../vendor/three/three.module.js'

// Lathed radial tyre, rim and brake profiles. The outside face is +X.
// Fold the bottom of the tread onto a small contact patch.
export function runningGear(mat,vehicle,style){
  const group=new T.Group()
  const b=new Build(group,mat)
  const {radius:r,axles,track}=vehicle
  const width=Math.min(.255,r*.653)
  const rim=r*[.635,.645,.607,.58,.636,.568,.584,.733][style]
  const face=width*.48
  const point=(x,d,a)=>V(x,Math.max(.008-r,d*Math.cos(a)),d*Math.sin(a))
  function arc(section,colour,id='tyre',count=48){
    const batch=b.batch(id),c=rgb(colour)
    for(let j=0;j<section.length;j++){
      const [x,y,brightness=1,angle]=section[j]
      const a0=section[Math.max(0,j-1)],a1=section[Math.min(j+1,section.length-1)]
      const lean=angle??Math.atan2(a0[0]-a1[0],a1[1]-a0[1])
      for(let i=0;i<=count;i++){
        const a=i*TAU/count
        const norm=V(Math.cos(lean),Math.sin(lean)*Math.cos(a),Math.sin(lean)*Math.sin(a))
        const k=batch.p.length/3,l=k-count-1
        const shadow=.49+.51*Math.min(1,Math.max(0,(r+y*Math.cos(a))*8))
        b.vert(batch,point(x,y,a),norm,c,i/count,(x+y)/r,brightness*shadow)
        if(j&&i)batch.i.push(l-1,k-1,k,l-1,k,l)
      }
    }
  }
  const sport=style===7
  const wall=sport?0x252629:0x303034,aluminium=sport?0x777d80:style===1?0x9fa2a4:0xc9caca
  // Broad sidewall, the bead lip, outer shoulder and four rain grooves.
  const profile=[[.44*width,rim*.96,.51],[.512*width,rim*1.04],[.523*width,rim*1.075],
    [.518*width,rim*1.11],[.536*width,r*.819,1.13],[.529*width,r*.884],
    [.521*width,r*.89,.72],[.525*width,r*.905],[.495*width,r*.939],[.443*width,r*.983],[.384*width,r*.996]]
  for(const t of [.292,.104,-.104,-.292]){
    const xx=t*width
    profile.push([xx+.006,r],[xx+.003,r-.006,.18],[xx-.003,r-.006,.15],[xx-.006,r])
  }
  profile.push([-.39*width,r*.996],[-.465*width,r*.97],[-.51*width,r*.896],[-.51*width,rim],
    [-.47*width,.005,.35])
  if(sport){
    profile[4][1]=r*.859;profile[5][1]=r*.892;profile[6][1]=r*.896
  }
  arc(profile,wall)
  arc([[face-.068,rim*.926,.23],[face-.009,rim*.926,.7],[face,rim*.94,.91],[face+.003,rim*.978,1.18],
    [face,rim],[face-.021,rim,.41]],aluminium,'alloy')
  arc([[face-.043,.006,.3],[face-.043,rim*.762,.37],[face-.052,rim*.768,.36]],
    sport?0x574e46:0x8b8277,'alloy',30)
  arc([[face-.036,.004,.14],[face-.036,rim*.517,.15],[face-.042,rim*.541,.155]],0x999899,'alloy',24)
  arc([[face+.002,.001],[face+.002,.029],[face,.035,.4],[face+.003,.037],
    [face+.004,.054,.73],[face-.009,.071,.67],[face-.032,.076,.47]],aluminium,'alloy',24)
  for(let i=0;i<5;i++){
    const a=i*TAU/5+.35
    b.pipe(point(face-.003,.046,a),point(face+.007,.046,a),.008,0x3d4141,'alloy',.0068,6)
  }
  if(sport){
    arc([[face+.002,rim*.95],[face+.005,rim*.966],[face+.004,rim*.994],[face+.002,rim]],0xc0c0bb,'alloy')
    arc([[face+.012,.017],[face+.012,.021],[face+.007,.024]],0xcfcfce,'alloy',20)
    arc([[face+.011,0],[face+.011,.017]],0x222326,'alloy',18)
    for(let i=0;i<28;i++){
      const a=i*TAU/28,z=rim*(i%2?.686:.603)
      b.pipe(point(face-.044,z,a),point(face-.041,z,a),.006,0x272727,'alloy',.005,6)
    }
  }
  const [spokes,branches,lean]=[[5,2,.13],[7,1,.09],[5,2,-.04],[8,1,.17],[10,1,.13],[6,1,.05],[6,2,.01],[5,2,.044]][style]
  for(let i=0;i<spokes;i++){
    const a=i*TAU/spokes
    for(let j=0;j<branches;j++){
      const start=.05,split=branches===1?0:(j===0?-1:1)
      const q=(x,d,a)=>point(face+x,d,a)
      const sides=[[-.004,start,.35,0],[.006,rim*.515,branches===1?.178:sport?.169:.128,lean*.3+.087*split],
        [.002,rim*.871,sport?.128:.096,lean*.85+.174*split],[-.008,rim*.97,sport?.186:.13,lean+.182*split]]
      for(let k=1;k<sides.length;k++){
        const [x,y,d,f]=sides[k-1],[x1,y1,d1,f1]=sides[k]
        const c=a+f,t=a+f1
        const P=q(x,y,c-d),Q=q(x1,y1,t-d1),R=q(x1,y1,t+d1),S=q(x,y,c+d)
        b.face('alloy',aluminium,P,Q,R,S)
        if(sport){
          const offset=v=>v.clone().add(V(.002))
          const ratio=split===1?.751:.249
          const edge=(p,q,k)=>offset(p.clone().lerp(q,ratio+k))
          b.face('alloy',0xeaece8,edge(P,S,-.155),edge(Q,R,-.155),edge(Q,R,.155),edge(P,S,.155))
          b.face('alloy',0x252528,edge(P,S,-split*.23),edge(Q,R,-split*.23),edge(Q,R,-split*.44),edge(P,S,-split*.44))
        }
        for(const s of [-1,1]){
          const v=s===1?S:P,w=s===1?R:Q
          const lo=q(x-.004,y,c+s*(d+.03)),hi=q(x1-.004,y1,t+s*(d1+.02))
          b.face('alloy',shade(aluminium,.88),v,w,hi,lo)
          b.face('alloy',shade(aluminium,.27),lo,hi,q(x1-.03,y1,t+s*(d1+.04)),q(x-.03,y,c+s*(d+.055)))
        }
      }
    }
  }
  b.flush('Wheel')
  // Four hubs share geometry. Merge per material for two draws per vehicle.
  const batch=new Build(new T.Group(),mat)
  for(const mesh of group.children){
    const attrs=mesh.geometry.attributes
    const g=batch.batch(mesh.material===mat.alloy?'alloy':'tyre')
    for(const [i,z] of axles.entries())for(const side of [-1,1]){
      const angle=z*4+side*.26
      const m=new T.Matrix4().makeRotationY(side>0?0:PI)
      // Preserve the flat contact patch. Only the spokes can rotate.
      if(mesh.material===mat.alloy)m.multiply(new T.Matrix4().makeRotationX(angle))
      const count=g.p.length/3
      for(let j=0;j<attrs.position.count;j++){
        const p=V().fromBufferAttribute(attrs.position,j).applyMatrix4(m)
        const n=V().fromBufferAttribute(attrs.normal,j).applyMatrix4(m)
        p.add(V(side*track,r,z))
        g.p.push(...p);g.n.push(...n)
        const c=V().fromBufferAttribute(attrs.color,j)
        g.c.push(...c)
        g.u.push(attrs.uv.getX(j),attrs.uv.getY(j))
      }
      for(const v of mesh.geometry.index.array)g.i.push(count+v)
    }
  }
  batch.flush('Running gear')
  return batch.scene
}
