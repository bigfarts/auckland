import data from './streetscape-trace-data.js'
import arterials from './streetscape-arterial-data.js'

// Orthophoto strokes are encoded once per full two-way street. Decode
// only nearby IDs. The little-endian stream has a sheet/clip index,
// a 100 m origin, decimetre suppression intervals and 5 cm coordinates.
const cache=new Map()
export function roadTrace(id){
  if(cache.has(id))return cache.get(id)
  const encoded=data[id]??arterials[id]
  if(!encoded)return
  const entry=decodeTrace(encoded)
  if(cache.size>=128)cache.delete(cache.keys().next().value)
  cache.set(id,entry)
  return entry
}

export function decodeTrace(encoded){
  const s=atob(encoded)
  const words=new Int16Array(s.length/2)
  for(let i=0;i<words.length;i++)words[i]=s.charCodeAt(i*2)|(s.charCodeAt(i*2+1)<<8)
  const unsigned=new Uint16Array(words.buffer)
  const parts=[]
  let i=1
  function u32(){
    const lo=unsigned[i++],hi=unsigned[i++]
    return lo+hi*65536
  }
  for(let n=words[0];n>0;n--){
    const x=words[i++]*1200,z=words[i++]*1200
    parts.push([x,z,u32(),u32()*.000001])
  }
  const x=words[i++]*100,z=words[i++]*100
  const count=unsigned[i++]
  const coverage=unsigned.subarray(i,i+count)
  i+=count
  const lines=[],bars=[]
  while(i<words.length){
    const n=words[i++],end=i+Math.abs(n)*2
    const p=words.subarray(i,end)
    if(n>0)lines.push(p)
    else bars.push(p)
    i=end
  }
  return {parts,x,z,coverage,lines,bars}
}

export function tracePaint(g,trace,item,colour,local){
  const x=trace.x-(local?item.x:0),z=trace.z-(local?item.z:0)
  if(trace.lines.length){
    g.lineJoin='round'
    g.beginPath()
    for(const p of trace.lines){
      g.moveTo(x+p[0]*.05,z+p[1]*.05)
      for(let i=2;i<p.length;i+=2)g.lineTo(x+p[i]*.05,z+p[i+1]*.05)
    }
    g.stroke()
  }
  if(trace.bars.length){
    g.beginPath()
    for(const p of trace.bars){
      g.moveTo(x+p[0]*.05,z+p[1]*.05)
      for(let i=2;i<p.length;i+=2)g.lineTo(x+p[i]*.05,z+p[i+1]*.05)
      g.closePath()
    }
    g.fillStyle=colour
    g.fill()
  }
}

// Keep the existing one-in-two marker cadence on verified broken paint.
// A lens belongs between two visible strokes on the same alignment.
// Never project it through an occlusion, on a solid or past a turn.
export function tracedReflectors(trace){
  if(trace.reflectors)return trace.reflectors
  const result=[]
  let previous,skip=false
  for(const p of trace.lines){
    const n=p.length
    const dx=(p[n-2]-p[0])*.05,dz=(p[n-1]-p[1])*.05
    const length=Math.hypot(dx,dz)
    if(length<1.65||length>4.43){
      previous=null
      continue
    }
    const x=trace.x+(p[0]+p[n-2])*.025,z=trace.z+(p[1]+p[n-1])*.025
    const tx=dx/length,tz=dz/length
    let fitted=false
    if(previous){
      const a=x-previous.x,b=z-previous.z,d=Math.hypot(a,b)
      if(d>8&&d<12.13&&(a*tx+b*tz)>.993*d&&
        (a*previous.tx+b*previous.tz)>.993*d){
        if(!skip)result.push({x:x-a*.5,z:z-b*.5,tx:a/d,tz:b/d})
        fitted=!skip
      }
    }
    previous={x,z,tx,tz}
    skip=fitted
  }
  trace.reflectors=result
  return result
}
