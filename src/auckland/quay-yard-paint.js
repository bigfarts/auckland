// White twist-lock guides and lane numbers at Fergusson. All lanes are
// painted in the same surveyed frame as scripts/auckland/cargo_yards.py.
// They stay registered when terrain resolution changes, with no decal mesh.
// Numerals are representative of the block, not operational slot numbers.
import grid from './quay-yard-grid.json' with {type:'json'}
import {deck} from './airport-finish.js'

const white=deck.roadWhite,amber=deck.roadAmber
const north=[3040,-1730,-.187]

// The unnamed service tracks inside the fence denote routes for trucks
// and straddles across the seal. Keep their finish close to the binder.
const aisles=new Set([58866561,806396613,809867661,809867664,809867665,809867666,
  809867668,809867669,809867670,809867671,809867672,809867673,809867674,809867675,
  809867676,809867677,809867678,809867679,820157884,857496774,857496775,857496776,
  863430739,1007204924,1007204927,1007204934,1007204939,1089426012,1153134786,
  1153134787,1153134788,1323824048,1323824049,1323824051,1323824052,1323824091])
export const yardAisle=id=>aisles.has(id)?deck.tar:null
const bars=[
  [-.2,-.422,.2,-.422],[.2,-.428,.2,0],[.2,0,.2,.428],
  [.2,.422,-.2,.422],[-.2,.428,-.2,0],[-.2,0,-.2,-.428],[-.2,0,.2,0]
]
const stencil=[63,6,91,79,102,109,125,7,127,111]
function trace(g,u,v,x,z){
  g.moveTo(u,v)
  g.lineTo(x,z)
}
function number(g,u,v,id,sign){
  const digits=String(id).padStart(3,'0')
  for(let i=0;i<3;i++){
    const n=stencil[+digits[i]],x=u+(i-1)*sign*.617
    for(let k=0;k<7;k++)if(n&(1<<k)){
      const [l,t,r,b]=bars[k]
      trace(g,x+sign*l,v+sign*t,x+sign*r,v+sign*b)
    }
  }
}
function layer(g,ink,width,draw){
  g.beginPath()
  g.lineWidth=width
  g.strokeStyle=ink
  draw()
  g.stroke()
}
function run(g,b,[x,z,a],u,v,w,d,draw){
  const c=Math.cos(a),s=Math.sin(a)
  const X=(b.cx-x)*c+(b.cz-z)*s,Z=(b.cz-z)*c-(b.cx-x)*s
  const radius=(Math.abs(c)+Math.abs(s))*(b.size*.5+2)+2.3
  if(X+radius<u||X-radius>u+w||Z+radius<v||Z-radius>v+d)return
  g.save()
  g.transform(c,s,-s,c,x,z)
  draw(X-radius,X+radius,Z-radius,Z+radius)
  g.restore()
}

function lanes(g,b,[x,z,a],[u,v,k,n,m,pitch,bay],prefix,main=false){
  // Work in a frame with the long axis along local +Z. For the second
  // pair of blocks the lanes turn ninety degrees, keeping their labels
  // facing the open aisle at each end.
  const lastRow=!k&&u>145?544:569
  if(!k){
    a+=Math.PI*.5
    const start=-u
    u=v;v=start;bay=-bay
  }
  const step=Math.abs(bay)
  const front=Math.min(v,v+(m-1)*bay)-step*.5
  const back=front+m*step
  const left=u-pitch*.5
  run(g,b,[x,z,a],left,front,pitch*n,back-front,(x0,x1,z0,z1)=>{
    const rows=[]
    for(let i=0;i<n;i++){
      const t=u+i*pitch
      if(t<x0-1.5||t>x1+1.5)continue
      // Clear the portal travel corridor at the seaward edge. The back
      // row also terminates earlier at the yellow carrier parking bays.
      if(main&&!k&&t>=lastRow)continue
      let start=front
      if(main&&k)while(start+step*.5<=6+.3*(t-24))start+=step
      if(start>z1||back<z0)continue
      rows.push([t,start,prefix+i])
    }
    layer(g,white,.109,()=>{
      for(const [t,start] of rows){
        const j0=Math.max(0,Math.floor((z0-start)/step))
        const j1=Math.min(Math.round((back-start)/step),Math.ceil((z1-start)/step))
        for(let j=j0;j<j1;j++){
          const f=start+j*step
          for(const s of [-1,1]){
            const p=t+s*1.288
            trace(g,p,f+.119,p,f+step-.119)
          }
          trace(g,t-1.273,f,t+1.273,f)
        }
        if(back<z1)trace(g,t-1.273,back,t+1.273,back)
      }
    })
    if(b.level)return
    // Heavier corner marks, isolated from the worn thin guide lines.
    layer(g,white,.214,()=>{
      for(const [t,start] of rows){
        const j0=Math.max(0,Math.ceil((z0-start)/step))
        for(let f=start+j0*step;f<back+.01&&f<z1;f+=step){
          for(const s of [-1,1]){
            trace(g,t+s*.973,f,t+s*1.357,f)
            trace(g,t+s*1.288,Math.max(start,f-.257),t+s*1.288,Math.min(back,f+.257))
          }
        }
      }
    })
    if(!prefix)return
    for(const ink of [white,amber])layer(g,ink,.134,()=>{
      for(const [t,start,id] of rows){
        if((id%10===0)!==(ink===amber))continue
        if(start>z0)number(g,t,start-.989,id,-1)
        if(back<z1)number(g,t,back+.989,id,1)
      }
    })
  })
}

// High reefers connect to the gallery. Keep the service corridor open
// at its ends, including the hatched lead-in to the switchboard.
function chilled(g,b,[,x,z,a,start,count,offsets]){
  const left=start-2.1045,w=count*4.209
  run(g,b,[x,z,a],left-2,-16,w+4,54,()=>{
    for(const v of offsets){
      const half=Math.abs(v)<15?6.246:3.187
      layer(g,white,.114,()=>{
        for(let i=0;i<count;i++){
          const t=start+i*4.209
          g.rect(t-1.293,v-half,2.586,2*half)
        }
      })
      if(half<5)continue
      const y=v<0?v-half-.207:v+half+.207
      layer(g,amber,.128,()=>{
        trace(g,left,y,left+w,y)
        for(const t of [left,left+w-1.329]){
          g.rect(t,v-half,1.329,half*2)
          for(let y=v-half;y<v+half-1.33;y+=1.752)trace(g,t,y,t+1.329,y+1.329)
        }
      })
    }
  })
}
// Give-way triangles in the one-way circuits. Rotate the tip toward
// the approach, retaining the open blacktop through the centre.
function yieldMark(g,u,v,t){
  g.save()
  g.transform(Math.cos(t),Math.sin(t),-Math.sin(t),Math.cos(t),u,v)
  g.beginPath()
  g.moveTo(-1.082,-2.56)
  g.lineTo(1.082,-2.56)
  g.lineTo(0,2.56)
  g.closePath()
  g.moveTo(-.635,-1.58)
  g.lineTo(.635,-1.58)
  g.lineTo(0,1.523)
  g.closePath()
  g.fillStyle=white
  g.fill('evenodd')
  g.restore()
}
function approaches(g,b){
  run(g,b,north,12,216,244,405,()=>{
    // Intersections at either end of the two centre blocks.
    for(const [x,z,r] of [[16.13,223.9,0],[143.44,235.72,1],[237.52,207.8,2],
      [16.4,401,0],[143.4,412.5,1],[269.3,383.32,2],[22.2,605.09,0]]){
      g.save()
      g.translate(x,z)
      g.rotate(r*Math.PI*.5)
      layer(g,white,.226,()=>{
        trace(g,0,12.47,0,0)
        trace(g,0,0,27.711,0)
      })
      yieldMark(g,12.974,4.97,-Math.PI*.5)
      g.restore()
    }
  })
  run(g,b,north,-21,-52,291,673,()=>{
    layer(g,amber,.149,()=>{
      for(const offset of [0,3.47]){
        g.moveTo(-9.7+offset,566.7)
        g.lineTo(-9.7+offset,-29.07)
        g.quadraticCurveTo(-9.7+offset,-46.93+offset,6.2,-41.914+offset)
        g.lineTo(237.47,30.664+offset)
      }
      trace(g,232.76,45.48,234.92,145.39)
    })
    layer(g,white,.119,()=>{
      for(const [u,v] of [[27.4,232.66],[154.64,230.31],[30.19,409.82],[153.2,405.18]]){
        trace(g,u,v,u+103.91,v)
      }
    })
  })
  // Angled truck transfer deck beside the eastern seawall.
  run(g,b,north,274,172,78,280,()=>{
    layer(g,white,.132,()=>{
      trace(g,317.197,220.217,317.242,434.118)
      trace(g,322.07,230.106,322.238,432.08)
      trace(g,325.222,229.446,325.36,431.97)
      trace(g,339.843,220.482,341.438,413.055)
      trace(g,343.13,220.428,344.805,413.177)
      for(let i=0;i<20;i++){
        const v=241.349+i*10.172
        const tip=Math.min(338.157,338.303-Math.max(0,v-408)*.634)
        trace(g,325.27,v,tip,v+tip-325.27)
        trace(g,tip-1.39,v+tip-326.66,tip-.361,v+tip-326.58)
        trace(g,tip-1.39,v+tip-326.66,tip-1.329,v+tip-325.588)
      }
      for(let v=229.71;v<428;v+=13.13){
        trace(g,317.19,v,322.09,v+4.92)
      }
    })
    layer(g,amber,.124,()=>{
      for(let i=0;i<20;i++){
        const v=221.82+i*10.172
        trace(g,281.61,v-30.17,315.97,v+4.27)
      }
    })
    yieldMark(g,330.318,193.7,0)
    yieldMark(g,324.17,436.24,Math.PI)
  })
}

// The survey's parking polygons are individual 5.6 by 11.2 m stalls,
// not separate driveways. Retain the continuous apron between them.
const westBays=[3126,-1104,-.809]
function carrierPads(g,b){
  g.fillStyle=deck.tar
  run(g,b,north,-14.5,615,103,15,()=>g.fillRect(-14.5,615,103,15))
  run(g,b,westBays,-34,-4.4,36,14,()=>g.fillRect(-34,-4.4,36,14))
  // Heavy truck turns at the eastern transfer bays use poured slabs.
  const transfer=[3360,-1420,-.187]
  run(g,b,transfer,33,-196,26,265,()=>{
    g.fillStyle=deck.concrete
    g.fillRect(33,-196,26,265)
  })
}
function carrierLines(g,b){
  const hatch=(x,v,end)=>{
    g.rect(x-.491,v,.982,end-v)
    for(let z=v+.25;z<end-1.1;z+=1.326)trace(g,x-.491,z,x+.491,z+1.031)
  }
  run(g,b,north,-16,615,106,34,()=>{
    layer(g,amber,.137,()=>{
      for(let i=0;i<8;i++){
        hatch(-14.01+i*6.959,617.684,Math.min(647.39,639+.923*i))
        hatch(38.77+i*7.007,617.064,647.39)
      }
    })
  })
  run(g,b,westBays,-54,-5,59,29,()=>{
    layer(g,amber,.131,()=>{
      for(let i=0;i<9;i++)hatch(2.241-i*6.984,-3.818,20.361)
    })
  })
}


function siding(g,b){
  // White setback lines on the loading aisle. The pitch changes at the
  // west gate and the line pair terminates before the eastern bend.
  run(g,b,[2366.4,-1155,.337986],46,-19,511,18,()=>{
    const edge=u=>-13.48-.00347*u
    layer(g,white,.127,()=>{
      for(const [a,d] of [[75.63,239.11],[263.32,524.76]])for(const off of [0,1.151]){
        trace(g,a,edge(a)+off,d,edge(d)+off)
      }
      trace(g,47.911,-8.403,176.48,-8.784)
      trace(g,52.23,-4.071,101.645,-4.332)
      for(let x=178.47;x<462.22;x+=7.292){
        trace(g,x,edge(x)+7.411,x+3.187,edge(x+3.187)+7.411)
      }
    })
    layer(g,amber,.117,()=>{
      for(const u of [75.72,171.7,219.48,263.38,396.2,495.63]){
        for(let x=u;x<u+16.66;x+=1.576){
          trace(g,x,edge(x),x+1.16,edge(x)+1.15)
        }
      }
    })
  })
}
export function yardBays(g,b){
  const r=b.size*.5+2
  if(b.cx+r<2400||b.cx-r>3465||b.cz+r< -1818||b.cz-r> -950)return
  g.save()
  carrierPads(g,b)
  if(b.level>=2){g.restore();return}
  g.lineCap='butt'
  g.lineJoin='miter'
  const block=[101,125,201,301,401,501]
  grid.northern.forEach((row,j)=>lanes(g,b,north,row,block[j],true))
  const [x,z,rack,u,v,n,m,du,dv]=grid.western
  lanes(g,b,[x,z,rack],[u,v,1,n,m,du,dv],517)
  for(const [a,q,w,d,h,l] of grid.receiving)lanes(g,b,grid.inner,[a,q,1,w,d,h,l],0)
  for(const [a,q,w,d] of grid.south)lanes(g,b,grid.inner,[a,q,0,d,w,2.764,6.493],0)
  for(const [x,z] of grid.inspection)lanes(g,b,[x,z,0],[0,2.638,0,7,2,2.736,6.485],0)
  for(const row of grid.reefers)chilled(g,b,row)
  approaches(g,b)
  siding(g,b)
  carrierLines(g,b)
  g.restore()
}
