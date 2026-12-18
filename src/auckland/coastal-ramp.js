import {slipYaw,westSlip} from './coastal-ramp-level.js'

function rim(b,masonry){
  const line=[[-3.836,.021],...westSlip.slice(0,13).map(([u,v])=>[u,v])]
  let s=0
  const seg=[]
  for(let i=1;i<line.length;i++){
    const [u,v]=line[i-1],[x,z]=line[i],d=Math.hypot(x-u,z-v)
    seg.push({d,tx:(x-u)/d,tz:(z-v)/d})
  }
  // Match the curved arc of the turn bay with the same mitred coping
  // and upright basalt courses as the adjoining sea wall.
  const corners=line.map(([x,z],i)=>{
    const a=seg[Math.max(0,i-1)],c=seg[Math.min(seg.length-1,i)]
    const denom=1+a.tx*c.tx+a.tz*c.tz
    if(i)s+=a.d
    return {x,z,h:2.489,nx:-(a.tz+c.tz)/denom,nz:(a.tx+c.tx)/denom,s}
  })
  for(let i=0;i<seg.length;i++){
    const a=corners[i],c=corners[i+1],{d,tx,tz}=seg[i]
    masonry(b,a,c,'stone',.071)
    b.hit((a.x+c.x)*.5-tz*.173,(a.z+c.z)*.5+tx*.173,d+.03,.411,Math.atan2(-tz,tx))
  }
  const p=corners.at(-1)
  b.box(p.x,2.616,p.z+.168,.131,.692,.419,0x675e52,'rock',.538)
}

function roadMark(b,x,d){
  const a=d+.361
  b.line(x,2.505,a,x,2.501,0,.008,.116,0xcbc6af)
  b.line(x,2.501,0,x,2.54,3.277,.008,.114,0xd7d1b7)
}

export function westernLaunch(b,masonry){
  if(!b.covers(8027.485,-752.275))return
  b.at(8027.485,0,-752.275,slipYaw,()=>{
    rim(b,masonry)
    roadMark(b,-3.131,-3.660)
    roadMark(b,1.744,-4.393)
    for(let i=1;i<westSlip.length;i++){
      const [l,a,f,h]=westSlip[i-1],[r,c,d,y]=westSlip[i]
      const concrete=r>2.055
      const colour=concrete?i<14?0xc0bdb4:0x9c978d:0xbdbab7
      const scale=concrete?.728:.223
      const p=(t,u,e=0)=>[l+(r-l)*t,h+(y-h)*t+e,a+(c-a)*t+(f-a+(d-c-f+a)*t)*u]
      const front=p(0,0),end=p(1,0),back=p(0,1),last=p(1,1)
      b.face(concrete?'tidalConcrete':'road',colour,front,back,last,end,
        [l,a,l,f,r,d,r,c].map(x=>x*scale),[.904,.818,.809,.90])
      b.face('tidalConcrete',0x9a9489,front,end,p(1,0,-.913),p(0,0,-.913),null,[.929,.878,.413,.407])
      b.face('tidalConcrete',0x918c82,last,back,p(0,1,-.521),p(1,1,-.521))
      if(!concrete)continue
      if(i>12){
        b.line(...p(0,.017,.044),...p(1,.017,.044),.158,.178,0x969389,'tidalConcrete')
        if(b.level<2&&i<20)b.hit((l+r)*.5,(a+c)*.5+.089,Math.hypot(r-l,c-a),.136,Math.atan2(a-c,r-l))
      }
      if(b.level)continue
      b.line(...p(.002,.027,.003),...p(.002,.974,.003),.008,.019,0x6f6e65)
      if(i<12)continue
      // Paired drainage grooves stop at the unbroken centre spine.
      const n=Math.ceil((r-l)/.163)
      for(let j=0;j<n;j++)for(const side of [-1,1]){
        const t=(j+.176)/n
        const delta=.0075/(r-l)*side
        const v=t+.451/n,a=.5+.039*side,d=.5+.426*side
        b.face('paint',0x5d5a51,p(t-delta,a,.005),p(v-delta,d,.005),
          p(v+delta,d,.005),p(t+delta,a,.005),null,[.875,.857,.498,.481])
      }
    }
  })
}
