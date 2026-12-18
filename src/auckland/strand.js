import {bridgeCoordinate} from './crossing.js'
import {pathBounds} from './world.js'

// A cliff or dune does not end in a ruler-straight line. Build the
// proportions of each mapped substrate around every grid post. Use one
// metre pixels even in distant blocks. The 4 m collar lets neighbouring
// meshes evaluate the same integral on their common edge.
const palette=['#0000ff','#ff0000','#00ff00','#5500aa','#00d728','#0000ff']
const support=4,kernel=[1,3,6,9,12,9,6,3,1],total=50
export function strand(b){
  const {cx,cz,ox,oz,size,region}=b
  const r=size*.5+support+1
  const kinds=[]
  for(const tile of region.near(cx,cz,r)){
    const {x,z}=tile
    for(const [k,,p,code] of tile.a){
      if(k!==8)continue
      const box=pathBounds(p,.1,x,z)
      if(box.a>=cx+r||box.b>=cz+r||box.c<=cx-r||box.d<=cz-r)continue
      kinds.push({p,x,z,code:code||0})
    }
  }
  const stokes=Math.abs(cx+129)<r+62&&Math.abs(cz+3276)<r+66
  if(!kinds.length&&!stokes)return
  const n=size+1,side=n+support*2
  const g=new OffscreenCanvas(side,side).getContext('2d',{alpha:false,willReadFrequently:true})
  const off=support+.5
  // Where both a beach and a rock shelf are mapped, keep the shelf.
  kinds.sort((a,b)=>(a.code===1)-(b.code===1))
  for(const {p,x,z,code} of kinds){
    g.beginPath()
    for(let j=0;j<p.length;j+=2)g.lineTo(x-ox+p[j]*.1+off,z-oz+p[j+1]*.1+off)
    g.fillStyle=palette[code]
    g.fill()
  }
  const rgb=g.getImageData(0,0,side,side).data
  const rows=new Uint16Array(n*side*3)
  const field=new Uint8Array(n*n*3)
  for(let j=0;j<side;j++)for(let i=0;i<n;i++){
    const v=(j*n+i)*3
    for(let h=0;h<kernel.length;h++){
      const s=(j*side+i+h)*4
      rows[v]+=kernel[h]*rgb[s]
      rows[v+1]+=kernel[h]*rgb[s+1]
      rows[v+2]+=kernel[h]*rgb[s+2]
    }
  }
  let hasCover=0
  for(let j=0;j<n;j++)for(let i=0;i<n*3;i++){
    const v=j*n*3+i
    let a=0
    for(let h=0;h<kernel.length;h++)a+=kernel[h]*rows[v+h*n*3]
    const amount=Math.round(a/(total*total))
    field[v]=amount
    hasCover|=amount
  }
  if(stokes)for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=ox+i,z=oz+j
    const [s,r]=bridgeCoordinate(x,z)
    if(s<1008||s>1090||r< -37||r>32)continue
    const h=b.ground(x,z)
    if(h>2.42)continue
    const a=Math.min(1,(2.42-h)*.927,(1090-s)*.128)
    const v=(j*n+i)*3
    field[v]=field[v]*(1-a)+255*a
    field[v+1]*=1-a;field[v+2]*=1-a
    hasCover|=field[v]
  }
  return hasCover?field:undefined
}

export function strandVertices(field,size,pos){
  const values=new Uint8Array(pos.length)
  if(!field)return values
  // Most vertices are on integer grid points. A small number of
  // additional points come from splitting the mesh at retaining walls.
  for(let k=0;k<pos.length;k+=3){
    const i=Math.min(size,Math.max(0,Math.round(pos[k])))
    const j=Math.min(size,Math.max(0,Math.round(pos[k+2])))
    const v=(j*(size+1)+i)*3
    values[k]=field[v];values[k+1]=field[v+1];values[k+2]=field[v+2]
  }
  return values
}
