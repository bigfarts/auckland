import data from './streetscape-trace-data.js'

// Orthophoto strokes are encoded once per full two-way collector. Decode
// only nearby IDs. The little-endian stream has a sheet/clip index,
// a 100 m origin, decimetre suppression intervals and 5 cm coordinates.
const cache=new Map()
export function roadTrace(id){
  if(cache.has(id))return cache.get(id)
  const encoded=data[id]
  if(!encoded)return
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
  const entry={parts,x,z,coverage,lines,bars}
  if(cache.size>=128)cache.delete(cache.keys().next().value)
  cache.set(id,entry)
  return entry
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
