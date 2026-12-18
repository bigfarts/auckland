import {along} from './ferry-motion.js'

// Oriented hull bounds. Both directions matter on a skew crossing,
// especially when a narrow launch passes the bow of a longer vessel.
export function overlap(a,b,pad=.28){
  const x=b.x-a.x,z=b.z-a.z
  const range=(a.l+a.w+b.l+b.w)*.5+pad
  if(Math.abs(x)>range||Math.abs(z)>range)return false
  const ac=Math.cos(a.r),as=Math.sin(a.r),bc=Math.cos(b.r),bs=Math.sin(b.r)
  const c=Math.abs(ac*bc+as*bs),s=Math.abs(ac*bs-as*bc)
  const p=pad*2
  return Math.abs(x*as-z*ac)*2<a.l+b.l*c+b.w*s+p&&
    Math.abs(x*ac+z*as)*2<a.w+b.w*c+b.l*s+p&&
    Math.abs(x*bs-z*bc)*2<b.l+a.l*c+a.w*s+p&&
    Math.abs(x*bc+z*bs)*2<b.w+a.w*c+a.l*s+p
}

// The aerial survey includes boats departing as well as moored craft.
// Keep the survey intact off duty, and clear only the occupied swept
// paths. A path's final metres include the pivot into its berth.
export function clearMoorings(boats,paths){
  const key=(x,z)=>Math.floor(x/80)*65536+Math.floor(z/80)
  const cells=new Map(),remove=new Set()
  for(const boat of boats){
    const x=boat[0]*.1,z=boat[1]*.1,r=.05*boat[2]+47
    const index={x,z,r:boat[4]*.001+Math.PI*.5,l:boat[2]*.1,w:boat[3]*.1,boat}
    for(let i=x-r;i<=x+r+80;i+=80)for(let j=z-r;j<=z+r+80;j+=80){
      const k=key(i,j)
      if(!cells.has(k))cells.set(k,[])
      cells.get(k).push(index)
    }
  }
  for(const path of paths){
    const {x,z,s,f}=path
    for(let i=1;i<s.length;i++){
      const near=cells.get(key(x[i],z[i]))
      if(!near)continue
      const l=s[i]-s[i-1],n=Math.ceil(l/2.21)
      for(const b of near){
        if(remove.has(b.boat))continue
        const ramp=f.projection??0
        if(Math.hypot(x[i]-b.x,z[i]-b.z)>l+.5*(b.l+f.l)+2.7+ramp)continue
        for(let j=0;j<=n;j++){
          const p=along(path,s[i-1]+l*j/n)
          p.l=f.l+ramp;p.w=f.w*2
          p.x+=Math.sin(p.r)*ramp*.5;p.z-=Math.cos(p.r)*ramp*.5
          if(overlap(p,b,.416)){remove.add(b.boat);break}
        }
      }
    }
  }
  return boats.filter(b=>!remove.has(b))
}
