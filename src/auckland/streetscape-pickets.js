// Dressed radiata pickets. Genia lists Gothic, Colonial, Cape Cod
// and square heads in 70 × 19 mm sizes. The placement and cut style
// are inferred. A property keeps its profile on both fence and gate.
// https://www.genia.co.nz/pickets
// https://www.genia.co.nz/gates
import {shade} from '../mesh.js'

const pointed=[[-1,0],[0,.053],[1,0]]
const clipped=[[-1,0],[-.539,.017],[.539,.017],[1,0]]
const round=[[-1,0],[-.707,.024],[0,.035],[.707,.024],[1,0]]
const profiles=[pointed,clipped,round,null,pointed,pointed,round,clipped]

// Surround a narrow lozenge cut with two sloping shoulders. Splitting
// the concave outlines here keeps each cheek a convex quadrilateral.
function notch(b,x,y,half,col,grain){
  let w=half
  for(const next of [.651*half,half]){
    const right=x+w,left=x-w,r=x+next,l=x-next
    const top=y+.0146
    grain([left,y,.01],[right,y,.01],[r,top,.01],[l,top,.01])
    grain([right,y,-.01],[left,y,-.01],[l,top,-.01],[r,top,-.01])
    b.face('paint',col,[right,y,.01],[right,y,-.01],[r,top,-.01],[r,top,.01])
    b.face('paint',col,[left,y,-.01],[left,y,.01],[l,top,.01],[l,top,-.01])
    y=top
    w=next
  }
  return y
}

function head(b,x,y,half,col,key,u,top,front){
  const shape=(key>>>4)&7
  const row=profiles[shape]
  if(!row){
    b.face('paint',col,[x-half,y,.01],[x+half,y,.01],[x+half,y,-.01],[x-half,y,-.01])
    return
  }
  // The exposed end grain is sealed. Keep the grain and the eased
  // arris continuous across the two broad faces, including the notch.
  const mid=u+.495,scale=.495/half
  const high=y
  function grain(a,c,d,e){
    const sign=a[2]>0?front:-1
    const uv=[]
    for(const p of e?[a,c,d,e]:[a,c,d])uv.push(sign*(mid+(p[0]-x)*scale),top+p[1]-high)
    b.face('paling',col,a,c,d,e,uv,a[2]>0?null:[.95,.95,.95,.95])
  }
  if(shape===4)y=notch(b,x,y,half,col,grain)
  const a=[x-half,y,.01],c=[x-half,y,-.01]
  let left=a,rear=c
  for(let i=1;i<row.length;i++){
    const [u,v]=row[i]
    const right=[x+u*half,y+v,.01],back=[x+u*half,y+v,-.01]
    b.face('paint',col,left,right,back,rear)
    if(i>1){
      grain(a,right,left)
      grain(c,rear,back)
    }
    left=right;rear=back
  }
}

export function picketBoard(b,x,low,high,w,col,key,i,nominal){
  const half=w*.5,a=x-half,c=x+half
  // Each plank follows its own grain. Encode the rail height separately
  // from the cut line so the nail heads slope with the rails even on
  // a scalloped fence. The gate has physical screws on the outward face.
  const offset=1+Math.abs(key+i*71)%231
  const u=offset+.005,v=offset+.995
  const base=1536+4*Math.round((nominal||1)*48)+.25,top=base+high-low
  const side=shade(col,.908)
  const front=nominal?1:-1
  b.face('paling',col,[a,low,.01],[c,low,.01],[c,high,.01],[a,high,.01],
    [front*u,base,front*v,base,front*v,top,front*u,top],[.636,.65,1,1])
  b.face('paling',col,[c,low,-.01],[a,low,-.01],[a,high,-.01],[c,high,-.01],
    [-v,base,-u,base,-u,top,-v,top],[.621,.617,.948,.953])
  // Unfold the two 20 mm returns into the same upright grain bands.
  // Each has a separate cut. Negative U excludes the face fasteners.
  const ends=[.756,.844,.996,.978]
  b.face('paling',side,[c,low,.01],[c,low,-.01],[c,high,-.01],[c,high,.01],
    [-256-u,base,-256-v,base,-256-v,top,-256-u,top],ends)
  b.face('paling',side,[a,low,-.01],[a,low,.01],[a,high,.01],[a,high,-.01],
    [-512-u,base,-512-v,base,-512-v,top,-512-u,top],ends)
  b.face('paint',side,[a,low,-.01],[c,low,-.01],[c,low,.01],[a,low,.01])
  head(b,x,high,half,col,key,u,top,front)
}
