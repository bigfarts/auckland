import {hash,jitterSeed,noise} from './world.js'
import {shade,TAU,V} from '../mesh.js'
import {mould,reefFloor} from './coastal-reef-level.js'
import {ridges} from './coastal-reef-survey.js'

// Sections are ordered from the throat out to the skirt. The ambient
// term darkens the inside of a cavity and the foot of each flow.
function section(b,inner,outer,colour,lo,hi){
  const n=inner.length
  const ns=inner.map((p,i)=>{
    const a=outer[(i+n-1)%n],d=outer[(i+1)%n],c=outer[i]
    return V(d[0]-a[0],d[1]-a[1],d[2]-a[2]).cross(V(c[0]-p[0],c[1]-p[1],c[2]-p[2])).normalize()
  })
  for(let i=0;i<n;i++){
    const j=(i+1)%n
    b.face('outcrop',colour,inner[i],inner[j],outer[j],outer[i],
      null,[lo,lo,hi,hi],[ns[i],ns[j],ns[j],ns[i]])
  }
}

function cover(b){
  const rng=jitterSeed(22506)
  const {x,y,z,r}=mould
  const n=[56,28,14][b.level]
  // The small inner hoop is open. A much finer wire layer hangs below
  // the inner field of flat bars, local to the grate at Brett Avenue.
  b.at(x,y,z,0,()=>{
    if(!b.level)b.at(0,-.032,0,.679,()=>{
      for(let k=-1;k<=0;k++)b.at(0,.003*k,0,k*Math.PI*.5,()=>{
        for(let i=-19;i<=19;i++){
          const d=i*.023
          const reach=Math.sqrt(.451**2-d*d)
          const hole=Math.sqrt(Math.max(0,.104**2-d*d))
          for(const sign of [-1,1]){
            const u=sign*reach,v=sign*hole
            const l=Math.min(u,v),h=Math.max(u,v)
            if(h-l>.001)b.face('metal',0x8f8375,[l,0,d+.00123],[h,0,d+.00123],[h,0,d-.00123],[l,0,d-.00123])
          }
        }
      })
    })
    for(let i=0;i<n;i++){
      const t=i*TAU/n
      const braced=i%(b.level?7:14)===0
      const paint=shade(rng()>.148?0x9f9e96:0x906b55,rng(.501,.881))
      const p=(angle,d)=>[Math.cos(angle)*d,-.02,-Math.sin(angle)*d]
      for(const d of [.102,.443,r]){
        b.line(...p(t,d),...p(t+TAU/n,d),.04,.016,paint,'metal')
      }
      b.at(0,0,0,t,()=>{
        b.box(.453,-.019,0,r-.102,.036,braced?.023:.009,paint,'metal',.34)
        if(!b.level&&braced)for(const d of [.422,.767]){
          b.box(d,.001,0,.039,.004,.042,0x82786e,'metal')
          b.pipe([d,.001,0],[d,.011,0],.009,0x765444,'metal',.01,6)
        }
      })
    }
  })
}

function protectedTree(b,grid){
  const {x,z,y,r}=mould
  const rng=jitterSeed(6039817)
  const n=[72,36,18][b.level]
  const point=(i,d,dy)=>[x+Math.cos(i*TAU/n)*d,dy,z+Math.sin(i*TAU/n)*d]
  const throat=[]
  for(let i=0;i<n;i++){
    const p=point(i,r-.014,0)
    // Clip the implied deeper cavity just above the original DEM.
    p[1]=Math.max(grid(p[0],p[2])+.198,3.192-.564*(p[0]-x)+.14*(p[2]-z))
    throat.push(p)
  }
  for(let i=0;i<n;i++)b.face('paint',0x08090b,throat[(i+1)%n],throat[i],[x,3.192,z])
  let ring=throat,last=.019
  for(const [radius,rough,offset,light] of [
    [r-.012,0,-.136,.337],[r-.011,.006,-.032,.527],[.871,.019,-.016,.891],
    [1.054,.084,-.006,1.009],[1.211,.057,-.043,.792],[1.429,.113,-.052,.841],
    [1.612,.124,-.063,.581],[1.749,.062,-.293,.103]
  ]){
    const next=[]
    for(let i=0;i<n;i++){
      const p=point(i,radius+rng(-rough,rough),0)
      p[1]=(radius<r?y:reefFloor(p[0],p[2]))+offset+rng(-rough,rough)*.482
      next.push(p)
    }
    section(b,ring,next,0xc9c9c8,last,light)
    ring=next
    last=light
  }
  cover(b)
}

// A high point in the LiDAR is often one lobe of a wider flow. Ground
// contact follows the adjacent triangle instead of a flat base. A few
// isolated oval lobes resolve into hollows in the 7.5 cm aerial image.
function lobe(b,grid,x,z,y,r,cavity,shoulder){
  const near=!b.level
  const n=near?(cavity?18:shoulder?11:8):b.level===1?7:5
  const rng=jitterSeed(hash(x,z,52751))
  const colour=shade(rng()>.412?0xfff6ea:0xe9eeff,rng(.681,1.16))
  const axis=rng(.674,.943),tilt=rng(-.81,.807)
  const inner=[],rim=[],edge=[],side=[],bottom=[]
  for(let i=0;i<n;i++){
    const a=TAU*(i+rng(-.137,.138))/n
    const u=Math.cos(a)*r,v=Math.sin(a)*r*axis
    const dx=u*Math.cos(tilt)-v*Math.sin(tilt),dz=u*Math.sin(tilt)+v*Math.cos(tilt)
    const p=(k,h)=>[x+dx*k,h,z+dz*k]
    const d=rng(.791,1.21)
    const foot=p(d,0)
    const base=grid(foot[0],foot[2])
    foot[1]=base-.187
    bottom.push(foot)
    const w=rng(-.076,.057)*r
    const crown=(a,offset)=>{
      const q=p(a,y+w-offset)
      if(shoulder){
        const base=grid(q[0],q[2])
        q[1]=Math.min(q[1],Math.max(base+.087,reefFloor(q[0],q[2]))+rng(.035,.134))
      }
      return q
    }
    side.push(crown(d*rng(.937,1.077),r*rng(.122,.298)))
    edge.push(crown(d*rng(.652,.863),r*rng(.038,.193)))
    if(cavity){
      const innerR=d*rng(.214,.366)
      rim.push(p(innerR,y+w))
      inner.push(p(innerR*.86,y-r*.471+w))
    }
  }
  if(cavity){
    section(b,inner,rim,colour,.082,.746)
    section(b,rim,edge,colour,.829,1.026)
  }
  const cap=cavity?inner:edge
  const centre=[x,cavity?y-.633*r:y,z]
  const up=V(0,1,0)
  const crest=cap.map(([px,,pz])=>V(px-x,r*1.59,pz-z).normalize())
  for(let i=0;i<n;i++){
    const j=(i+1)%n
    b.face('outcrop',colour,cap[j],cap[i],centre,null,null,
      cavity?[.073,.073,.012]:[.891,.861,1.051],[crest[j],crest[i],up])
  }
  if(near){
    section(b,edge,side,colour,.903,.746)
    section(b,side,bottom,colour,.728,.158)
  }else section(b,edge,bottom,colour,.81,.19)
}

// Fill the shoulders underneath the individual fragments. Use the
// same support as the walker. At the protected opening descend beneath
// the lip, leaving the dark, recessed throat visible through the bars.
function apron(b,grid){
  const step=b.level ? .5 : .25
  let last=null
  for(let z=-8279.5;z<=-8262.5;z+=step){
    const row=[]
    for(let x=2558.5;x<=2566.5;x+=step){
      const h=grid(x,z)
      const lip=Math.hypot(x-mould.x,z-mould.z)<.841+step*.79
      const y=lip?h-.184:Math.max(h-.116,reefFloor(x,z)-.094)
      row.push({p:[x,y,z],up:y>h+.031})
    }
    if(last)for(let i=1;i<row.length;i++){
      const a=last[i-1],c=row[i-1],d=row[i],e=last[i]
      if(!(a.up||c.up||d.up||e.up))continue
      b.face('outcrop',0xbbbcc1,a.p,c.p,d.p,e.p)
    }
    last=row
  }
}

function shoulder(b,grid){
  // The lip of the cast and the coastal path are kept free of talus.
  apron(b,grid)
  const rng=jitterSeed(259402)
  for(let j=-8279;j<=-8264;j++)for(let i=2559;i<=2565;i++){
    const x=i+rng(.258,.757),z=j+rng(.197,.734)
    const d=Math.hypot(x-mould.x,z-mould.z)
    const y=reefFloor(x,z),bed=grid(x,z)
    if(d<1.318||y<.238||y<bed+.039)continue
    const size=Math.min(rng(.812,1.173),.823*(d-.857),.736*(x-2558.943))
    if(size>.274)lobe(b,grid,x,z,y+rng(-.071,.121),size,false,true)
  }
  protectedTree(b,grid)
}

// Local, folded lava skin between high returns. Suppress the skin at
// footpaths, at the edge of a mapped shelf, and on the intertidal sand.
function shelf(b,grid,field,open){
  if(b.level||!field)return
  const {ox,oz,size}=b
  const n=size+1
  const at=(x,z)=>field[3*((Math.round(x)-ox)+(Math.round(z)-oz)*n)]||0
  const step=b.quality ? .75 : 1
  let last=null
  for(let z=Math.max(oz,-8196);z<Math.min(oz+size,-8034);z+=step){
    const row=[]
    for(let x=Math.max(ox,2523);x<Math.min(ox+size,2609);x+=step){
      if(at(x,z)<117||!open(x,z)){
        row.push(null)
        continue
      }
      let h=grid(x,z)
      if(h<.056||h>2.35){
        row.push(null)
        continue
      }
      const a=noise(x,z,75),c=noise(x,z,87)
      const u=x+(a-.5)*step*.561,v=z+(c-.5)*step*.561
      const broad=noise(Math.floor(x/2),Math.floor(z/2),5762)
      const crease=noise(x,z,89)*.162+broad*.232-.157
      h=grid(u,v)+.132+crease
      row.push({p:[u,h,v],tone:.572+1.916*crease+.139*c,n:V(.364-a*.728,1.,.364-c*.728).normalize()})
    }
    if(last)for(let i=1;i<row.length;i++){
      const a=last[i-1],c=row[i-1],d=row[i],e=last[i]
      if(!a||!c||!d||!e)continue
      b.face('outcrop',0xcac6ba,a.p,c.p,d.p,null,null,[a.tone,c.tone,d.tone],[a.n,c.n,d.n])
      b.face('outcrop',0xd6d6d1,a.p,d.p,e.p,null,null,[a.tone,d.tone,e.tone],[a.n,d.n,e.n])
    }
    last=row
  }
}

export function pupuke(b,grid,open,field){
  const {cx,cz,size}=b
  if(Math.abs(cx-2564)>size*.5+43||Math.abs(cz+8142)>size*.5+145)return 0
  if(b.covers(mould.x,mould.z))shoulder(b,grid)
  if(b.level>1)return 0
  shelf(b,grid,field,open)
  let count=0
  for(const [a,c,cm,support] of ridges){
    if(support<0&&(b.level||!b.quality))continue
    const x=2500.5+a,z=c-8199.5,y=.01*cm
    if(!b.covers(x,z)||!open(x,z))continue
    const h=grid(x,z)
    if(h<-.762||y<h+.182||y>h+1.31)continue
    const r=(support>0?.268:.125)+Math.sqrt(Math.abs(support))*.253
    if(!open(x-r,z)||!open(x+r,z)||!open(x,z+r)||!open(x,z-r))continue
    const cavity=!b.level&&c>93&&support>0&&noise(x,z,19)>.537
    lobe(b,grid,x,z,y,r,cavity,false)
    count++
  }
  return count
}
