// Exposed bridges have very different edge conditions. Preserve the
// surveyed clear width and keep all anchors outside the walking strip.
const zinc=0x939b9c,steel=0x505558,graphite=0x262b32,aluminium=0xa5aaab
const post=0x383e45
const grade=(q,d)=>q.y+d*q.rise/q.span
const pin=(b,p,d,col,r=.021)=>{
  const [x,y,z]=p
  b.pipe(p,[x,y,z+d*.018],r,col,'metal',r,7)
}

// 2024 replacement access from Browns Road. The welded wire panels
// splay outwards beyond a low solid steel kick wall.
export function homai(b,q,a,c){
  const n=Math.ceil((c-a)/2.46),pitch=(c-a)/n
  for(const d of [-1,1]){
    const edge=k=>d*(q.half+.128*k)
    const point=(x,k,out=0)=>[x,grade(q,x)+k,edge(k)+d*out]
    const rail=(k,w,t,col,out=0,id='metal')=>b.line(...point(a,k,out),...point(c,k,out),w,t,col,id)
    rail(-.121,.352,.161,graphite,.041)
    rail(.045,.055,.092,post)
    rail(.991,.046,.054,graphite)
    rail(1.941,.046,.061,post)
    // Use separate front and outer steel sheets; both sides are opaque.
    const skin=(u,v,col)=>{
      const A=point(a,u),B=point(c,u),C=point(c,v),D=point(a,v)
      const pts=d>0?[D,C,B,A]:[A,B,C,D]
      b.face('metal',col,...pts)
      b.face('metal',post,...pts.reverse().map(([x,k,z])=>[x,k,z+d*.018]))
    }
    skin(.044,.526,0x676e73)
    skin(.526,.991,0x71767a)
    if(b.level<2){
      b.face('stationWireMesh',0x3a3e42,point(a,.988),point(c,.988),point(c,1.942),point(a,1.942),
        [a/.106,0,c/.106,0,c/.106,.954/.0192,a/.106,.954/.0192])
      rail(.527,.007,.01,graphite,-.004)
    }
    for(let j=0;j<=n;j++){
      const x=a+pitch*j
      if(j===n&&(c<q.span-.001||!q.exit))continue
      b.line(...point(x,-.049,.058),...point(x,1.986,.058),.099,.084,graphite,'metal')
      if(b.level)continue
      b.box(x,grade(q,x)+.028,edge(0)+d*.032,.241,.049,.203,post,'metal')
      for(const k of [.153,.452,.605,.923])pin(b,point(x,k),-d,0x818b91,.013)
      if(j===1){
        const lo=x-.597,hi=x+.597
        b.line(...point(lo,1.884),...point(hi,1.884),.083,.092,graphite,'metal')
        b.line(...point(lo+.048,1.873,-.048),...point(hi-.048,1.873,-.048),.033,.018,0xffefd4,'stationLight')
      }
    }
  }
}

// The platform stairs use outlined frit in the glazed upper bays.
// The approach from the square and the high-level bridge use a denser
// blue band. Keep the handrail inboard, as in the installation photos.
export function albertEdges(b,q,a,c){
  const front=q.albert==='plaza',link=q.albert==='link',long=q.albert==='carrington'
  const low=q.albert==='lower',flight=low||q.albert==='upper'
  const height=link?2.231:front?1.429:long?2.881:low?1.232:1.849
  const n=Math.ceil((c-a)/(flight?1.24:1.534))
  const miter=x=>q.miter?q.miter[0]+(q.miter[1]-q.miter[0])*x/q.span:0
  for(const d of [-1,1]){
    const z=q.half*d
    const p=(x,k,out=0)=>[x+miter(x)*z,grade(q,x)+k,z+out*d]
    const beam=(k,h,t,col,out=0)=>b.line(...p(a,k,out),...p(c,k,out),h,t,col,'metal')
    beam(-.078,.332,.108,flight?graphite:steel)
    beam(.083,.036,.071,aluminium)
    const off=flight?-.088:-.094
    const reach=q.count?1.017:.949
    if(!b.level){
      b.pipe(p(a,reach,off),p(c,reach,off),.022,aluminium,'metal',.022,8)
      b.pipe(p(a,reach+.012,off+.014),p(c,reach+.012,off+.014),.006,0xbabcb9,'metal',.006,5,false)
    }else beam(reach,.044,.044,aluminium,off)
    const foot=flight?.118:.106
    if(!low&&b.level<2){
      b.face('stationFrit',0xa6b7bc,p(a,foot),p(c,foot),p(c,height),p(a,height),
        [a,flight?-foot:foot,c,flight?-foot:foot,c,flight?-height:height,a,flight?-height:height])
      beam(height,.014,.021,0x6c8686)
    }
    if(low){
      beam((height+.076)*.5,height-.036,.039,steel)
      if(!b.level)for(let x=a+.018;x<c;x+=.084){
        const t=p(x,.653,-.023)
        b.box(...t,.021,1.157,.021,0x454b50,'metal')
      }
    }
    for(let j=0;j<=n;j++){
      if(j===n&&c<q.span-.001)continue
      const x=a+(c-a)*j/n
      b.box(...p(x,height*.492,.034),.051,height+.081,.063,post,'metal')
      if(b.level)continue
      b.pipe(p(x,reach,.021),p(x,reach,off),.014,aluminium,'metal',.014,7)
      b.box(...p(x,.049,.036),.136,.18,.118,steel,'metal')
      if(low)continue
      for(const k of [.261,height*.512,height-.154])for(const s of [-1,1]){
        if(s<0&&j===0||s>0&&j===n)continue
        const v=x+s*.054
        b.box(...p(v,k,.024),.117,.033,.039,steel,'metal')
        pin(b,p(v,k,-.025),d,aluminium,.024)
      }
    }
  }
}
