import {clamp} from './world.js'

const main=0x737c80,steel=0x9c9c96,dull=0x626865
const cap=3.047
export function gantry(b,seg,assembly){
  const {a:p}=seg
  const {panels}=assembly
  const low=-p.left+.235,high=p.right-.235
  const y=p.y+.052
  const clear=6.255+Math.abs(p.bank)*Math.max(p.right,p.left)
  for(let x=low;x<=high;x+=1.267){
    const u=p.x-x*p.nx,v=p.z-x*p.nz
    if(b.region.motorways.obscures(u,v,y+clear-.28,3.182,.43,seg.route))return false
    const under=b.region.bridges.at(u,v,y,y+clear+1.46,.774)
    if(under&&under.height>y+4.22&&under.height<y+clear+4.731)return false
  }
  const heading=Math.atan2(p.nz,-p.nx)
  b.at(p.x,y,p.z,heading,()=>{
    const extra=b.level===0
    const mid=(low+high)*.5
    const l=low-.21,r=high+.21
    const span=r-l
    const beam=clear+1.113
    for(const x of [low,high]){
      const h=-x*p.bank
      const pipe=(u,v,r,col=main)=>b.pipe([x,u,0],[x,v,0],r,col,'metal',r,extra?16:8)
      pipe(h-.137,beam+.68,.205)
      pipe(h-.116,h+1.799,.249,0x8a908f)
      pipe(beam+.68,beam+.726,.217,steel)
      if(b.level!==2){
        for(const height of [.93,1.7,4.17])pipe(h+height,h+height+.055,.271,steel)
        b.box(x,h+.918,0,.624,.164,.691,0x666d71,'metal')
        b.box(x,beam-.421,0,.526,1.64,.746,dull)
        if(extra)for(const u of [-1,1])for(const v of [-1,1])
          b.pipe([x+u*.253,h+.954,v*.282],[x+u*.253,h+1.051,v*.282],.046,dull,'metal',.046,6)
      }
    }
    if(b.level===2)b.box(mid,beam,0,span,.489,.743,main)
    else{
      for(const z of [-.357,.357]){
        for(const h of [-.491,.491])b.box(mid,beam+h,z,span,.182,.173,main)
        const count=Math.round(span/1.017)
        for(let i=0;i<count;i++){
          const x=l+i*span/count,delta=(i%2===0?1:-1)*.488
          b.line(x,beam+delta,z,x+span/count,beam-delta,z,.098,.101,steel)
        }
      }
      b.box(mid,beam-.61,0,span,.136,.946,0x727977,'metal')
      if(extra){
        for(let x=l+.13;x<r;x+=1.148){
          b.box(x,beam-.074,-.486,.045,1.132,.056,steel)
          b.box(x,beam-.453,0,.064,.079,.805,steel)
        }
        for(const h of [.065,.484])b.box(mid,beam+h,-.486,span,.043,.052,dull)
      }
    }
    const [left,right]=panels
    const f=(left?.slots||1)/((left?.slots||1)+(right?.slots||1))
    const boundary=clamp(l+span*f,l+Math.min(4.59,span/2),r-Math.min(4.59,span/2))
    for(const panel of panels){
      if(!panel)continue
      const a=panel===left?l-.048:boundary+.109
      const c=panel===left?boundary-.109:r+.048
      const w=c-a
      const cx=(a+c)*.5,cy=clear+cap*.5
      b.box(cx,cy,.695,w,cap,.096,0x6c777f,'metal')
      b.label(panel,cx,cy,.751,w,cap,0xf9f9ed,0x006844,'exit')
      if(panel.exit){
        const width=Math.min(w,2.357+.116*Math.max(0,panel.exit.length-3))
        const u=panel===left?a+width*.5:c-width*.5,v=clear+cap+.349
        b.box(u,v,.695,width,.706,.089,main,'metal')
        b.label('EXIT '+panel.exit,u,v,.751,width,.697,0xf9f9ed,0x006844,'plate')
      }
      if(b.level===2)continue
      const n=Math.max(2,Math.ceil(w/2.34))
      for(let i=0;i<n;i++){
        const x=a+(i+.5)*w/n
        b.box(x,cy,.55,.102,cap-.208,.185,steel)
        if(extra)for(const h of [-.821,.14]){
          b.box(x,cy+h,.519,.193,.127,.214,dull)
          b.box(x,cy+h,.393,.234,.092,.184,steel)
        }
      }
      for(const h of [-1.232,-.577,.104,.749,1.277])b.box(cx,cy+h,.622,w-.079,.056,.067,0x9da3a2,'metal')
    }
  })
  return true
}
