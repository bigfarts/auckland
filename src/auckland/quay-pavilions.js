// Quay Street Public Shelters, HNZPT 670. Both surviving shelters
// have overhanging tiled roofs, half timbering and a lantern. Te
// Wharekura retains a view to the tide through its central passage.
// https://www.heritage.org.nz/list-details/670/Public%20Shelters%20%28Former%29
// https://www.tewharekura.com/about-us
import {hipTiles} from './quay-stonework.js'
import {frame} from './architecture-frame.js'
import {elevation} from './architecture-elevation.js'
import {kiosks} from './quay-plaza.js'

const red=0x683128,edge=0x874437,stucco=0xddd2b8,brick=0x985944
const tile=0xa85039,clay=0xb66b49,dark=0x403333

function doorPanel(b,x,z){
  // Warm timber fins framing each door, with a pale pierced panel.
  b.box(x,1.403,z,.544,2.967,.396,0x573930,'plaster')
  b.box(x,1.995,z+.207,.487,1.73,.026,0xe2ddc9)
  for(let j=0;j<8;j++){
    const u=.223-j*.063
    b.line(x+u,1.156,z+.225,x-u*.616,2.808,z+.225,.021,.031,0x683e2a)
  }
}
function bench(b){
  const silver=0x73736d,seat=0x998978
  for(const u of [-1.49,0,1.49])b.box(u,.168,3.005,.067,.573,.522,silver)
  if(b.level>0){
    b.box(0,.441,3.052,3.344,.122,.508,seat)
    b.box(0,.647,2.855,3.344,.367,.075,seat)
    return
  }
  for(let k=0;k<4;k++)b.box(0,.45,2.91+.113*k,3.356,.075,.101,seat,'siding')
  for(let k=0;k<3;k++)b.box(0,.56+.119*k,2.85-.023*k,3.356,.102,.067,seat,'siding')
  for(const u of [-1.49,0,1.49])for(const h of [.57,.813]){
    b.box(u,h,2.895,.023,.023,.035,0x4f4e49)
  }
}
function side(b,w,seed){
  const r=w*.5
  const m=w>4?4:3
  const pane=.55
  const half=m*pane*.5
  b.box(0,1.16,.108,w+.041,.176,.145,red)
  b.box(0,2.829,.107,w+.113,.198,.173,red)
  elevation(b,-half,1.264,half,2.766,.104,16,seed,0x3d5356,1,m)
  b.box(0,1.26,.154,half*2+.173,.107,.17,edge)
  for(let k=0;k<=m;k++)b.box(-half+k*pane,2.014,.16,k===0||k===m?.106:.068,1.566,.118,red)
  for(const t of [-1,1]){
    b.box(t*(r-.044),1.994,.081,.139,1.754,.168,red)
    b.box(t*(r-.624),1.994,.097,.093,1.636,.113,red)
    b.line(t*(r-.032),2.782,.154,t*(half+.123),1.239,.154,.083,.056,red)
  }
  if(b.level>=2)return
  for(let j=1;j<=5;j++)b.box(0,1.265+j*.252,.145,half*2,.029,.048,red)
  for(let k=0;k<m;k++){
    for(let j=1;j<3;j++)b.box(-half+(k+j/3)*pane,2.014,.139,.024,1.417,.05,red)
  }
  for(let j=0;j<=9;j++){
    const u=(j/9-.5)*w
    b.line(u,2.932,.064,u,3.047,.811,.091,.093,red)
  }
  for(const s of [-1,1])b.line(s*(r-.743),2.915,.066,s*(r-.743),2.973,.719,.143,.132,dark)
}
function roof(b,f,k){
  // Hips and the two street-facing gablets have different pitches.
  const w=7.956,d=3.54,h=3.039,r=4.27,e=4.572
  const a=[-w,h,d],c=[w,h,d],g=[w,h,-d],p=[-w,h,-d],l=[-e,r,0],u=[e,r,0]
  const tiles=hipTiles(b,f,k,tile)
  tiles(a,c,u,l);tiles(g,p,l,u)
  tiles(p,a,l);tiles(c,g,u)
  f.box(0,h-.137,0,w*2,.137,d*2,red,red,true)
  f.box(0,4.056,0,.986,.568,.959,edge)
  f.box(0,4.479,0,1.063,.132,1.062,red)
  f.box(0,5.018,0,1.019,.071,1.025,red)
  for(const s of [-1,1])for(const k of [-1,1]){
    f.line([.379*s,4.459,.363*k],[.331*s,5.03,.318*k],.077,red)
  }
  for(let j=0;j<4;j++){
    const corners=[[-.57,.57],[.57,.57],[.57,-.57],[-.57,-.57]]
    const a=corners[j],p=corners[(j+1)%4]
    f.face(tile,[a[0],5.081,a[1]],[p[0],5.081,p[1]],[0,5.29,0])
  }
  f.line([0,5.061,0],[0,6.114,0],.043,dark)
  if(f.far)return
  for(const [m,t] of [[a,l],[p,l],[c,u],[g,u],[l,u]])f.line(m,t,.118,clay)
  for(const q of [1,-1]){
    const x=q*4.152
    const a=[x-1.566,3.771,1.624],c=[x+1.566,3.771,1.624]
    const peak=[x,4.477,1.624],inner=[x,4.477,-.221]
    f.face(stucco,a,c,peak)
    tiles([a[0],3.771,-.221],a,peak,inner)
    tiles(c,[c[0],3.771,-.221],inner,peak)
    for(const t of [a,c]){
      f.line(t,peak,.15,red)
      f.line(t,[t[0],3.772,-.221],.081,red)
    }
    f.line(a,c,.103,red)
    f.line([x,3.789,1.64],[x,4.442,1.64],.081,red)
    f.line(peak,inner,.131,clay)
    f.line([x,4.417,1.64],[x,4.694,1.64],.081,red)
  }
  if(b.level<2){
    for(const q of [1,-1]){
      f.line([-w,2.99,d*q],[w,2.99,d*q],.047,0x965547)
      f.line([w*q,2.99,-d],[w*q,2.99,d],.047,0x965547)
      for(let j=0;j<4;j++){
        const x=(1.139+.904*j)*q
        f.line([x-.174,4.267,0],[x,4.426,0],.066,tile)
        f.line([x+.174,4.267,0],[x,4.426,0],.066,tile)
      }
    }
  }
}

export function shelter(b,id){
  const k=kiosks.find(p=>p.id===id)
  const f=frame(b,[k.x,k.z,k.r],k.y)
  const west=id===4033608
  roof(b,f,k)
  if(f.far){
    for(const q of [-1,1]){
      const x=4.25*q
      f.box(x,-.376,0,5.62,1.626,5.536,brick)
      f.box(x,1.192,0,5.588,1.829,5.452,stucco)
      for(const s of [-1,1])f.glass(0x573e32,8,4,1,[x-1.25*s,1.294,2.74*s],[x+1.25*s,1.294,2.74*s],
        [x+1.25*s,2.836,2.74*s],[x-1.25*s,2.836,2.74*s])
    }
    if(!west)f.box(0,-.203,0,3.17,3.25,5.15,0x443935)
    return
  }
  b.at(k.x,k.y,k.z,-k.r,()=>{
    for(const q of [-1,1]){
      const x=4.254*q
      b.at(x,0,0,0,()=>{
        b.box(0,.337,0,5.633,1.635,5.535,brick,'archBrick',.636)
        b.box(0,1.995,0,5.594,1.797,5.449,stucco,'plaster',.818)
        b.box(0,1.117,0,5.706,.127,5.639,0x7f4837)
        for(const s of [-1,1]){
          b.at(0,0,2.73*s,s===1?0:Math.PI,()=>{
            side(b,5.613,q+s+19)
          })
          if(s===1||!west)b.at(0,0,0,s===1?0:Math.PI,()=>bench(b))
        }
        b.at(q*2.8,0,0,q*Math.PI*.5,()=>side(b,5.468,q+16))
        if(west)b.at(-q*2.802,0,0,-q*Math.PI*.5,()=>{
          elevation(b,-1.067,.14,1.067,2.713,.02,16,23,0x415055,1,2)
          b.box(0,1.418,.059,.083,2.559,.085,red)
          b.box(0,.274,.058,2.173,.353,.082,red)
          b.box(0,2.608,.04,2.236,.226,.062,red)
        })
      })
      if(west){
        b.box(1.332*q,1.18,-2.484,.211,3.481,.224,red)
        if(b.level===0)doorPanel(b,1.428*q,2.55)
        else b.box(1.428*q,1.337,2.55,.514,3.106,.477,red)
      }
      if(b.level===0){
        b.pipe([6.878*q,-.151,2.959],[6.878*q,2.96,2.959],.046,0x693d32,'paint',.047,7)
        b.pipe([6.878*q,2.72,2.959],[6.878*q,2.984,3.262],.048,0x633b31,'paint',.048,7)
      }
    }
    if(west){
      b.box(0,2.759,0,2.877,.273,5.211,red)
      b.box(0,3.162,3.547,2.223,.41,.067,0x49322c)
      b.label('TE WHAREKURA',0,3.159,3.588,2.186,.37,0xefe8d8,0x49322c,'shop')
      b.box(0,2.638,0,.973,.048,.182,0xf2dbaf,'archSign')
    }else{
      b.box(0,1.234,0,2.91,3.533,4.976,red)
      for(const s of [-1,1])b.at(0,0,2.504*s,s===1?0:Math.PI,()=>{
        elevation(b,-1.239,.067,1.239,2.596,.026,16,19,0x47606b,1,2)
        b.box(0,1.344,.063,.056,2.579,.071,0x413332)
        b.box(0,2.469,.072,2.516,.064,.07,0x423535)
        b.box(0,2.802,.094,3.052,.367,.119,red)
        if(s===1)b.label('Fullers360',0,2.798,.16,2.179,.31,0xeee7d8,red,'shop')
      })
    }
  })
}
