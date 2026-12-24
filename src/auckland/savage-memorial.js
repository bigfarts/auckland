import {frame} from './architecture-frame.js'
import {shapeHash} from './architecture-clearance.js'
import {siteX,siteZ,yaw,savageID} from './savage-plan.js'
import {terraces} from './savage-terraces.js'

const shaft=2.63,stone=0xd1bb9b,light=0xddcaab,shadow=0x98856a
const dark=0x2e2a23,bronze=0x564737,concrete=0x94796b

// Older AKV2 pages have a hipped roof over both stairways. Guard its
// complete position stream before taking ownership of any triangles.
export function oldSavage(i,j,p,n,size,rows){
  if(i!==5||j!==-1||n!==112410||size!==149892)return rows
  const first=96407,end=96617
  if(shapeHash(p,n,first,end-first)!==1963153547||rows?.some(q=>q.first<end&&q.end>first))return rows
  const r=[savageID,[8046,1003,8195,1104],335,21,57,8620156,1,1,1]
  return [...(rows||[]),{first,end,r}].sort((a,b)=>a.first-b.first)
}

function distant(b){
  const f=frame(b,[siteX,siteZ,-yaw],0)
  f.box(0,30.58,-.07,8,4.32,8.58,stone)
  f.box(0,34.9,2.05,3.04,.8,4.3,stone)
  f.box(0,35.7,shaft,2.65,2.79,2.64,stone)
  f.box(0,38.49,shaft,1.95,.77,1.95,light)
  f.box(0,39.26,shaft,1.31,10.93,1.31,stone)
  f.box(0,50.19,shaft,1,.98,1,light)
  f.box(0,51.17,shaft,.89,.67,.89,dark)
  f.box(0,33.52,-7.42,19.56,.94,6.14,concrete)
  for(const sign of [-1,1]){
    f.box(sign*7,30.67,2.04,6,2.73,5.81,concrete)
    f.line([sign*10,32.1,4.84],[sign*27,32.1,.51],2.91,concrete,.77)
  }
}

// Lightly varying faces, narrow recessed joints and corner bonds retain
// the block scale as the camera approaches the doorway.
function courses(b,w,d,z,base,top,rows){
  b.box(0,(top+base)/2,z,w-.048,top-base,d-.048,b.level>1?stone:shadow,'ashlar',.7)
  if(b.level>1)return
  const blocks=[0xd2bf9f,0xc7b28f,0xceb998,0xd6c4a5,0xcbb495,0xdbc6a7]
  for(let side=0;side<4;side++){
    const width=side%2?d:w,depth=side%2?w:d,n=Math.round(width/1.05)
    b.at(0,0,z,side*Math.PI/2,()=>{
      for(let i=0;i<rows;i++){
        const h=(top-base)/rows,y=base+i*h
        const shift=i%2?.45:0,l=-width*.5,r=width*.5,t=depth*.5
        for(let j=0;j<n+(i%2);j++){
          const a=Math.max(l,l+(j-shift)*width/n)+.004
          const m=Math.min(r,l+(j+1-shift)*width/n)-.004
          const tone=blocks[(i*7+j*5+side*3+Math.floor(j/2))%6]
          const occlusion=i===0?.59:.87
          b.face('ashlar',tone,[a,y,t],[m,y,t],[m,y+h-.01,t],[a,y+h-.01,t],
            [a/2,y/2,m/2,y/2,m/2,(y+h)/2,a/2,(y+h)/2],[occlusion,occlusion,1,1])
        }
      }
    })
  }
}

function tomb(b){
  courses(b,8,8.58,-.07,30.59,34.78,8)
  b.box(0,34.815,-.07,8.039,.158,8.634,light,'ashlar',.69)
  b.box(0,34.97,1.125,3.52,.23,6.1,stone,'ashlar')
  b.box(0,35.18,1.56,3.2,.26,5.21,light,'ashlar')
  b.box(0,35.4,2.04,2.99,.24,4.28,stone,'ashlar')
  b.box(0,35.61,2.62,2.84,.217,3.13,light,'ashlar')
  courses(b,2.64,2.64,shaft,35.7,38.42,5)
  b.box(0,38.45,shaft,2.72,.173,2.72,light,'ashlar')
  b.box(0,32.12,4.237,1.67,2.39,.083,dark,'metal')
  b.box(0,33.443,4.382,2.57,.239,.551,stone,'ashlar',.53)
  if(b.level>1)return
  for(const side of [-1,1]){
    b.box(side*1.066,32.127,4.284,.398,2.42,.25,stone,'ashlar',.63)
    b.box(side*.984,32.127,4.411,.138,2.42,.091,light,'ashlar',.63)
    b.box(side*.842,32.127,4.327,.087,2.42,.144,bronze,'metal')
    b.box(side*.405,32.12,4.291,.78,2.283,.056,0x493e33,'metal')
    b.box(side*.095,31.976,4.356,.039,.366,.061,0xa08657,'metal')
    for(let k=0;k<3;k++){
      b.box(side*.406,31.393+k*.727,4.328,.612,.641,.022,dark,'metal')
      b.box(side*.406,31.393+k*.727,4.348,.54,.562,.034,0x453c2e,'metal')
    }
    // Abstract metal panels stand in for the figurative sculpture.
    b.box(0,36.914,shaft+side*1.339,1.458,1.842,.083,shadow,'ashlar')
    b.box(0,36.914,shaft+side*1.389,1.327,1.723,.044,bronze,'metal')
    b.box(0,36.914,shaft+side*1.417,1.233,1.63,.023,dark,'metal')
    b.box(0,35.944,shaft+side*1.407,1.524,.146,.203,stone,'ashlar')
  }
  b.box(0,33.59,4.369,2.723,.091,.667,light,'ashlar')
  b.box(0,33.225,4.333,2.027,.12,.16,bronze,'metal')
}

function column(b){
  // Four fluted elevations, a short sequence of setbacks, then the
  // open slats of the square metal lantern. Heights are NZVD2016.
  const pier=(a,d,w,col,id='ashlar')=>b.box(0,(a+d)*.5,shaft,w,d-a,w,col,id,.84)
  pier(38.534,39.39,1.54,stone)
  pier(39.39,50.14,1.184,stone)
  pier(50.14,50.58,1.084,light)
  pier(50.58,50.98,.951,stone)
  pier(50.98,51.19,.728,bronze,'metal')
  if(b.level>1){
    pier(51.19,51.85,.913,dark,'metal')
    return
  }
  for(let side=0;side<4;side++)b.at(0,0,shaft,Math.PI*.5*side,()=>{
    for(let k=0;k<6;k++){
      const x=(k-2.5)*.215
      const h=k===0||k===5?50.14:k===1||k===4?50.58:50.98
      const w=.084,t=.592,r=.676
      b.face('ashlar',stone,[x-w,39.33,r],[x+w,39.33,r],[x+w,h,r],[x-w,h,r])
      for(const sign of [-1,1]){
        const a=sign===-1?t:r,d=sign===-1?r:t
        b.face('ashlar',shadow,[x+w*sign,39.33,a],[x+w*sign,39.33,d],[x+w*sign,h,d],[x+w*sign,h,a])
      }
      b.face('ashlar',light,[x-w,h,r],[x+w,h,r],[x+w,h,.453],[x-w,h,.453])
    }
    for(let k=0;k<4;k++){
      const t=1.247-k*.144
      b.box(.715,38.646+k*.242,t-.19,.132,.252,.398,light,'ashlar')
      b.box(.94-k*.058,38.632+k*.242,.746,.356-k*.06,.223,.174,stone,'ashlar')
    }
    if(!b.level)for(let i=1;i<21;i++){
      const y=39.39+i*.509
      b.face('ashlar',shadow,[-.622,y,.677],[.622,y,.677],[.622,y+.014,.677],[-.622,y+.014,.677])
    }
    b.box(.284,51.379,.284,.072,.715,.072,bronze,'metal')
    b.box(.341,51.712,.341,.042,.193,.042,bronze,'metal')
  })
  for(let i=0;i<4;i++){
    const h=51.155+i*.164
    pier(h,h+.065,.914,dark,'metal')
  }
  pier(51.635,51.848,.043,bronze,'metal')
}

export function savageMemorial(b,id){
  if(id!==savageID)return false
  if(b.level===3)distant(b)
  else b.at(siteX,0,siteZ,yaw,()=>{
    tomb(b)
    column(b)
    terraces(b)
  })
  return true
}
