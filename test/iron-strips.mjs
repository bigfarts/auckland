// Independently integrate diffuse radiation between visible strips of
// an infinitely long periodic roof. Rays to neighbouring strips update
// a running horizon on each side. The angle seen from the receiver
// gives the incoming energy for a uniform diffuse emitter.
export function ironStrips(n){
  const tau=2*Math.PI,period=4.65/61
  const rows=Array.from({length:n},(_,i)=>{
    const a=(i+.5)*tau/n
    const y=(.009038*Math.cos(a)-.000288*Math.cos(3*a))/period
    const slope=tau*(-.009038*Math.sin(a)+.000864*Math.sin(3*a))/period
    return {y,slope,length:Math.hypot(1,slope),contacts:[],fraction:0}
  })
  for(const [i,r] of rows.entries()){
    for(const d of [-1,1]){
      let horizon=-Infinity
      for(let j=1;j<n;j++){
        const other=rows[(i+n+d*j)%n]
        const dx=d*j/n,dy=other.y-r.y,angle=dy/Math.abs(dx)
        if(angle<horizon)continue
        horizon=angle
        const a=dy-r.slope*dx,b=other.slope*dx-dy
        if(a<=0||b<=0)continue
        const weight=a*b/(2*n*r.length*Math.hypot(dx,dy)**3)
        r.contacts.push([other,weight])
        r.fraction+=weight
      }
      if(d===1)r.right=horizon
      else r.left=horizon
    }
  }
  return (x,z)=>{
    let received=0
    for(const r of rows){
      const clear=z>Math.abs(x)*(x>0?r.right:r.left)
      r.incoming=clear?Math.max(0,z-x*r.slope)/r.length:0
      received+=r.incoming*r.length
    }
    const bounce=rows.map(({contacts})=>{
      let sum=0
      for(const [other,weight] of contacts)sum+=other.incoming*weight
      return sum
    })
    return {received:received/n,covered:rows.map(r=>r.fraction),bounce}
  }
}
