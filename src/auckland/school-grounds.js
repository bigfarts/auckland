import {schoolWalks} from './school-levels.js'
import {pointLoopApron} from './streetscape-point-loop.js'
import {schoolAprons} from './school-grounds-data.js'

// Encoded rings are metre offsets quantised to the 5 cm source grid.
// This is deliberately below footpaths, mobility bays and road paint.
const plots=new Map()
for(const p of schoolAprons){
  const [x,z,a,c]=p
  for(let i=Math.floor(x/240);i<=Math.floor(a/240);i++)
    for(let j=Math.floor(z/240);j<=Math.floor(c/240);j++){
      const key=i*65536+j
      if(!plots.has(key))plots.set(key,[])
      plots.get(key).push(p)
    }
}
export function schoolCourts(g,b,pad,colour){
  const x0=b.ox-pad,z0=b.oz-pad,x1=b.ox+b.size+pad,z1=b.oz+b.size+pad
  let used
  for(let i=Math.floor(x0/240);i<=Math.floor(x1/240);i++)
    for(let j=Math.floor(z0/240);j<=Math.floor(z1/240);j++){
      const candidates=plots.get(i*65536+j)
      if(!candidates)continue
      for(const row of candidates){
        const [x,z,a,c]=row
        if(x>x1||a<x0||z>z1||c<z0||used?.has(row))continue
        used??=new Set()
        used.add(row)
        g.fillStyle=colour
        g.beginPath()
        for(const p of pointLoopApron(row,b.region)){
          g.moveTo(x+p[0]*.05,z+p[1]*.05)
          for(let k=2;k<p.length;k+=2)g.lineTo(x+p[k]*.05,z+p[k+1]*.05)
          g.closePath()
        }
        g.fill('evenodd')
      }
    }
}

const stone=0x91908b,edge=0x74736e
function slab(b,a,c,y,h,l,r,u,v,colour,front=false,rear=false){
  const d=b.level?1.094:.69
  b.face('path',colour,[a,y,l],[a,y,r],[c,h,v],[c,h,u])
  b.face('path',edge,[a,y,l],[c,h,u],[c,h-d,u],[a,y-d,l])
  b.face('path',edge,[a,y-d,r],[c,h-d,v],[c,h,v],[a,y,r])
  if(front)b.face('path',edge,[a,y,l],[a,y-d,l],[a,y-d,r],[a,y,r])
  if(rear)b.face('path',edge,[c,h,u],[c,h,v],[c,h-d,v],[c,h-d,u])
}

function handrails(b,a,c,low,high,v){
  const n=Math.ceil((c-a)/1.46)
  for(let j=0;j<=n;j++){
    const x=a+(c-a)*j/n,y=low+(high-low)*j/n
    b.box(x,y+.401,v,.054,1.026,.054,0x605f58,'metal')
    if(!b.level)b.box(x,y+.021,v,.13,.136,.128,0x4e4b43,'metal')
  }
  for(const h of [.491,.92])b.line(a,low+h,v,c,high+h,v,.048,.052,0xb2b5af,'metal')
  for(const [x,y,s] of [[a,low,-1],[c,high,1]]){
    b.box(x+s*.138,y+.92,v,.306,.048,.052,0xb2b5af,'metal')
    b.box(x+s*.271,y+.835,v,.05,.208,.052,0xb2b5af,'metal')
  }
}

// A rocked edge is a short upstand supported by returns on the exposed
// stair flank. The block joints continue up the flight with the treads.
function cheek(b,a,c,y,h,v,lift){
  if(!lift)return
  const length=c-a,n=Math.ceil(length/.42)
  const pigment=[0x504b43,0x61594e,0x534e45,0x514e4b,0x6b6258]
  b.line(a,y+lift-.29,v,c,h+lift-.29,v,.615,.304,0x46433d,'rock')
  if(b.level)return
  for(let j=0;j<n;j++){
    const t=(j+.5)/n,k=(j*13+Math.floor(29*Math.abs(v)))%pigment.length
    b.box(a+length*t,y+(h-y)*t+lift-.058,v,
      length/n+.018,.208+.013*k,.354+.015*(k%3),pigment[k],'rock',.82)
  }
}

function stairs(b,p){
  const parts=p.parts
  for(let k=0;k<parts.length;k++){
    const {start:a,top:c,low:y,high:h,l,r,min,max,count,sides}=parts[k]
    if(!count){
      slab(b,a,c,y,h,l,r,min,max,0xa9a59a,k===0,k===parts.length-1)
      continue
    }
    const step=(c-a)/count,rise=(h-y)/count
    for(let j=0;j<=count;j++){
      const x=Math.max(a,a+step*(j-.5)),end=Math.min(c,a+step*(j+.5)),z=y+rise*j
      slab(b,x,end,z,z,l,r,l,r,j%3===2?0x898986:stone,j>0)
      if(b.level||!j)continue
      // Weathered granite nosing and a recessed line of bedding mortar.
      b.box(x+.017,z-.016,(l+r)*.5,.049,.037,r-l-.016,0xb5b1a4,'path')
      b.box(x-.002,z-.041,(l+r)*.5,.009,.014,r-l-.022,0x534e49,'path')
      const bays=Math.max(1,Math.round((r-l)/1.265))
      for(let m=1;m<bays;m++){
        const v=l+(r-l)*m/bays
        b.face('path',0x55544e,[x+.042,z+.0025,v-.004],[x+.042,z+.0025,v+.004],
          [end-.002,z+.0025,v+.004],[end-.002,z+.0025,v-.004])
      }
    }
    if(p.rail){
      handrails(b,a,c,y,h,l+.126)
      handrails(b,a,c,y,h,r-.126)
    }else if(sides){
      cheek(b,a,c,y,h,l-.127,sides[0])
      cheek(b,a,c,y,h,r+.127,sides[1])
    }
  }
}

export function schoolStairs(b){
  // A single owner emits the full run even if it crosses a terrain seam.
  for(const p of schoolWalks){
    if(!b.covers((p.xmin+p.xmax)*.5,(p.zmin+p.zmax)*.5))continue
    b.at(p.x,0,p.z,Math.atan2(-p.tz,p.tx),()=>stairs(b,p))
  }
}
