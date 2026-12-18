// Orthographic coverage-depth moments of the actual deciduous woody
// skeletons. The 48^3 field resolves shoots, but cannot retain an isolated
// two-centimetre twig. Resolve those separately against the same trunk.
import {writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {crown} from '../../src/auckland/vegetation-growth.js'

const n=128,ss=4,p=n*ss,columns=16,rows=6
const width=n*columns,height=n*rows*2
const bytes=Buffer.alloc(width*height*2)
const size=12.8
function views(form,offset){
  // The final walking mesh is L2. Keep its fork positions and projected
  // area as a bare tree gives way to its distant silhouette in winter.
  const timber=crown(form,2,new Map()).find(([,id])=>id.startsWith('treeWood'))
  if(!timber)throw Error('Missing branch model for '+form)
  const geometry=timber[0]
  const {position}=geometry.attributes,index=geometry.index.array
  const at=new Float32Array(position.count*3)
  const depth=new Float32Array(p*p)
  for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
    depth.fill(0)
    const azimuth=i*Math.PI*2/columns
    const elevation=(j-1)*Math.PI/8
    const c=Math.cos(azimuth),s=Math.sin(azimuth),h=Math.cos(elevation),v=Math.sin(elevation)
    for(let k=0;k<position.count;k++){
      const x=position.getX(k),y=position.getY(k)-.5/.097,z=position.getZ(k)
      const away=x*s+z*c
      at[3*k]=p*(.5+(x*c-z*s)/size)-.5
      at[3*k+1]=p*(.5+(y*h-away*v)/size)-.5
      at[3*k+2]=.5+(away*h+y*v)/size
    }
    for(let k=0;k<index.length;k+=3){
      const a=3*index[k],b=3*index[k+1],c=3*index[k+2]
      const x=at[a],y=at[a+1],z=at[a+2]
      const x0=Math.max(0,Math.ceil(Math.min(x,at[b],at[c]))),x1=Math.min(p-1,Math.floor(Math.max(x,at[b],at[c])))
      const y0=Math.max(0,Math.ceil(Math.min(y,at[b+1],at[c+1]))),y1=Math.min(p-1,Math.floor(Math.max(y,at[b+1],at[c+1])))
      if(x0>x1||y0>y1)continue
      const u=at[b]-x,v=at[b+1]-y,du=at[c]-x,dv=at[c+1]-y
      const inv=1/(u*dv-v*du)
      if(!Number.isFinite(inv))continue
      for(let row=y0;row<=y1;row++)for(let col=x0;col<=x1;col++){
        const r=((col-x)*dv-(row-y)*du)*inv
        const s=((row-y)*u-(col-x)*v)*inv
        if(r<0||s<0||r+s>1)continue
        const here=col+row*p
        depth[here]=Math.max(depth[here],z+r*(at[b+2]-z)+s*(at[c+2]-z))
      }
    }
    for(let row=0;row<n;row++)for(let col=0;col<n;col++){
      let hits=0,total=0
      for(let a=0;a<ss;a++)for(let b=0;b<ss;b++){
        const d=depth[col*ss+a+p*(row*ss+b)]
        if(d>0){hits++;total+=d}
      }
      const k=2*((col+n*i)+width*(row+n*(j+offset)))
      bytes[k]=Math.round(255*hits/(ss*ss))
      bytes[k+1]=Math.round(255*total/(ss*ss))
    }
  }
}
views('plane',0)
views('poplar',rows)
const result=gzipSync(bytes,{level:7,mtime:0})
console.log('Woody silhouettes',bytes.length,result.length)
writeFileSync(process.argv[2]||'public/assets/groves/branches.bin',result)
