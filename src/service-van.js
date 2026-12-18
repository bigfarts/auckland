import * as T from '../vendor/three/three.module.js'
import {V,TAU,mix,clamp} from './mesh.js'

const ease=(a,b,x)=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k)}
// Local, unscaled metres. Bring the windscreen and A-pillars forward and
// stand the sides up a little. Keep the sills, floor and suspension fixed.
const rise=y=>y+Math.max(y-1.33,0)*.154
const width=y=>1+ease(1.13,1.93,y)*.065
function rake(y){
  const t=y-1.31
  return t>0?.498+.747*t+.196*t*t:
    .115*ease(.881,1.132,y)+.383*ease(1.126,1.31,y)+
    .747*t*ease(1.253,1.31,y)
}
function warp(x,y,z){
  // A short, blunt tradesman's cab. The bonnet blends into a taller
  // scuttle, a steeper windscreen and squarer, less swept headlights.
  const base=z+ease(.28,1.147,z)*rake(y)
  const cab=ease(.688,1.597,base)
  const sill=ease(.961,1.284,y)*(1.-ease(1.301,1.936,y))
  const front=.325*ease(1.101,1.921,y)+.068*sill
  const u=Math.abs(x),high=rise(y)+.102*cab*sill
  const r=ease(.501,.9,u)*ease(1.442,2.231,base)
  const roll=(.079+.067*ease(.635,1.04,y))*(1.-ease(1.21,1.436,y))
  // Flatten the front clip without folding the fenders over the wheels.
  const bow=2.452-.179*(high-.973)-.036*ease(1.15,1.43,high)
    -.118*x*x-(.208+.085*ease(1.06,1.385,high))*ease(.741,.921,u)
  const face=.806*ease(1.616,2.205,base+.165*ease(.749,.921,u))
    *ease(.715,.974,y)*(1.-ease(1.222,1.319,y))
    *mix(ease(.949,1.022,y),1.,ease(.418,.588,u))
  const wing=.053*ease(.64,.825,u)*(1.-ease(.814,.911,u))
    *ease(.91,1.12,y)*(1.-ease(1.126,1.308,y))*ease(1.589,2.03,base)
  return V(x*(width(y)+wing),high,mix(base+cab*front+r*roll,bow,face))
}
function convert(source){
  const g=source.clone(),p=g.attributes.position,n=g.attributes.normal
  const d=.00024,N=V(),jacobian=new T.Matrix3()
  for(let k=0;k<p.count;k++){
    const x=p.getX(k),y=p.getY(k),z=p.getZ(k)
    const point=warp(x,y,z)
    // The shell, glass and lamps use the same deformation gradient. The
    // original split normals preserve panel creases in the clearcoat.
    const X=warp(x+d,y,z).sub(warp(x-d,y,z))
    const Y=warp(x,y+d,z).sub(warp(x,y-d,z))
    const Z=warp(x,y,z+d).sub(warp(x,y,z-d))
    jacobian.set(X.x,Y.x,Z.x,X.y,Y.y,Z.y,X.z,Y.z,Z.z).multiplyScalar(.5/d).invert().transpose()
    N.fromBufferAttribute(n,k).applyNormalMatrix(jacobian)
    p.setXYZ(k,point.x,point.y,point.z)
    n.setXYZ(k,N.x,N.y,N.z)
  }
  g.computeBoundingSphere()
  return g
}
export function serviceVan(original,body){
  return {
    spec:{...original,service:true,height:rise(original.height)},
    shell:{body:convert(body.body),lights:convert(body.lights),glass:convert(body.glass)}
  }
}


const steel=0xb5b7b1,black=0x202324
// Clamp pairs sit over the original raised rails. The contractor's
// loading bars have a third foot to carry the ladder pair.
export function roofEquipment(b,info,scale){
  const work=info.service
  const top=info.height*scale+(work?.097:.065)
  const rail=(work?.71:.666)*scale
  const edge=work?.781:rail+.084
  const section=work?[-1.49,-.267,.832]:[-1.485,.138]
  for(const z of section){
    const base=top-(work&&z>0?.217:work?.145:.115)
    for(const s of [-1,1]){
      const x=rail*s
      const y=top-.017
      const t=(x,w,y,z)=>[x+s*w,y,z]
      for(const f of [-1,1]){
        const plate=[t(x,-.054,base,z+f*.081),t(x,.05,base,z+f*.081),
          t(x,.033,y,z+f*.047),t(x,-.031,y,z+f*.047)]
        b.face('metal',0x343839,...(s===f?plate:plate.reverse()))
      }
      b.box(x,(base+y)*.5,z,.065,y-base,.094,0x292d2e)
      b.box(x,base+.032,z,.102,.037,.149,0x212426)
      b.box(x,top-.031,z,.086,.042,.11,black)
      b.pipe([x+s*.023,top-.045,z],[x+s*.04,top-.045,z],.0092,steel,'metal',.0092,8)
      b.box(s*(edge-.019),top,z,.05,.051,.102,black)
      b.box(s*(edge-.041),top+.026,z,.091,.012,.088,0x292b2d)
    }
    b.box(0,top,z,edge*2-.03,.039,.074,work?0x888986:0xbec2c1,'metal')
    b.box(0,top+.02,z,edge*1.78,.009,.047,0x212526)
    for(const sign of [-1,1])
      b.pipe([-edge+.02,top,z+sign*.035],[edge-.02,top,z+sign*.035],.019,steel,'metal',.019,10)
  }
  if(!work)return
  ladder(b,top+.026,-.333,.508,-.234,3.79,true)
  ladder(b,top+.026,.311,.556,-.141,4.09,false)
}
function ladder(b,h,x,w,z,length,tall){
  const alu=tall?0xc1c2b8:0xa7a59a
  b.at(x,h,z,0,()=>{
    for(const layer of [0,1]){
      const y=layer*(tall?.078:.057)
      const W=w-layer*.082,H=tall?.079:.059
      const end=length*.5-layer*.119
      const color=layer?0x999c97:alu
      const n=Math.floor(end*2/.29)
      for(const side of [-1,1]){
        const x=.5*W*side
        b.box(x,y+H*.5,0,.034,H,2*end,color,'metal')
        b.box(x+side*.017,y+H*.507,0,.003,.53*H,2*end,0x6f716d,'metal')
        for(const v of [.012,H-.012])
          b.box(x,y+v,0,.042,.01,2*end,alu,'metal')
        for(const s of [-1,1]){
          b.box(x,y+H*.55,s*end,.048,H+.019,.061,0x312f2b)
          b.box(x,y+H*.56,s*(end+.029),.036,H-.012,.006,0x171717)
          b.box(x+side*.023,y+.039,s*(end-.132),.002,.035,.123,
            s<0?0xe5c278:0xb4b4a4,'detail')
          b.box(x+side*.024,y+.038,s*(end-.094),.002,.031,.019,0x995b42,'detail')
        }
      }
      for(let i=0;i<n;i++){
        const k=mix(-end+.151,end-.151,i/(n-1)),a=y+H*.49
        b.pipe([-W/2-.022,a,k],[W/2+.022,a,k],.0147,color,'metal',.0147,9)
        for(const sign of [-1,1]){
          const x=sign*(W/2+.018)
          b.pipe([x,a,k],[x+sign*.004,a,k],.019,alu,'metal',.018,10)
          b.pipe([x+sign*.004,a,k],[x+sign*.005,a,k],.012,0x31312e,'detail',.012,10)
        }
      }
    }
    const apex=tall?.166:.126
    for(const world of [-1.49,.832]){
      const k=world-z
      b.box(0,apex,k,w+.092,.011,.041,black)
      for(const s of [-1,1]){
        const x=s*(w*.5+.041)
        b.box(x,.5*apex-.023,k,.012,apex+.054,.041,0x282828)
        b.box(x,.5*apex,k,.021,.046,.051,0x7d7c72,'metal')
        b.pipe([x,apex-.02,k],[x,apex+.023,k],.0086,0x3d3d36,'metal',.0086,7)
        b.box(x,apex+.024,k,.056,.012,.021,black)
      }
      b.box(0,-.052,k,w+.09,.014,.039,black)
    }
  })
}

// Recessed pulls share the front and sliding door cutouts. The softened
// rectangular rubber moulding follows the slope of the door sheet.
export function vanHandles(b,service){
  const section=[
    [-.002,1.036,.005,.016],[.009,1.043,.014,.022],[.023,1.056,.021,.024],
    [.031,1.071,.018,.023],[.035,1.087,.016,.021],[.037,1.143,.014,.019],
    [.034,1.159,.015,.019],[.027,1.174,.017,.021],[.017,1.184,.012,.019],
    [.002,1.191,.008,.013],[-.017,1.197,.006,.01]]
  for(const s of [-1,1])for(const [z,d] of [[.027,1],[service?.441:.439,-1]]){
    const X=y=>.9125-.215*(y-1.115)
    const mesh=b.batch('trim'),color=new T.Color(0x292a2b)
    for(let k=0;k<section.length;k++){
      const [off,y,r,w]=section[k],lo=section[Math.max(0,k-1)],hi=section[Math.min(section.length-1,k+1)]
      const n=V(s*(hi[1]-lo[1]),X(lo[1])+lo[0]-X(hi[1])-hi[0],0).normalize()
      const c=V(s*(X(y)+off),y,z)
      for(let i=0;i<=12;i++){
        const a=i*TAU/12,u=Math.cos(a),v=Math.sin(a),j=mesh.p.length/3
        const p=c.clone().addScaledVector(n,u*r)
        p.z+=w*v
        const normal=n.clone().multiplyScalar(u*w)
        normal.z+=v*r
        b.vert(mesh,p,normal.normalize(),color,0,0,.794+.206*u)
        if(i&&k)mesh.i.push(j-14,j-13,j,j-14,j,j-1)
      }
    }
    for(const y of [1.06,1.167]){
      const x=s*(X(y)-.017)
      b.box(x,y,z-.013*d,.061,.041,.043,0x232224,'trim')
    }
    if(d<0){
      const x=X(1.172)+.039
      b.pipe([s*(x-.009),1.172,z],[s*x,1.172,z],.009,0x999997,'trim',.008,10)
      b.box(s*x,1.172,z,.002,.01,.002,black,'trim')
    }
  }
}

// Curved backing, radiator fins, intake strakes and rolled edges. Project
// the three low intakes onto the compound curvature of the front bumper.
export function serviceTrim(b,skin){
  const dark=0x0c0e11,edge=0x22262c
  const face=(...pts)=>b.face('trim',...pts)
  const pos=(x,y,h=0)=>[x,y,2.521-.348*(y-.73)-.185*x*x+h]
  const width=y=>.46+.375*(y-.73)
  function strip(lo,hi,off,col){
    for(let i=-12;i<12;i++){
      const p=(j,y)=>pos(j*width(y)/12,y,off)
      face(col,p(i,lo),p(i+1,lo),p(i+1,hi),p(i,hi))
    }
  }
  strip(.713,.973,-.085,0x0c0f11)
  for(let i=-6;i<=6;i++){
    const x=i*.074
    face(i%2?0x191c1f:0x434648,pos(x-.005,.727,-.051),pos(x+.005,.727,-.051),
      pos(x+.005,.961,-.051),pos(x-.005,.961,-.051))
  }
  // Centre blade and the narrow bright return at each lip.
  strip(.826,.88,.003,0xc5c6c1)
  for(const y of [.744,.789,.826,.88,.927,.952]){
    const near=y===.826||y===.88
    const dir=y===.826?1:-1
    for(let i=-12;i<12;i++){
      const p=(j,offset)=>pos(j*width(y)/12,y+offset*.36*dir,offset)
      face(near?0x656966:0x232627,p(i,near?.003:-.022),p(i+1,near?.003:-.022),p(i+1,-.061),p(i,-.061))
      b.pipe(p(i,near?.003:-.024),p(i+1,near?.003:-.024),near?.004:.002,near?0xb5b6b5:0x363838,'trim',undefined,6,false)
    }
  }
  for(const sign of [-1,1]){
    const v=(y,k)=>pos(sign*(width(y)+k),y,.002)
    face(0xbdbeb8,v(.73,-.029),v(.73,.008),v(.959,.008),v(.959,-.029))

  }
  const ray=new T.Raycaster()
  const cache=new Map()
  function skinPoint(x,y,d){
    const key=x+'/'+y
    if(!cache.has(key)){
      ray.set(V(x,y,3),V(0,0,-1))
      cache.set(key,ray.intersectObject(skin,false)[0]?.point.z||2.55)
    }
    return [x,y,cache.get(key)+d]
  }
  for(const center of [-.674,0,.674]){
    const w=center?.115:.444
    const n=center?5:17
    const p=(i,j,d)=>{
      const u=i/n,v=j/6
      const bevel=Math.max(0,1-6*(1-Math.abs(v)))
      const x=center+u*(w-.014*bevel+.008*v)
      return skinPoint(x,.535+.068*v,d)
    }
    for(let i=-n;i<n;i++){
      for(let j=-6;j<6;j++)
        face(dark,p(i,j,.005),p(i+1,j,.005),p(i+1,j+1,.005),p(i,j+1,.005))
      for(const row of center?[0]:[-3,0,3]){
        face(0x303337,p(i,row,.006),p(i+1,row,.006),p(i+1,row+.3,.016),p(i,row+.3,.016))
        face(0x43464a,p(i,row+.3,.016),p(i+1,row+.3,.016),p(i+1,row+.6,.006),p(i,row+.6,.006))
      }
      for(const j of [-6,6])
        b.pipe(p(i,j,.006),p(i+1,j,.006),.006,edge,'trim',.006,6,false)
    }
    for(const i of [-n,n])for(let j=-6;j<6;j++)
      b.pipe(p(i,j,.006),p(i,j+1,.006),.006,edge,'trim',.006,6,false)
  }
}

// A single-channel vinyl mask wraps from the steel onto the glass.
// The wording is fictional, as are all the registrations on the street.
let sign
export function serviceLettering(){
  if(sign)return sign
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=512
  const c=canvas.getContext('2d')
  c.fillStyle='black'
  c.fillRect(0,0,1024,512)
  c.fillStyle=c.strokeStyle='white'
  c.textAlign='center'
  c.font='bold 95px Arial, sans-serif'
  c.fillText('PROPERTY CARE',512,247,879)
  c.fillRect(91,322,842,3)
  c.font='bold 48px Arial, sans-serif'
  c.fillText('PAINTING   /   REPAIRS',512,388)
  c.font='36px Arial, sans-serif'
  c.fillText('T Ā M A K I     M A K A U R A U',512,449)
  sign=new T.CanvasTexture(canvas)
  sign.anisotropy=8
  return sign
}
