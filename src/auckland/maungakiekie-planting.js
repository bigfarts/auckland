import {enclosure} from './maungakiekie-garden.js'

const {x,z,r,rail}=enclosure
const turn=Math.PI*2

// The metre grid merged the summit grove into a single tall broadleaf.
// Two overlapping pōhutukawa crowns fit the upper returns in five height
// bands. They represent groups of stems, not a count of surviving trees.
// Both use the native evergreen scaffold and its seasonal flowers.
export function* summitCrowns(t){
  const base={...t,h:4.88,form:'rock',kind:2,tagged:true,reference:true,
    dx:0,dz:0,hue:[.879,.919,1.033]}
  yield {...base,x:x-.54,z:z-.01,rx:2.66,rz:2.66,yaw:4.014}
  yield {...base,x:x+.54,z:z+.31,rx:2.75,rz:2.75,yaw:.087,key:t.key+1}
}

// The circular steel guard has two continuous flat bands and a low
// retaining skirt, with the cut ends of the rods showing above the rail.
// Pin the top to the survey and let the buried lower edge follow the bank.
function guard(site){
  const b=site.block,n=b.level?48:96
  const metal=0x232629,lower=182.935
  const point=(a,d,h)=>[x+Math.sin(a)*d,h,z+Math.cos(a)*d]
  function strap(radius,y,h,tint){
    for(let i=0;i<n;i++){
      const a=i*turn/n,c=(i+1)*turn/n
      const oa=point(a,radius,y),ob=point(c,radius,y)
      const ta=point(a,radius,y+h),tb=point(c,radius,y+h)
      b.face('paint',tint,oa,ob,tb,ta)
      const l=radius-.022
      b.face('paint',tint,point(c,l,y),point(a,l,y),point(a,l,y+h),point(c,l,y+h))
      if(!b.level){
        b.face('paint',tint,ta,tb,point(c,l,y+h),point(a,l,y+h))
        b.face('paint',tint,ob,oa,point(a,l,y),point(c,l,y))
      }
    }
  }
  strap(r+.028,rail-.074,.082,metal)
  strap(r+.028,lower,.066,metal)
  strap(r-.008,182.257,.649,0x373638)
  const bars=b.level?96:192
  for(let i=0;i<bars;i++){
    const a=i*turn/bars
    const [u,,v]=point(a,r,0)
    const width=i%(bars/12)===0?.032:b.level?.023:.015
    const bottom=Math.min(lower-.068,site.elevation(u,v)+.128),top=rail+.115
    b.at(u,(bottom+top)*.5,v,a,()=>b.box(0,0,0,width,top-bottom,.02,metal,'paint',.728))
  }
  if(b.level)return
  // Split panel facing the terrace. Steel tabs, joining pins and two
  // small catches visible from the parapet over the southern edge.
  for(const y of [lower+.033,rail-.033]){
    for(const a of [-.259,.259]){
      const [u,,v]=point(a,r+.046,0)
      b.at(u,y,v,a,()=>{
        b.box(0,0,0,.206,.032,.032,0x34373a)
        b.pipe([0,-.04,0],[0,.04,0],.014,0x8e8781,'paint',.014,6)
      })
    }
    b.box(x,y,z+r+.046,.038,.057,.041,0x4e4b49)
    b.box(x+.023,y-.019,z+r+.074,.054,.032,.026,0x9e865a)
  }
}

export function summitPlanting(site){
  const b=site.block
  if(Math.abs(b.cx-x)>b.size*.5+8||Math.abs(b.cz-z)>b.size*.5+8)return
  // The low surface outside the ring is mown grass, including across
  // the neighbouring block. Leave it clear of inferred garden shrubs.
  const reserved=site.screens??=[]
  reserved.push({x,z,tx:1,tz:0,along:8,across:7})
  if(b.level>=2||!b.covers(x,z))return
  guard(site)
  // Dark wood chip bed inside the base band. Keep the contact mesh
  // close to the same triangles used by the planting and walking passes.
  const at=(a,d)=>{
    const u=x+d*Math.sin(a),v=z+d*Math.cos(a)
    return [u,site.elevation(u,v)+.168,v]
  }
  const uv=(a,d)=>[Math.sin(a)*d*.306,Math.cos(a)*d*.306]
  const origin=at(0,0)
  for(let i=0;i<48;i++){
    const a=i*turn/48,q=(i+1)*turn/48
    const inner=at(a,1.25),next=at(q,1.25)
    b.face('plantBed',0xe8d7c6,origin,inner,next,null,[0,0,...uv(a,1.25),...uv(q,1.25)],[.422,.651,.651])
    b.face('plantBed',0xe8d7c6,inner,at(a,r),at(q,r),next,
      [...uv(a,1.25),...uv(a,r),...uv(q,r),...uv(q,1.25)],[.651,.864,.864,.651])
  }
  // The young tōtara and yellow-green fans are partly sheltered by the
  // outer stems. The original Olearia windbreak was removed in 2020.
  function plant(form,key,dx,dz,h,r,hue){
    const u=x+dx,v=z+dz
    b.crowns.push({form,x:u-b.ox,z:v-b.oz,y:site.elevation(u,v),h,rx:r,rz:r,
      dx:0,dz:0,key,light:8,hue})
  }
  plant('podocarp',63251,.18,.98,2.531,.745,[.868,.907,.839])
  for(const [i,a] of [.02,.65,1.71,2.963,3.62,4.241].entries()){
    const d=1.735+.124*Math.cos(i*7)
    plant('flax',45381+i,d*Math.sin(a),d*Math.cos(a),1.058+.216*Math.sin(a*8),.556,[1.371,1.174,.713])
  }
}
