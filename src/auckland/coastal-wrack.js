import {hash,jitterSeed,noise} from './world.js'
import {shade,TAU,V} from '../mesh.js'

const shells=[0xb79e86,0xdfd0ac,0xd6bc95,0xa56443,0xe4dbcb,0x857368]
const stones=[0x755c49,0x49423e,0x3f3e37,0x755d47,0x5e5145,0x746b61]
const kelp=[0x605833,0x583c21,0x634e2b,0x45452c,0x594226,0x633a2c]
const pick=(list,rng)=>list[Math.floor(rng(0,list.length))]

// The grid samples the same top triangle that the player stands on.
// Bury the rims of small items. Anchor the ends of longer pieces even
// where they straddle a slope break or a coarser neighbouring tile.
function local(grid,x,z,angle){
  const c=Math.cos(angle),s=Math.sin(angle)
  return (u,v,h)=>{
    const a=x+c*u-s*v,d=z+s*u+c*v
    return [a,grid(a,d)+.132+h,d]
  }
}

function fragment(b,point,rng,stone){
  const r=stone?rng(.018,.056):rng(.016,.038)
  const c=r*rng(.56,1.09),height=r*(stone?rng(.25,.67):rng(.19,.387))
  const tint=shade(pick(stone?stones:shells,rng),rng(.58,1.16))
  const peak=point(stone?0:-r*.39,0,height)
  const rays=stone?8:12,edge=[],rim=[]
  for(let i=0;i<rays;i++){
    const a=TAU*(i+rng(-.132,.132))/rays
    const d=stone?rng(.815,1.09):i%2?.857:1
    const u=r*Math.cos(a),v=c*Math.sin(a)
    const p=point(d*u,d*(stone?v:v*(.742+.376*Math.cos(a))),-.0017)
    edge.push(p)
    if(stone)rim.push(V(p[0]-peak[0],height*.977,p[2]-peak[2]).normalize())
  }
  const crown=stone?V(0,1,0):null
  for(let i=0;i<rays;i++){
    const shadow=stone?.56:i%2?.761:.392
    const next=(i+1)%rays
    b.face('paint',tint,edge[next],edge[i],peak,null,null,[shadow,shadow,1],
      stone?[rim[next],rim[i],crown]:null)
  }
}

// Flattened kelp with an undulating margin, bent blade and raised rib.
// The narrow pinched stem remains partly hidden under the dry sand.
function blade(b,point,length,tint,rng){
  const w=rng(.009,.028)
  const arch=rng(.002,.027),bend=rng(-.191,.191)*length
  const n=length>.246?8:5
  let left,right,top
  for(let i=0;i<=n;i++){
    const t=i/n,s=Math.sin(Math.PI*t),u=length*t
    const v=s*bend+.015*Math.sin(7*t)*t
    const size=w*(.075+.925*s)*rng(.594,1.214)
    const y=i&&i<n?(arch+.003)*s-.002+rng(-.003,.007):-.004
    const a=point(u,v-size,y+rng(-.005,.004)),d=point(u,v+size,y+rng(-.006,.006))
    const ridge=point(u,v,y+size*.452)
    if(i){
      b.face('paint',tint,left,top,ridge,a,null,[.487,1,.981,.593])
      b.face('paint',tint,top,right,d,ridge,null,[.917,.53,.446,.979])
    }
    left=a;top=ridge;right=d
  }
}

function branch(b,point,length,r,tint,rng){
  const n=Math.ceil(length/.176)
  const bend=rng(-.082,.082)*length
  let old
  for(let i=0;i<=n;i++){
    const t=i/n,u=t*length,v=bend*Math.sin(Math.PI*t),w=r*(1-t*.682)*rng(.867,1.129)
    const row=[]
    for(let j=0;j<5;j++){
      const a=j*.996-.356
      row.push(point(u+rng(-.009,.009),v-Math.cos(a)*w,w*(Math.sin(a)+.141)))
    }
    if(old)for(let j=1;j<5;j++){
      const ao=j===1||j===4?.365:.928
      b.face('paint',tint,old[j-1],old[j],row[j],row[j-1],null,[ao,ao,ao,ao])
    }
    // Close the two broken ends. Each receives a paler end grain.
    if(i===0||i===n){
      const tip=point(u,v,-.002)
      for(let j=1;j<5;j++){
        const a=row[j-1],d=row[j]
        b.face('paint',0xab916e,tip,i?a:d,i?d:a)
      }
    }
    old=row
  }
  return t=>point(t*length,bend*Math.sin(Math.PI*t),0)
}

function cluster(b,grid,x,z,heading,west,receding,rng){
  const u=rng()
  if(receding||u<(west?.44:.684)){
    const stone=west||rng()<.518
    const n=1+Math.floor(rng(0,stone?3:5))
    const patch=local(grid,x,z,heading)
    for(let i=0;i<n;i++){
      const [a,,c]=patch(rng(-.151,.151),rng(-.088,.09),0)
      fragment(b,local(grid,a,c,rng(0,TAU)),rng,stone)
    }
  }else if(u<(west?.812:.927)){
    const tint=pick(kelp,rng)
    const n=1+Math.floor(rng(0,3.28))
    const length=rng(.123,.45)
    for(let i=0;i<n;i++){
      const a=heading+rng(-1.13,1.21)
      blade(b,local(grid,x,z,a),length*rng(.457,1),shade(tint,rng(.417,1.162)),rng)
    }
  }else{
    const point=local(grid,x,z,heading)
    const tint=shade(rng()>.571?0x8a6b4c:0x775c43,rng(.576,1.317))
    const length=rng(.218,west?.947:.722),r=rng(.009,.033)
    const stem=branch(b,point,length,r,tint,rng)
    if(length>.357){
      const [a,,c]=stem(rng(.209,.483))
      const axis=heading+rng(.398,1.138)*(rng()>.5?1:-1)
      branch(b,local(grid,a,c,axis),length*rng(.276,.716),r*.603,tint,rng)
    }
  }
}

// Wind and the last high tide leave loose accumulations along a narrow
// height interval. Density follows the grade of the beach. On a flat
// shelf the deposit spreads over more metres instead of filling them.
export function wrack(b,grid,open,field,west){
  if(b.level||!field)return
  const {size,ox,oz,quality=1}=b
  const sites=[]
  const mark=west?1.949:1.438
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const k=3*(i+j*(size+1))
    if(field[k+2]<178||field[k]+field[k+1]>56)continue
    const x0=ox+i,z0=oz+j
    const chance=noise(x0,z0,186)
    if(chance>.688)continue
    const x=x0+noise(x0,z0,504),z=z0+noise(x0,z0,197)
    const y=grid(x,z)+.132
    if(y<.483||y>mark+.39)continue
    // Two lobes break up the high-water contour. The same broad arcs
    // control shell grit in the sand material.
    const h=y-mark-.061*Math.sin(.171*x-.118*z)-.044*Math.sin(.307*x+.491*z)
    const receding=h<-.267
    if(Math.abs(h)>.27&&chance>.03)continue
    const dx=grid(x+1,z)-grid(x-1,z),dz=grid(x,z+1)-grid(x,z-1)
    const grade=.5*Math.hypot(dx,dz)
    if(grade<.009||grade>.241)continue
    const wave=Math.max(0,1-Math.abs(h)/.243)
    const patch=.64+.34*Math.sin(.379*x+.31*z)+.186*Math.sin(.391*x-.582*z)
    const p=grade*(.21+8.27*wave*wave*patch)
    if(chance>p||!open(x,z))continue
    const r=receding?.263:1.03
    if(!open(x-r,z)||!open(x+r,z)||!open(x,z-r)||!open(x,z+r))continue
    const d=r*.707
    if(!open(x-d,z-d)||!open(x+d,z+d)||!open(x-d,z+d)||!open(x+d,z-d))continue
    if(b.region.blocked(x,z,r))continue
    const rng=jitterSeed(hash(x0,z0,72856))
    const angle=Math.atan2(dx,-dz)+rng(-.563,.563)+(rng()<.5?Math.PI:0)
    sites.push({x,z,angle,receding,rank:rng(),rng})
  }
  if(!sites.length)return
  // The same pieces persist when quality is raised. Sort the remainder
  // before applying the budget so no visible cutoff bisects a beach.
  sites.sort((a,b)=>a.rank-b.rank)
  const index=b.batch('paint').i,limit=index.length+3*[1260,5620,8230][quality]
  for(const {x,z,angle,receding,rng} of sites){
    cluster(b,grid,x,z,angle,west,receding,rng)
    if(index.length>=limit)break
  }
}
