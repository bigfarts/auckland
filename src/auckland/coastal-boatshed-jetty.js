// Keep the surfaces, their supporting piles and the floating collars on
// the persistent harbour mesh. The close overlay adds joinery and rails.
const silver=0xb9bfbf,weathered=0x938977,post=0x726756,iron=0x474944

export function shedPier(b,m){
  const {nx,nz,ax,az,num,type,outer,len,h}=m.shed
  const point=(d,x,up=0)=>[ax+nx*d+nz*x,m.y+(outer-m.y)*d/len+up,az+nz*d-nx*x]
  const bar=(d,x,y,t,u,v,w,col)=>b.line(...point(d,x,y),...point(t,u,v),w,w,col)
  const float=type==='pontoon',truss=type==='truss',slip=type==='slip'
  const ramp=truss||type==='bridge',old=type==='finger'
  const wood=old||type==='railed'||type==='apron'
  const depth=float?.67:ramp?.127:slip?.188:.226
  const paint=float?0xd5d4c9:ramp?0xa7a8a6:slip?0x776e60:num===15?0x625548:weathered
  const pitch=old?3.14:4.68,n=Math.ceil(len/pitch)
  if(b.level){
    const top=[point(0,-h),point(len,-h),point(len,h),point(0,h)]
    const under=top.map(([x,y,z])=>[x,y-depth,z])
    const uv=[0,-h,len,-h,len,h,0,h]
    b.face(wood?'boards':slip?'shelf':'landing',paint,...top,uv)
    b.face('harbourPile',iron,...under.reverse())
    under.reverse()
    for(let j=0;j<4;j++){
      const k=(j+1)%4
      b.face('harbourPile',float?0xa8a293:slip?0x6b6459:post,under[j],under[k],top[k],top[j],
        null,[.43,.43,.89,.89])
    }
    if(float){
      // Dark cylindrical moorings in the three observed pontoon pairs.
      for(const d of [.98,len-.96]){
        const [x,y,z]=point(d,num===6?h-.061:-h+.067)
        b.pipe([x,-2,z],[x,y+2.058,z],.156,0x292f31,'paint',.156,10,false)
        b.pipe([x,y+2.058,z],[x,y+2.315,z],.157,0xe6e4d9,'paint',.018,10)
        b.pipe([x,y,z],[x,y+.127,z],.215,iron,'paint',.215,9)
      }
    }else if(!ramp)for(let i=0;i<=n;i++)for(const side of [-1,1]){
      const [x,y,z]=point(.14+(len-.28)*i/n,side*(h-.039))
      const cap=old?y+.62:y-depth*.43
      if(cap>.084)b.pipe([x,-1.973,z],[x,cap,z],.105,post,'harbourPile',.096,7)
    }
    return
  }
  if(float){
    for(const side of [-1,1]){
      const x=side*h
      bar(0,x,-.087,len,x,-.087,.093,0xe0e2de)
      for(const t of [.19,.78]){
        const d=t*len
        bar(d,x*.79,0,d,x*.79,.086,.052,iron)
        bar(d-.11,x*.79,.086,d+.11,x*.79,.086,.037,silver)
      }
    }
  }else if(slip){
    for(const side of [-1,1])bar(0,side*h,-.024,len,side*h,-.024,.077,post)
    for(let d=.153;d<len&&point(d,0)[1]>.231;d+=.31)bar(d,-h,.002,d,h,.002,.024,0x585647)
  }else{
    for(const side of [-1,1]){
      const x=side*(h-.049)
      bar(0,x,-depth,len,x,-depth,.099,ramp?silver:post)
      if(type!=='railed'&&!truss&&!(type==='apron'&&[8,12,13,15].includes(num)))continue
      const count=Math.ceil(len/(truss?1.157:1.911))
      const coat=truss?silver:weathered
      bar(.025,x,.957,len-.025,x,.957,.058,coat)
      bar(.025,x,truss?.098:.472,len-.025,x,truss?.098:.472,.045,coat)
      for(let i=0;i<=count;i++){
        const d=.025+(len-.05)*i/count
        if(truss&&i<count)bar(d,x,i%2?.957:.098,d+(len-.05)/count,x,i%2?.098:.957,.041,silver)
        if(!truss||i===0||i===count)bar(d,x,-depth,d,x,.959,truss?.044:.073,coat)
      }
    }
  }
}
