import {headShelves} from './coastal-head-sites.js'
import {tamakiShelves} from './coastal-tamaki-sites.js'
import {bridgeCoordinate} from './crossing.js'
import {surfaceAt} from './archive.js'
import {openTasman} from './water-coast-sites.js'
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
  const exposed=openTasman(cx,cz)
  const apron=exposed?112:31
  const kinds=[]
  for(const tile of region.near(cx,cz,r+apron)){
    const {x,z}=tile
    const include=(p,code=0,holes)=>{
      const box=pathBounds(p,.1,x,z)
      const a=r+(!code?apron:0)
      if(box.a>=cx+a||box.b>=cz+a||box.c<=cx-a||box.d<=cz-a)return
      kinds.push({p,x,z,code,holes})
    }
    for(const [code,,p,holes] of tile.reefs||[])include(p,code,holes)
    for(const [k,,p,code] of tile.a)if(k===8)include(p,code)
  }
  const ledges=tamakiShelves(cx,cz,r)
  if(ledges)kinds.push(...ledges)
  const beds=headShelves(cx,cz,r)
  if(beds)kinds.push(...beds)
  const stokes=Math.abs(cx+129)<r+62&&Math.abs(cz+3276)<r+66
  if(!kinds.length&&!stokes)return
  const n=size+1,side=n+support*2
  const g=new OffscreenCanvas(side,side).getContext('2d',{alpha:false,willReadFrequently:true})
  const off=support+.5
  // Where both a beach and a rock shelf are mapped, keep the shelf.
  kinds.sort((a,b)=>(a.code===1)-(b.code===1))
  // Polygons from different tides stop short of the lower foreshore,
  // especially at Piha. Mark a search band to either side of sand only.
  function outline({p,x,z,holes},extend=false){
    g.beginPath()
    const ring=path=>{
      g.moveTo(x-ox+path[0]*.1+off,z-oz+path[1]*.1+off)
      for(let j=2;j<path.length;j+=2)g.lineTo(x-ox+path[j]*.1+off,z-oz+path[j+1]*.1+off)
      g.closePath()
    }
    ring(p)
    if(!extend&&holes)for(const path of holes)ring(path)
  }
  g.strokeStyle='#000003'
  g.lineWidth=2*apron
  g.lineJoin='round'
  for(const feature of kinds)if(!feature.code){
    outline(feature,true)
    g.stroke()
  }
  for(const feature of kinds){
    outline(feature)
    g.fillStyle=palette[feature.code]
    g.fill(feature.holes?'evenodd':'nonzero')
  }
  const rgb=g.getImageData(0,0,side,side).data
  // Keep the search marks only on low bare surfaces. The one-metre
  // substrate grid also drives the blade exclusion mask at the shore.
  for(let j=0,k=0;j<side;j++)for(let i=0;i<side;i++,k+=4){
    if(rgb[k]||rgb[k+1]||!rgb[k+2]||rgb[k+2]>3)continue
    const x=ox+i-support,z=oz+j-support,s=region.at(x,z)
    const h=surfaceAt(s,x,z)
    const u=s?.zone[((x-s.x)>>2)+300*((z-s.z)>>2)]
    let limit=exposed?3.283:.752
    const bare=s&&(u===0||u===8||u===11)
    // A high-tide drawing may finish a few metres above the present
    // waterline. Follow only the pale, shell-rich band in the sheltered
    // bays. The orthophoto separates it from the adjacent green reserve.
    if(bare&&!exposed&&h>.427&&h<1.963){
      const w=s.colour[((x-s.x)>>3)+150*((z-s.z)>>3)]
      const r=w>>11,g=(w>>5)&63,b=w&31
      if(r>=15&&b>=r*.614&&b<r&&g<=2*r+1&&g>=1.579*r)limit=1.963
    }
    let salt=bare&&h<limit
    // On steep western beaches the surveyed dry sand can rise more
    // than 2 m before reaching the mapped polygon. Only cross the
    // upper strip where its aerial colour is also consistent with sand.
    if(salt&&exposed&&h>1.58){
      const w=s.colour[((x-s.x)>>3)+150*((z-s.z)>>3)]
      const r=w>>11,g=(w>>5)&63,b=w&31
      salt=g<=r+b+4&&b>=r*.72&&r+b>13
    }
    rgb[k+2]=salt?Math.round(Math.min(1,(limit-h)*3.21)*255):0
  }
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

export function strandVertices(field,size,pos,tone){
  const values=new Uint8Array(pos.length)
  if(!field&&!tone)return values
  // Most vertices are on integer grid points. A small number of
  // additional points come from splitting the mesh at retaining walls.
  if(field)for(let k=0;k<pos.length;k+=3){
    const i=Math.min(size,Math.max(0,Math.round(pos[k])))
    const j=Math.min(size,Math.max(0,Math.round(pos[k+2])))
    const v=(j*(size+1)+i)*3
    values[k]=field[v];values[k+1]=field[v+1];values[k+2]=field[v+2]
  }
  // Surveyed vertices carry two units of coverage. Native colour
  // mixtures never exceed one. This preserves both the exact rock
  // boundary and local seam contrast without another attribute.
  if(tone)for(let i=0;i<tone.length;i++){
    const t=tone[i]
    if(!t)continue
    const k=pos.length-3*(tone.length-i)
    if(t<8){
      const w=t*.125
      values[k]=Math.round(values[k]+w*(255-values[k]))
      values[k+1]=Math.round(values[k+1]+w*(128-values[k+1]))
      values[k+2]=Math.round(values[k+2]+w*(127-values[k+2]))
    }else{
      values[k]=255
      values[k+1]=Math.round((t-8)*255/55)
      values[k+2]=255-values[k+1]
    }
  }
  return values
}
