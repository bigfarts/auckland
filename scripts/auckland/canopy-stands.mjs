// Sample the same local tree meshes that are drawn near eye level into
// a compact optical-depth atlas. Each RGB voxel stores shoot density,
// woody material density and mean colour value. All 12 forms share
// canonical height and diameter units with vegetation-packet.js.
import {writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {crown} from '../../src/auckland/vegetation-growth.js'
import {plant,gardenForms} from '../../src/auckland/vegetation-flora.js'
const forms=['broad','plane','bush','podocarp','pine','norfolk','poplar','palm','fern','coast','manawa','shrub']
const N=48,W=N*3,H=N*2,D=N*2
const grid=Buffer.alloc(W*H*D*4)
const shapes=new Map()
function make(form,slot){
  const values=new Float32Array(4*N*N*N)
  const parts=(gardenForms.has(form)?plant:crown)(form,1,shapes)
  const radius=form==='manawa'?.232:form==='shrub'?.201:.259
  let seed=8053787
  function sample(){
    seed=Math.imul(seed,1664525)+1013904223
    return (seed>>>0)/4294967296
  }
  let area=0,wood=0
  for(const [g,k] of parts){
    const bark=k.includes('Wood')
    const {position,normal,color}=g.attributes
    const p=position.array,idx=g.index.array
    const corner=i=>[
      N*(.5+p[i*3]*radius/2.976)-.5,
      N*(.08+.097*p[i*3+1]/1.22)-.5,
      N*(.5+p[i*3+2]*radius/2.976)-.5
    ]
    for(let j=0;j<idx.length;j+=3){
      const a=idx[j],b=idx[j+1],c=idx[j+2]
      const [x,y,z]=corner(a),[x1,y1,z1]=corner(b),[x2,y2,z2]=corner(c)
      const u=x1-x,v=y1-y,w=z1-z,du=x2-x,dv=y2-y,dw=z2-z
      const cross=.5*Math.hypot(v*dw-w*dv,w*du-u*dw,u*dv-v*du)
      if(cross<1e-7)continue
      if(bark)wood+=cross
      else area+=cross
      const n=Math.max(1,Math.ceil((bark?5.7:3.52)*cross))
      const light=.33333*(color.getY(a)+color.getY(b)+color.getY(c))
      for(let i=0;i<n;i++){
        let r=sample(),s=sample()
        if(r+s>1){r=1-r;s=1-s}
        const X=x+r*u+s*du,Y=y+r*v+s*dv,Z=z+r*w+s*dw
        const A=Math.floor(X),B=Math.floor(Y),C=Math.floor(Z)
        if(Math.min(A,B,C)<1||Math.max(A,B,C)>=N-2)continue
        for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(let c=0;c<2;c++){
          const weight=(1-Math.abs(X-A-a))*(1-Math.abs(Y-B-b))*(1-Math.abs(Z-C-c))*cross/n
          const k=4*(A+a+N*(B+b+N*(C+c)))
          if(bark)values[k+1]+=weight
          else{
            values[k]+=weight
            values[k+2]+=light*weight
            values[k+3]+=weight*Math.abs(normal.getY(idx[j]))
          }
        }
      }
    }
  }
  const x0=slot%3*N,y0=(Math.floor(slot/3)%2)*N,z0=Math.floor(slot/6)*N
  const byte=t=>Math.max(0,Math.min(255,Math.round(255*t)))
  let density=0,n=0,total=0
  for(let z=0,i=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++,i+=4){
    const j=4*(x+x0+W*(y+y0+H*(z+z0)))
    const leaf=values[i],twig=values[i+1]
    if(leaf+twig<.003)continue
    const a=1-Math.exp(-.407*leaf)
    grid[j]=byte(a)
    grid[j+1]=byte(1-Math.exp(-.637*twig))
    grid[j+2]=byte(a*values[i+2]/(leaf+.0001))
    grid[j+3]=byte(a*values[i+3]/(leaf+.0001))
    n++
    total+=a*values[i+2]/(leaf+.0001)
    density+=a
  }
  console.log(form.padEnd(11),Math.round(area),Math.round(wood),n,density.toFixed(),(total/density).toFixed(2))
}
forms.forEach(make)
const bytes=gzipSync(grid,{level:6,mtime:0})
console.log(grid.length,bytes.length)
writeFileSync(process.argv[2]||'public/assets/groves/stands.bin',bytes)
