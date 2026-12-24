// A few quantised rings fold back across a neighbour at a very narrow
// return. Undo just those crossings by reversing the intervening chain.
// No vertices are displaced, added or deleted from the survey.
function untangle(p){
  const n=p.length
  if(n<4||n>144)return
  // A repair is accepted only if it strictly shortens the crossed edges.
  let repairs=0
  again:while(repairs<8){
    for(let i=0;i<n-2;i++){
      const a=p[i],d=p[i+1],dx=d[0]-a[0],dz=d[1]-a[1]
      const stop=i===0?n-1:n
      for(let j=i+2;j<stop;j++){
        const c=p[j],k=p[(j+1)%n]
        const u=dx*(c[1]-a[1])-dz*(c[0]-a[0])
        const v=dx*(k[1]-a[1])-dz*(k[0]-a[0])
        if(u*v>1e-8)continue
        const x=k[0]-c[0],z=k[1]-c[1]
        const r=x*(a[1]-c[1])-z*(a[0]-c[0])
        const s=x*(d[1]-c[1])-z*(d[0]-c[0])
        if(r*s>1e-8||u*v>=-1e-8&&r*s>=-1e-8)continue
        if(Math.hypot(dx,dz)+Math.hypot(x,z)<=Math.hypot(a[0]-c[0],a[1]-c[1])+Math.hypot(k[0]-d[0],k[1]-d[1])+.000001)continue
        for(let l=i+1,h=j;l<h;l++,h--){
          const q=p[l];p[l]=p[h];p[h]=q
        }
        repairs++
        continue again
      }
    }
    break
  }
}

export function corners(r,s){
  const p=[]
  for(let i=0;i<r.length;i+=2){
    const x=s.x+r[i]*.1,z=s.z+r[i+1]*.1
    if(!p.length||Math.abs(x-p.at(-1)[0])+Math.abs(z-p.at(-1)[1])>.01)p.push([x,z])
  }
  if(p.length&&p.at(-1)[0]===p[0][0]&&p.at(-1)[1]===p[0][1])p.pop()
  untangle(p)
  let area=0
  for(let i=0,j=p.length-1;i<p.length;j=i++)area+=p[j][0]*p[i][1]-p[j][1]*p[i][0]
  if(area>0)p.reverse()
  return p
}
