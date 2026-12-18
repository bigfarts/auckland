import data from './streetscape-centre-data.js'

// The survey only adds paint on ordinary two-way streets. Retain the
// measured gaps, including in the long view. Each sheet is 1200 m wide.
const cache=new Map(),empty=[]
export function centreStrokes(x,z){
  const id=(x/1200)+'_'+(z/1200)
  if(cache.has(id))return cache.get(id)
  if(!data[id])return empty
  const raw=atob(data[id]),a=new Int16Array(raw.length/2),strokes=[]
  for(let i=0;i<a.length;i++)a[i]=raw.charCodeAt(i*2)|(raw.charCodeAt(i*2+1)<<8)
  let i=0
  while(i<a.length){
    const n=a[i++],p=a.subarray(i,i+2*n)
    let left=p[0],right=p[0],top=p[1],bottom=p[1]
    for(let j=2;j<p.length;j+=2){
      left=Math.min(left,p[j]);right=Math.max(right,p[j])
      top=Math.min(top,p[j+1]);bottom=Math.max(bottom,p[j+1])
    }
    strokes.push({left,right,top,bottom,p})
    i+=2*n
  }
  if(cache.size>=48)cache.delete(cache.keys().next().value)
  cache.set(id,strokes)
  return strokes
}

// Near tiles use projected metres. The distant road atlas is already
// positioned in sheet space and uses green for paint instead of blue.
export function centrePaint(g,x,z,b=null){
  const strokes=centreStrokes(x,z)
  if(!strokes.length)return
  const ox=b?x:0,oz=b?z:0
  const u=b?(b.cx-x)*20:0,v=b?(b.cz-z)*20:0
  const r=b?(b.size*.5+3)*20:Infinity
  let ink=false
  for(const {p,left,right,top,bottom} of strokes){
    if(left>u+r||right<u-r||top>v+r||bottom<v-r)continue
    if(!ink){
      g.save()
      g.lineCap='butt'
      g.lineJoin='round'
      g.setLineDash([])
      g.lineWidth=b?.106:.149
      g.strokeStyle=b?'#ff00ff':'#ffdf00'
      g.beginPath()
      ink=true
    }
    g.moveTo(ox+p[0]*.05,oz+p[1]*.05)
    for(let i=2;i<p.length;i+=2)g.lineTo(ox+p[i]*.05,oz+p[i+1]*.05)
  }
  if(ink){g.stroke();g.restore()}
}
