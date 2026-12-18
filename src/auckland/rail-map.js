import {corridors,stationLines} from './rail-map-data.js'
import {lineColours} from './station-signs.js'

export const serving=title=>stationLines[title]||[]
const layouts=[]
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))

// Offset the services in screen pixels along one continuous track
// tangent. Without the half-angle correction the bands converge in
// bends. Cap the mitre at a switch or very short surveyed stub.
function normals(track){
  let x=0,z=0
  const vectors=[]
  for(let i=0;i<track.length;i++){
    const [a,b]=track[i]
    const [c,d]=track[i+1]||track[i]
    const len=Math.hypot(d-b,c-a)
    const u=len?(b-d)/len:x,v=len?(c-a)/len:z
    const k=Math.max(.65,1+u*x+v*z)
    vectors.push([(x+u)/k,(z+v)/k])
    x=u;z=v
  }
  return vectors
}
function prepare(){
  for(const {track,lines} of corridors){
    if(track.length<2||!lines.length)continue
    const vectors=normals(track)
    // Do not project the entire regional railway on a local map update.
    for(let start=0;start<track.length-1;start+=56){
      const end=Math.min(start+56,track.length-1)
      let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
      for(let j=start;j<=end;j++){
        const [a,b]=track[j]
        left=Math.min(left,a);top=Math.min(top,b)
        right=Math.max(right,a);bottom=Math.max(bottom,b)
      }
      layouts.push({left,right,top,bottom,start,end,track,lines,vectors})
    }
  }
}

function stroke(ctx,segment,offset,width,ink){
  const {start,end,track,vectors}=segment
  ctx.beginPath()
  for(let i=start;i<=end;i++){
    const p=track[i],n=vectors[i]
    const u=p[0]+offset*n[0],v=p[1]+offset*n[1]
    if(i===start)ctx.moveTo(u,v)
    else ctx.lineTo(u,v)
  }
  ctx.lineWidth=width
  ctx.strokeStyle=ink
  ctx.stroke()
}

export function railwayLines(ctx,x,z,rx,rz,scale,mini){
  if(!layouts.length)prepare()
  const margin=14/scale
  const nearby=layouts.filter(a=>a.left<=x+rx+margin&&a.right>=x-rx-margin&&
    a.top<=z+rz+margin&&a.bottom>=z-rz-margin)
  if(!nearby.length)return
  const size=mini?2.65:clamp(3.25+.44*Math.log2(scale/.046),1.24,5.8)
  const gap=(mini?.43:clamp(size*.161,.28,.85))/scale
  const halo=(mini?1.82:clamp(size*.69,1,3.4))/scale
  const widths=[0,size/scale,size*.865/scale,size*.763/scale,size*.702/scale]
  ctx.save()
  ctx.lineJoin=ctx.lineCap='round'
  // Stroke all casings first so a white gap cannot cut through a join.
  for(const a of nearby){
    const count=a.lines.length
    const width=widths[count]*count+gap*(count-1)+halo
    stroke(ctx,a,0,width,mini?'#14252afb':'#fffefa')
  }
  for(const a of nearby){
    const width=widths[a.lines.length]
    for(let i=0;i<a.lines.length;i++){
      const offset=(i-(a.lines.length-1)*.5)*(width+gap)
      stroke(ctx,a,offset,width,lineColours[a.lines[i]][0])
    }
  }
  ctx.restore()
}
