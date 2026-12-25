// At ground level the two smaller sails share posts. The two raised
// fabric hoods have curved eaves and a short central spine, and the
// metal pavilion over the asphalt has straight eaves meeting at a point.
import {frame} from './architecture-frame.js'
import {fabric,fittedShade,paddedSupport} from './architecture-rewa-sails.js'
import {riverPoint,riverAxes,riverShade} from './architecture-riverhead-plan.js'

const edge=0xc3c8c3,steel=0x818c87,trim=0x395c46
function hipCover(b,q){
  const f=frame(b,riverAxes,0),{width,depth,crest,fall,pitch,high,point,row}=q
  const hood=crest>0,tone=hood&&q.id===3657124?0x759254:row[5],d=hood?.027:.132
  const n=hood?b.level===0?5:4:1
  const panel=fabric(b,riverPoint,riverAxes[2])
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]]
  const at=(u,v,h=high-Math.max((Math.abs(u)-crest)*fall,Math.abs(v)*pitch))=>{
    const [x,z]=point(u,v)
    return [x,h,z]
  }
  const low=([x,h,z])=>[x,h-d,z]
  const crown=([x,h,z])=>[x,h+.027,z]
  for(let k=0;k<4;k++){
    const [a,c]=corners[k],[e,g]=corners[(k+1)%4]
    const slope=t=>{
      const u=a+(e-a)*t,v=c+(g-c)*t
      const bow=hood?4*t*(1-t):0
      const lip=at(u*(width-.589*bow),v*(depth-.489*bow))
      return [lip,at(u*crest,0,high)]
    }
    // The laser sections sit low at mid-sheet, slightly high at the
    // diagonal seams. Raise the matching corner strut with its seam.
    const cloth=(t,p)=>{
      const [l,r]=slope(t),a=l.map((v,j)=>v+(r[j]-v)*p)
      a[1]+=(.043-.067*4*t*(1-t))*4*p*(1-p)
      return a
    }
    const slopeAt=([t,p])=>{
      const u=Math.min(p,.94)
      const [x,y,z]=cloth(t,u)
      const [a,c,d]=cloth(t+.0001,u),[e,h,k]=cloth(t,u+.0001)
      const det=(a-x)*(k-z)-(e-x)*(d-z)
      return [((c-y)*(k-z)-(h-y)*(d-z))/det,((a-x)*(h-y)-(e-x)*(c-y))/det]
    }
    for(let j=0;j<n;j++){
      const i=j/n,o=(j+1)/n
      const [l,t]=slope(i),[r]=slope(o)
      if(hood){
        const bands=f.coarse?1:2
        for(let m=0;m<bands;m++){
          const v=m/bands,w=(m+1)/bands
          const uv=a===e&&m===bands-1?[[i,v],[i,w],[o,v]]:[[i,v],[i,w],[o,w],[o,v]]
          const points=uv.map(([u,v])=>cloth(u,v))
          if(f.far)f.face(tone,...points)
          else panel(tone,points,uv.map(slopeAt),d)
        }
      }else{
        f.face(tone,r,l,t,null,27)
        if(!f.far)f.face(edge,low(t),low(l),low(r))
      }
      if(!f.far){
        const L=hood?cloth(i,0):l,R=hood?cloth(o,0):r
        f.face(hood?trim:steel,L,R,low(R),low(L))
        if(!j&&hood&&!f.coarse){
          const mid=low(cloth(0,.5))
          f.line(low(t),mid,.039,trim)
          f.line(mid,low(l),.039,trim)
        }else if(!j)f.line(low(t),low(l),hood?.039:.086,hood?trim:edge)
      }
    }
    const pole=hood?.07:-.273
    const [x,top,z]=at(a*(width+pole),c*(depth+pole))
    const [X,Z]=riverPoint(x,z)
    const base=f.far?row[2]*.1-.32:b.ground(X,Z)-.077
    const h=hood?top+.112:top-.098
    if(hood&&!f.coarse){
      paddedSupport(b,X,Z,base,h,1.352,trim,q.id===3657124?0x54694b:0x365c43)
      const [u,r,v]=slope(0)[0],[l,t]=riverPoint(u,v)
      b.pipe([l,r,t],[X,h-.036,Z],.021,steel,'paint',.021,5,false)
    }else f.line([x,base,z],[x,h,z],.132,hood?trim:edge)
    if(!f.far)b.hit(X,Z,.132,.132)
    if(!f.coarse&&!hood){
      const end=at(e*(width+pole),g*(depth+pole))
      f.line([x,h-.092,z],[end[0],h-.092,end[2]],.148,steel)
      const [l,t]=slope(0)
      f.line(crown(l),crown(t),.081,steel)
    }
  }
  if(hood&&!f.far)f.line(at(-crest,0,high),at(crest,0,high),.061,trim)
}

export function playgroundShade(b,r){
  const q=riverShade(r)
  if(!q)return false
  if(q.cloth)fittedShade(b,riverAxes,riverPoint,18,q.posts,[q.cloth])
  else hipCover(b,q)
  return true
}
