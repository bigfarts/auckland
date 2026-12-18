// Small cast-iron, stone and bronze mouldings. Profiles run from the
// bottom up the outside and then back down the inner face. Individual
// steps keep their sharp arrises, but the circumferences are smooth.
import {rgb,shade,V} from '../mesh.js'

const tau=Math.PI*2
export function turn(b,id,colour,profile,count,flutes=0){
  const sides=Math.max(6,Math.round(count*(b.level===2?.312:b.level?.581:1)))
  const batch=b.batch(id),col=rgb(colour)
  const tiling=b.mat[id].userData.tile||1
  let along=0
  for(let j=1;j<profile.length;j++){
    const [a,lo,dark=1,swell=0]=profile[j-1]
    const [c,hi,light=1,pleat=0]=profile[j]
    const dy=c-a,rise=Math.hypot(dy,hi-lo)
    if(rise<1e-6)continue
    for(let k=0;k<=sides;k++){
      const t=k*tau/sides,q=flutes*t,cs=Math.cos(t),sn=Math.sin(t)
      const f=sides>flutes*2?Math.cos(q):0
      const u=lo*(1+swell*f),v=hi*(1+pleat*f)
      const roll=.5*flutes*(swell+pleat)*(sides>flutes*2?Math.sin(q):0)
      const n=V((cs-sn*roll)*dy,u-v,(sn+cs*roll)*dy).normalize()
      const index=batch.p.length/3
      b.vert(batch,V(cs*u,a,sn*u),n,col,t*lo/tiling,along/tiling,dark)
      b.vert(batch,V(cs*v,c,sn*v),n,col,t*hi/tiling,(along+rise)/tiling,light)
      if(k)batch.i.push(index-2,index-1,index+1,index-2,index+1,index)
    }
    along+=rise
  }
}

// Ellipsoids are also used for the iron foliage, bud tips, shells,
// curled hair and round mouldings at the feet of the castings.
export function oval(b,id,colour,x,y,z,rx,ry,rz,sides=10){
  const g=b.batch(id),col=rgb(colour)
  const n=Math.max(5,Math.round(sides*(b.level?.662:1))),rows=Math.ceil(n*.5)
  const base=g.p.length/3
  for(let j=0;j<=rows;j++){
    const a=(j/rows-.5)*Math.PI,c=Math.cos(a),h=Math.sin(a)
    for(let i=0;i<=n;i++){
      const t=i*tau/n,u=c*Math.cos(t),v=c*Math.sin(t)
      const normal=V(u/rx,h/ry,v/rz).normalize()
      b.vert(g,V(x+rx*u,y+ry*h,z+rz*v),normal,col,t*.1,a*.1,.758+.231*h)
      if(i&&j){
        const k=base+j*(n+1)+i
        if(j<rows)g.i.push(k-n-2,k-1,k)
        if(j>1)g.i.push(k-n-2,k,k-n-1)
      }
    }
  }
}

export function sweep(b,id,colour,path,n=7){
  for(let j=1;j<path.length;j++){
    const a=path[j-1],c=path[j]
    b.pipe(a,c,a[3],colour,id,c[3],n,false)
    if(j<path.length-1)oval(b,id,colour,c[0],c[1],c[2],c[3],c[3],c[3],n)
  }
}

export function lobes(b,count,each,start=0){
  for(let j=0;j<count;j++)b.at(0,0,0,-start-j*tau/count,()=>each(j))
}

export function basinLip(b){
  const ivory=0xfff3d4,pale=0xc7b992
  turn(b,'plaster',pale,[
    [-.314,4.767,.431],[.079,4.767,.701],[.124,4.846],
    [.166,4.846],[.166,4.674],[.168,4.282,.873],[-.14,4.273,.498]
  ],156)
  turn(b,'plaster',ivory,[
    [.15,4.698,.647],[.18,4.724,.818],[.222,4.735],[.249,4.723],
    [.276,4.691],[.288,4.632],[.288,4.368],[.282,4.326],
    [.254,4.293],[.221,4.281],[.149,4.281,.67]
  ],156)
  lobes(b,8,()=>{
    b.box(4.546,.056,0,.728,.474,.462,ivory,'plaster',.731)
    b.box(4.566,.282,0,.765,.056,.515,pale,'plaster')
    b.box(4.566,.316,0,.756,.041,.51,0xf9eed9,'plaster')
  })
  if(b.level<2)lobes(b,40,j=>{
    // A shallow mortar joint interrupts each length of coping stone.
    if(j%5)b.box(4.503,.289,0,.333,.002,.004,shade(pale,.769),'paint')
    b.hit(4.471,0,.58,.736)
  })
  b.hit(0,0,5.788,5.788)
}

