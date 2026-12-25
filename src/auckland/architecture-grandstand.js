import {standPlan,standPlans} from './architecture-grandstand-plan.js'
import {shapeHash} from './architecture-clearance.js'

const steel=0xb3bbbc,steelDark=0x565f60,stone=0xadaba4,glazed=0x52666b,rail=0xd1d2cb
const mix=(a,b,t)=>a+(b-a)*t

function stand(b,site){
  const [x,z]=site.origin,[dx,dz]=site.along
  const d=Math.hypot(dx,dz),c=dx/d,s=dz/d,base=site.base*.1
  const q=(u,v,y)=>[x+c*u-s*v,base+y,z+s*u+c*v]
  const detail=b.level<2,far=b.level>2
  const member=(a,h,w,t,col=steel)=>b.line(...a,...h,w,t,col)
  function hit(l,r,f,a){
    if(far)return
    const [u,,v]=q((l+r)*.5,(f+a)*.5,0)
    b.hit(u,v,r-l,a-f,Math.atan2(-s,c))
  }
  function wall(l,r,v,low,high,col=stone,skin='plaster',tex){
    if(high>low)b.face(skin,col,q(l,v,low),q(l,v,high),q(r,v,high),q(r,v,low),tex)
  }
  // Sheltered rooms below a rake use the same occupied strip as the
  // seats. Leave the return corridors between stands at street grade.
  function room(l,r,f,a,y,h,floors){
    const front=q(l,f,y),back=q(l,a,y)
    b.face('plaster',stone,front,back,q(l,a,h),q(l,f,h))
    b.face('plaster',stone,q(r,a,y),q(r,f,y),q(r,f,h),q(r,a,h))
    b.face('paint',0x929595,q(l,f,h),q(l,a,h),q(r,a,h),q(r,f,h))
    if(y<0)hit(l,r,f,a)
    else{
      b.face('paint',0x777c7b,q(l,f,y),q(r,f,y),q(r,a,y),q(l,a,y))
      if(detail&&y>4&&y<6){
        for(const v of [f+.26,a-.26])member(q(l,v,y-.08),q(r,v,y-.08),.187,.262,steelDark)
        const n=Math.ceil((r-l)/3.16)
        for(let i=0;i<=n;i++){
          const u=mix(l+.18,r-.18,i/n)
          member(q(u,f+.13,y-.056),q(u,a-.13,y-.056),.109,.15,steel)
        }
      }
    }
    if(detail&&floors>0){
      for(const u of [l,r]){
        const foot=Math.max(y,.11),height=h-foot
        for(let i=1;i<=floors;i++){
          const v=foot+i*height/floors-.133
          member(q(u,f,v),q(u,a,v),.144,.261,steel)
        }
        for(const v of [f+.19,a-.19])member(q(u,v,y),q(u,v,h),.21,.213,rail)
      }
    }
    for(const rear of [false,true]){
      const start=rear?r:l,end=rear?l:r,v=rear?a:f
      if(!floors){
        wall(start,end,v,y,h,0x959792)
        continue
      }
      const foot=floors<0?h-2.53:Math.max(y,0),space=(h-foot)/Math.abs(floors)
      const cols=Math.max(1,Math.round((r-l)/1.69))
      wall(start,end,v,y,foot)
      for(let i=0;i<Math.abs(floors);i++){
        const low=foot+space*i,high=low+space,sill=low+.2*space,head=low+.837*space
        wall(start,end,v,low,sill)
        wall(start,end,v,sill,head,glazed,'urbanGlass',[0,0,0,1,cols,1,cols,0])
        wall(start,end,v,head,high,rail)
        if(!detail)continue
        member(q(l,v,sill),q(r,v,sill),.119,.29,steelDark)
        member(q(l,v,head),q(r,v,head),.18,.24,rail)
      }
      if(detail)for(let i=0;i<=cols;i+=3){
        const u=mix(l,r,i/cols)
        member(q(u,v,foot),q(u,v,h),.173,.173,steel)
      }
    }
  }
  function seating(l,r,f,a,y,h,floor,col,bays){
    const rows=Math.max(4,Math.round((a-f)/.796)),n=detail?rows:1
    const width=bays?28*bays+2:Math.round((r-l)/.498)
    if(floor<0)hit(l,r,f,a)
    wall(l,r,f,floor,y,steelDark)
    wall(r,l,a,floor,h,0x92928d)
    if(!detail)b.face('edenSeats',col,q(l,f,y),q(l,a,h),q(r,a,h),q(r,f,y),[0,0,0,rows,width,rows,width,0])
    else for(let i=0;i<n;i++){
      const t=i/n,k=(i+1)/n,v=mix(f,a,t),w=mix(f,a,k),lo=mix(y,h,t),hi=mix(y,h,k)
      const uv=[0,rows*t,0,rows*k,width,rows*k,width,rows*t]
      wall(l,r,v,lo,hi,col,'edenSeats',uv)
      b.face('edenSeats',col,q(l,v,hi),q(l,w,hi),q(r,w,hi),q(r,v,hi),uv)
    }
    b.face('plaster',stone,q(l,f,floor),q(l,a,floor),q(l,a,h),q(l,f,y))
    b.face('plaster',stone,q(r,a,floor),q(r,f,floor),q(r,f,y),q(r,a,h))
    for(const u of [l,r]){
      member(q(u,f,y+.125),q(u,a,h+.125),.47,.24,stone)
      if(detail){
        member(q(u,f,y+1.12),q(u,a,h+1.12),.065,.065,rail)
        for(let i=0;i<=8;i++){
          const v=mix(f,a,i/8),top=mix(y,h,i/8)
          member(q(u,v,top),q(u,v,top+1.12),.056,.056,steel)
        }
      }
    }
    if(detail){
      // Keep short handrail runs within the two unoccupied seats of
      // each shader aisle. The landings between runs remain open.
      const breaks=n>17?2:1
      for(let j=29;j<width-1;j+=28){
        const u=mix(l,r,j/width)
        for(let k=0;k<breaks;k++){
          const row=Math.floor((k+.54)*n/breaks),span=Math.min(3,Math.floor(n/4))
          const post=i=>{
            const v=mix(f,a,i/n),low=mix(y,h,i/n),top=q(u,v,low+1.04)
            member(q(u,v,low),top,.059,.058,rail)
            return top
          }
          member(post(row-span),post(row+span),.062,.063,rail)
        }
      }
      member(q(l,f,y+.95),q(r,f,y+.95),.078,.078,rail)
      for(let i=0;i<width;i+=6){
        const u=mix(l,r,i/width)
        member(q(u,f,y),q(u,f,y+.95),.058,.058,rail)
      }
    }
  }
  function canopy(index,col,bays,...stations){
    const pt=(i,t,dy=0)=>{
      const [l,r,v,h,skew=0]=stations[i]
      return q(mix(l,r,t),v+skew*t,h+dy)
    }
    const thick=.335,last=stations.length-1
    for(let i=0;i<last;i++){
      const k=i+1
      const a=pt(i,0),d=pt(i,1),g=pt(k,0),h=pt(k,1)
      const A=pt(i,0,-thick),D=pt(i,1,-thick),G=pt(k,0,-thick),H=pt(k,1,-thick)
      const uv=[a,g,h,d].flatMap(([u,,v])=>[((u-x)*c+(v-z)*s)/.615,((v-z)*c-(u-x)*s)/.615])
      if(far)b.mode=19
      b.face('archIron',col,a,g,h,d,uv)
      if(far)b.mode=18
      b.face('paint',0x8d9190,A,D,H,G)
      b.face('paint',steel,A,G,g,a)
      b.face('paint',steel,H,D,d,h)
      if(!i)b.face('paint',rail,A,a,d,D)
      if(k===last)b.face('paint',rail,H,h,g,G)
      if(index===site.vault){
        for(const t of [0,1]){
          const cap=t? [D,d,h,H]:[G,g,a,A]
          const panel=p=>[p[0],base+22.32,p[2]]
          b.face('paint',steel,panel(cap[0]),cap[1],cap[2],panel(cap[3]))
        }
      }
      if(!bays||far)continue
      member(A,D,.32,.49,steelDark)
      for(let j=0;j<=bays;j++){
        const t=(j+.215)/(bays+.43)
        member(pt(i,t,-.46),pt(k,t,-.46),.275,.213,steel)
      }
    }
    // A lower chord and open web carry the long field-side cantilever.
    if(!bays||far)return
    const cross=(v,depth)=>{
      const end=t=>{
        const p=pt(0,t,-depth),w=pt(1,t,-depth)
        return p.map((x,i)=>mix(x,w[i],v))
      }
      member(end(0),end(1),.126,.162,steel)
    }
    if(detail)for(const v of [.24,.5,.76])cross(v,.374)
    cross(1,2.22)
    for(let j=0;j<=bays;j++){
      const t=(j+.215)/(bays+.43)
      const at=(a,dh)=>{
        const p=pt(0,t,-.55),v=pt(1,t,-.55)
        return [mix(p[0],v[0],a),mix(p[1],v[1],a)-dh,mix(p[2],v[2],a)]
      }
      const chord=(a)=>at(a,.06+1.62*a)
      member(chord(0),chord(1),.23,.19,steelDark)
      member(chord(1),pt(1,t,-.2),.21,.187,steelDark)
      if(detail)for(let k=0;k<6;k++){
        const p=at((k+.5)/6,0)
        member(chord(k/6),p,.112,.118,steel)
        member(chord((k+1)/6),p,.112,.118,steel)
      }
    }
  }
  for(const r of site.rooms??[])room(...r)
  for(const r of site.rake)seating(...r)
  site.cover?.forEach((r,i)=>canopy(i,...r))
  for(const [l,r,f,a,y,h] of site.risers??[])
    b.face('paint',steelDark,q(l,f,y),q(l,f,h),q(r,a,h),q(r,a,y))
  for(const [u,v,y,h] of site.piers??[]){
    member(q(u,v,y),q(u,v,h),.84,.84,stone)
    hit(u-.42,u+.42,v-.42,v+.42)
  }
  if(site.braces){
    const [posts,v,h,f,low,a,tail]=site.braces
    for(const [i,u] of posts.entries()){
      const edge=i===0||i===posts.length-1
      const tip=q(u,v,h)
      const base=tail+(low-tail)*(a-v)/(a-f)-.29
      member(q(u,v,base),tip,.38,.42,rail)
      for(const sign of [-1,1]){
        const outer=edge&&posts.length>6&&((i===0)===(sign<0))
        member(q(u+(outer?-sign*4.5:sign*7.8),f,low-.1),tip,.152,.167,steel)
        member(q(u+sign*3.1,a,tail-.2),tip,.199,.202,rail)
      }
      if(detail&&!edge)member(q(u-7.8,f,low),q(u+7.8,f,low),.156,.153,steel)
    }
  }
}

export function grandstand(b,m){
  const site=standPlan(m.r,m.s)
  if(!site)return false
  stand(b,site)
  return true
}

// The uncovered bank and the split racecourse wing are absent from
// both historical panorama layers. Guard the entire packed geometry
// before contributing them, without shifting any old triangle range.
export function missingStand(i,j,p,n,len){
  if(i===4&&j===5&&n===66617&&len===89763&&shapeHash(p,n,0,n)===1952980833)return 3994873
  if(i===-5&&j===3&&n===185000&&len===243804&&shapeHash(p,n,0,n)===2138604447)return 3757167
}

export function packedStand(b,id){
  if(id===3994873)b.cell(5433.6,7039.75)
  else if(id===3757167)b.cell(-5340.55,4249.7)
  else return
  b.mode=18
  stand(b,standPlans.get(id))
}
