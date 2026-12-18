import * as T from '../../vendor/three/three.module.js'
import {Build,TAU,shade,withSeed,rand,V} from '../mesh.js'
import {home,toVilla} from './archive.js'
import {towerLights} from './night-lamps-landmarks.js'

// NZTM centre of the circular projection in the LINZ building outline.
// The external envelope is reconstructed from the Beca section published
// by Engineering New Zealand. All dimensions are metres above the plaza.
export const towerX=1109.504,towerZ=-888.498,plaza=30.23
const point=(a,r,y)=>V(Math.sin(a)*r,y,Math.cos(a)*r)
const stone=0xaaa79e,bright=0xc4c4c1,trim=0xa4a4a5,reveal=0x353637,pane=0x527b87
function rotate(n,fn,offset=0){
  for(let i=0;i<n;i++)fn(offset+TAU*i/n,i,offset+TAU*(i+1)/n)
}
function strip(b,y,r,h,s,col=bright,id='metal',sides=64,shade0=1,shade1=1,smooth=true){
  const a=r-s,t=h-y,inv=1/Math.hypot(t,a)
  const normal=u=>point(u,t*inv,a*inv)
  const tile=b.mat[id].userData.tile||2.4
  const u=TAU*.5*(r+s)/tile/sides,v=Math.hypot(t,a)/tile
  rotate(sides,(l,i,q)=>{
    const n=normal(l),m=normal(q)
    b.face(id,col,point(l,r,y),point(q,r,y),point(q,s,h),point(l,s,h),
      [u*i,0,u*(i+1),0,u*(i+1),v,u*i,v],[shade0,shade0,shade1,shade1],smooth?[n,m,m,n]:null)
  })
}
function collar(b,y,r,h,inside,col=bright,id='metal',sides=64){
  strip(b,y,inside,y,r,col,id,sides,.54,.87)
  strip(b,y,r,y+h,r,col,id,sides,.81,1)
  strip(b,y+h,r,y+h,inside,col,id,sides)
}
function brace(b,a,r0,y0,r1,y1,w,col,rim='metal',sides=6){
  b.pipe(point(a,r0,y0),point(a,r1,y1),w,col,rim,w,sides,false)
}
function shaft(b){
  strip(b,-3,6,223.6,6,stone,'plaster',80,.6,.836)
  // Eight splayed outer columns intersect a post-tensioned collar. Their
  // upper fins blend into the walls of the cylindrical lift shaft.
  rotate(8,a=>{
    brace(b,a,10.98,-2.8,8.38,40.8,1.025,stone,'plaster',24)
    b.at(0,0,0,a,()=>{
      b.pipe([0,43,7.84],[0,69,5.15],1.26,stone,'plaster',.89,14,false)
      b.box(0,43.72,6.51,1.54,6.3,2.6,stone,'plaster')
    })
  },-.343)
  strip(b,38.7,5.96,38.7,10.11,shade(stone,.83),'plaster',72,.51,1.)
  strip(b,38.7,10.11,45,9.35,stone,'plaster',72,.84,1)
  strip(b,45,9.35,45,5.98,stone,'plaster',72)
  // Slender ribs continue up into the fire refuge at the foot of the pod.
  rotate(8,a=>{
    b.at(0,0,0,a,()=>{
      for(const side of [-.21,.21]){
        let v=[[side,138.31,5.80],[side,138.31,6.06],[side,160.08,9.12],[side,160.08,5.80]]
        if(side<0)v.reverse()
        b.face('plaster',stone,...v)
      }
      b.face('plaster',stone,[-.21,138.31,6.06],[.21,138.31,6.06],[.21,160.08,9.12],[-.21,160.08,9.12])
    })
  },-.343)
  // Three narrow strips of lift glazing on the harbour side.
  for(const a of [1.957,3.172,3.625]){
    b.at(0,0,0,a,()=>{
      for(let i=0;i<12;i++){
        const y=65.28+i*7.74
        b.box(0,y+3.34,5.991,1.257,6.784,.104,0x414346)
        b.face('podGlass',0x435057,[-.523,y+.13,6.059],[.523,y+.13,6.059],[.523,y+6.55,6.059],[-.523,y+6.55,6.059])
      }
    })
  }
}
function skin(b){
  collar(b,158.94,9.26,.58,5.941,trim)
  strip(b,159.5,9.24,174.92,10.06,bright,'metal',64,.72,1)
  for(const y of [166.62,170.31])collar(b,y,9.317+.053*(y-159.5),.43,9.44,0x858d91)
  strip(b,174.92,10.06,182.1,10.14,0x2c3036,'paint',64,.83,.66)
  strip(b,182.1,10.14,184.19,10.27,bright,'metal',64,1,.74)
  // Café, observation level and revolving restaurant. Their sloped
  // glazing is separated by two open rings of radial beams.
  const decks=[[184.19,10.27,186.85,11.36],[186.85,11.36,190.55,12.52],[190.55,12.52,195.15,14.42]]
  for(const [a,r,c,q] of decks){
    strip(b,a,r,c,q,pane,'podGlass',64,.63,.94,false)
    collar(b,c-.18,q+.23,.22,q-.41)
    rotate(32,u=>brace(b,u,r+.07,a,q+.08,c,.112,bright))
  }
  for(const [y,r,outer] of [[190.62,12.3,15.94],[195.17,14.,19.84]]){
    collar(b,y-.11,outer,.324,outer-.62)
    rotate(48,u=>brace(b,u,r,y-.083,outer-.22,y,.114,trim,'metal',5))
  }
  collar(b,195.12,15.74,.51,5.73)
  strip(b,195.63,12.94,199,12.79,pane,'podGlass',64,.82,.54,false)
  collar(b,198.87,13.27,.43,5.91,trim)
  strip(b,199.12,7.87,202.55,7.87,reveal,'metal')
  collar(b,201.85,11.32,.24,6.12)
  strip(b,202.45,8.72,215.48,7.41,bright,'metal',64,.86,1)
  collar(b,202.23,8.97,.46,5.91,trim)
  collar(b,209.84,8.17,.71,7.62,0x929798)
  collar(b,215.48,8.53,.26,5.69,trim)
  strip(b,215.72,7.64,219.35,9.07,0x537786,'podGlass',40,.74,1,false)
  collar(b,218.91,10.64,.63,5.83)
  strip(b,219.54,5.91,231.98,4.17,bright,'metal',48,.61,1)
  collar(b,231.36,5.72,.52,3.81)
  strip(b,231.88,4.31,232.48,2.21,trim,'metal',48)
}
function mast(b){
  let y=232.4,r=2.13
  for(const [end,r2,n] of [[246.22,1.85,3],[269.85,1.47,4],[287.25,1.06,3],[302.65,.741,3],[326.28,.52,4],[328,.18,1]]){
    strip(b,y,r,end,r2,0xb6bab8,'metal',24)
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,R=r+(r2-r)*t
      collar(b,y+(end-y)*t,R+.117,.232,R-.07,0x878784,'metal',20)
    }
    if(end<320)collar(b,end-.169,r2+1.336,.295,r2-.129,0x686968,'metal',24)
    y=end;r=r2
  }
  b.disc(0,328,0,.21,0xe84423,'paint')
}

// Smaller pieces disappear in groups once their spacing is subpixel.
function equipment(b){
  for(const [a,r,c,q] of [[159.56,9.24,174.7,10.06],[182.18,10.14,184.08,10.27],
    [202.8,8.71,215.47,7.41],[219.5,5.93,231.36,4.28]]){
    rotate(40,u=>brace(b,u,r,a,q,c,.026,0x787e7f))
    for(let h=a+1.86;h<c;h+=1.84){
      const radius=r+(q-r)*(h-a)/(c-a)
      strip(b,h,radius+.016,h+.044,radius+.015,0x767779,'metal',64)
    }
  }
  for(const [y,r,n] of [[199.35,12.89,12],[215.76,8.44,32],[219.54,10.436,16],[231.88,5.487,16]]){
    rotate(n,(a,i,g)=>{
      brace(b,a,r,y,r,y+1.21,.056,0x989da0)
      for(const h of [y+.56,y+1.096]){
        b.pipe(point(a,r,h),point(g,r,h),.034,trim,'metal',.034,4,false)
      }
    })
  }
  rotate(32,a=>brace(b,a,7.685,215.63,9.34,218.92,.077,trim))
  rotate(24,(a,i,g)=>{
    brace(b,a,12.96,195.29,15.4,198.56,.081,0x8d979b)
    b.pipe(point(a,15.4,198.56),point(g,15.4,198.56),.056,bright,'metal',.056,5,false)
    const h=rand(199.18,200.18),r=rand(9.2,11.45)
    brace(b,a,r,h,r,h+rand(.61,1.46),rand(.35,.71),rand()<.46?reveal:trim,'metal',9)
  })
  for(const [r,y,n,step,len] of [[2.175,237,5,2.4,13],[1.95,271,4,2.57,13],[1.84,304,3,2.1,10]]){
    rotate(n,a=>{
      const h=Math.min(326.3,y+len*step)
      brace(b,a,r,y,r-.227,h,.116,0x8b8b88)
      for(let t=y;t<=h;t+=step){
        brace(b,a,.33,t,r+.423,t,.12,0x98968c,'metal',5)
        brace(b,a,r+.415,t-.744,r+.415,t+.781,.131,bright)
      }
    })
  }
  // Twin guide wires for the jump platform face the forecourt.
  b.at(0,0,0,1.835,()=>{
    b.box(0,195.38,18.9,2.27,.245,7.12,0x959a9a,'metal')
    for(const side of [-1,1]){
      b.pipe([side*.963,195.43,22.431],[side*1.58,.21,21.61],.019,0x636260,'metal',.019,4,false)
      b.pipe([side*.92,199.26,14.3],[side*.92,195.42,22.221],.087,trim,'metal',.087,6)
    }
  })
}
function joints(b){
  for(let y=4.55;y<=158.5;y+=2.91){
    strip(b,y,6.013,y+.048,6.013,0x797670,'paint',80)
  }
  rotate(8,a=>{
    for(let y=4.24;y<=39;y+=3.85){
      const r=10.98-(2.8+y)*2.6/43.6
      b.pipe(point(a,r,y),point(a,r-.002,y+.028),1.038,0x878480,'paint',1.038,22,false)
    }
  },-.343)
}

function entrance(b){
  // Circular glazed podium and the covered link across the plaza.
  strip(b,-2.4,10.239,10.48,10.239,0x35606b,'podGlass',64,.5,.67,false)
  collar(b,10.36,10.785,.256,5.98,reveal)
  collar(b,10.676,10.47,.315,5.98,trim)
  for(const y of [3.48,5.14,7.79,9.84])collar(b,y,10.382,.128,10.19,0x314248)
  rotate(40,a=>brace(b,a,10.249,-1.,10.249,10.47,.055,0x32474d,'metal',6))
  b.at(0,0,0,-.466,()=>{
    b.box(-13.114,5.96,16.58,7.973,14.99,52.12,0x487284,'podGlass')
    for(let i=0;i<24;i++){
      const z=i*2.22-9.32
      b.box(-9.071,6.9,z,.29,12.89,.178,0x929390,'metal')
      if(i%3===0)b.box(-9.32,2.34,z,.621,6.71,.42,stone,'plaster')
    }
    for(const y of [4.49,8.44,12.16,13.48])b.box(-12.482,y,16.58,9.79,.319,52.42,bright,'metal')
    b.box(-9.248,4.91,15.525,4.85,.302,49.3,0x353c41,'metal')
  })
  b.at(0,0,0,1.835,()=>{
    b.box(0,.134,21.61,5.73,.58,5.762,0x222425)
    b.disc(0,.437,21.61,2.586,0x3c3c40,'paint',36)
    b.disc(0,.445,21.61,1.18,0x87594e,'paint',28)
  })
}

function construct(mat){
  const group=new T.Group()
  group.name='Sky Tower · Federal Street'
  const pieces=[]
  const b=new Build(group,towerLights(mat))
  const finish=(range)=>{
    const first=group.children.length
    b.flush('Sky Tower',range)
    for(const m of group.children.slice(first))pieces.push({range,m})
  }
  withSeed(19970803,()=>{
    shaft(b)
    skin(b)
    mast(b)
    finish(19500)
    equipment(b)
    finish(2150)
    entrance(b)
    joints(b)
    finish(742)
  })
  const [a,c]=toVilla(towerX,towerZ)
  group.position.set(a,plaza-home.alt,c)
  group.rotation.y=-home.angle
  group.updateMatrixWorld(true)
  return {group,pieces}
}

export function skyline(view,mat){
  let tower
  return (x,z)=>{
    const dist=Math.hypot(x-towerX,z-towerZ)
    if(!tower&&dist<19500){
      tower=construct(mat)
      view.scene.add(tower.group)
    }
    if(tower){
      tower.group.visible=dist<19500
      for(const {range,m} of tower.pieces)m.visible=dist<range
    }
  }
}
