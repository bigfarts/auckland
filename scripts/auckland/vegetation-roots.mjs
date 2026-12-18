// One local metre frame per reusable tree. Integrate the low trunk,
// real fork collars and buttress roots against a cosine-weighted sky.
// Run with --check after changing a tree stem. Omit it to regenerate.
import {readFileSync,writeFileSync} from 'node:fs'
import {crown} from '../../src/auckland/vegetation-growth.js'
import {plant,gardenForms} from '../../src/auckland/vegetation-flora.js'
import {profiles} from '../../src/auckland/vegetation-profiles.js'
const forms=Object.keys(profiles).filter(f=>!['shrub','scrub','karamu','horoeka'].includes(f))

function stem(form){
  const parts=(gardenForms.has(form)?plant:crown)(form,0,new Map())
  const entry=parts.find(([,id])=>id.startsWith('treeWood'))
  if(!entry)throw Error('No wood in '+form)
  return entry[0]
}

const size=32,rays=173,center=(size-1)*.5
const ground=.058,reach=2.19
const clamp=x=>Math.max(0,Math.min(x,1))
const square=x=>x*x

// Orthographic projection of the wood onto the canonical ground plane.
// The Z buffer is distance to the nearest patch of bark in this direction.
// Including only the nearest hit keeps intersecting branches from adding
// their shadows twice at the root flare.
function project(vertices,indices,depth){
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2]
    const x=vertices[a],y=vertices[a+1]
    const dx=vertices[b]-x,dy=vertices[b+1]-y
    const ex=vertices[c]-x,ey=vertices[c+1]-y
    const area=dx*ey-dy*ex
    if(Math.abs(area)<1e-10)continue
    const l=Math.max(0,Math.ceil(x+Math.min(0,dx,ex)))
    const r=Math.min(size-1,Math.floor(x+Math.max(0,dx,ex)))
    const t=Math.max(0,Math.ceil(y+Math.min(0,dy,ey)))
    const f=Math.min(size-1,Math.floor(y+Math.max(0,dy,ey)))
    if(l>r||t>f)continue
    const z=vertices[a+2],dz=vertices[b+2]-z,ez=vertices[c+2]-z
    for(let j=t;j<=f;j++)for(let k=l;k<=r;k++){
      const v=((k-x)*ey-(j-y)*ex)/area
      const w=(dx*(j-y)-dy*(k-x))/area
      if(v<0||w<0||v+w>1)continue
      const d=z+v*dz+w*ez,q=j*size+k
      if(d>0&&d<depth[q])depth[q]=d
    }
  }
}

function mask(form){
  const geometry=stem(form)
  const input=geometry.attributes.position.array,faces=geometry.index.array
  const seen=new Map(),roots=[],points=[],indices=[]
  for(let i=0;i<faces.length;i+=3){
    const a=faces[i]*3,b=faces[i+1]*3,c=faces[i+2]*3
    const ha=input[a+1],hb=input[b+1],hc=input[c+1]
    if(Math.min(ha,hb,hc)>ground+reach||Math.max(ha,hb,hc)<ground)continue
    for(const j of [a,b,c]){
      if(!seen.has(j)){
        seen.set(j,points.length)
        const x=input[j],y=input[j+1]-ground,z=input[j+2]
        points.push(x,y,z)
        if(y>-.068&&y<.369)roots.push(Math.hypot(x,z))
      }
      indices.push(seen.get(j))
    }
  }
  if(!roots.length)throw Error('No roots in '+form)
  roots.sort((a,b)=>a-b)
  const span=roots[Math.floor(.92*roots.length)]
  const radius=Math.round(Math.min(1.517,.581+span*1.446)*1000)/1000
  const scale=center/radius
  const depth=new Float64Array(size*size)
  const sum=new Float64Array(size*size)
  const p=new Float64Array(points.length)
  for(let i=0;i<rays;i++){
    const u=(i+.5)/rays,a=i*2.399963229728653
    const x=Math.cos(a)*Math.sqrt(u),z=Math.sin(a)*Math.sqrt(u)
    const rise=1/Math.sqrt(1-u)
    for(let j=0;j<p.length;j+=3){
      const d=points[j+1]*rise
      p[j]=center+scale*(points[j]-x*d)
      p[j+1]=center+scale*(points[j+2]-z*d)
      p[j+2]=d
    }
    depth.fill(reach)
    project(p,indices,depth)
    for(let j=0;j<depth.length;j++){
      const d=depth[j]
      if(d<reach)sum[j]+=(1-square(d/reach))/(1+square(d/1.25))
    }
  }
  const pixels=Buffer.alloc(size*size)
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const k=j*size+i
    const edge=Math.hypot(i-center,j-center)
    const t=clamp((center-edge)/(center*.282))
    const weight=square(t)*(3-2*t)
    pixels[k]=Math.round(121*weight*clamp(1.746*sum[k]/rays))
  }
  return [radius,pixels.toString('base64')]
}

const output=new URL('../../src/auckland/vegetation-root-atlas.js',import.meta.url)
const lines=[
  '// Generated with scripts/auckland/vegetation-roots.mjs from the stem meshes.',
  'export const maskWidth='+size,
  'export const rootShadows={'
]
for(const form of forms){
  const entry=mask(form)
  lines.push('  '+JSON.stringify(form)+':'+JSON.stringify(entry)+',')
}
const source=lines.concat('}','').join('\n')
if(process.argv.includes('--check')){
  if(readFileSync(output,'utf8')!==source)throw Error('Run node scripts/auckland/vegetation-roots.mjs')
}else writeFileSync(output,source)
console.log(forms.length+' ground contact masks, '+size+' × '+size+' samples, '+rays+' rays per sample.')
