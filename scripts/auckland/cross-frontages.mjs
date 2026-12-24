// Assemble observed exterior wall breaks and roof extents in the same frame.
// The interior divisions are estimates. Each still owns its own address,
// entrance, height samples and original archive range.
import assert from 'node:assert/strict'

const cm=x=>Math.round(100*x)
const label=q=>q.approxRGB.reduce((n,v)=>256*n+v,0)
export function crossing(c,planes){
  const {walls,join,origin:[x,z],forward:[u,v],panels,swatches}=c
  const [a,b,h,d,e]=walls.frontV
  const [back,centre,rear]=walls.rearV
  const [l,m,n,r]=join
  const west=walls.leftEnd,east=walls.rightEnd
  const [wi,wo]=west.projectV,[ei,eo]=east.projectV
  const [x0,z0]=c.sheet.split('_').map(q=>Number(q)*1200)
  const base=[x,z,u,v]
  const point=([i,j])=>[Math.round(10*(x-x0+i*u-j*v)),Math.round(10*(z-z0+i*v+j*u))]
  // -1 denotes a party wall, 0 the photographed frontage, 1 and 3 returns,
  // and 2 the back. The breaks on both sides of a common wall coincide.
  const rings=[[
    [a[0],a[2],0],[a[1],a[2],1],[b[0],b[2],0],[l,b[2],-1],
    [l,centre[2],2],[back[1],centre[2],1],[back[1],back[2],2],
    [a[0],back[2],3],[a[0],wi,2],[west.projectU,wi,3],[west.projectU,wo,0],[a[0],wo,3]
  ],[
    [l,h[2],0],[m,h[2],-1],[m,centre[2],2],[l,centre[2],-1],[l,b[2],3]
  ],[
    [m,h[2],0],[n,h[2],-1],[n,centre[2],2],[m,centre[2],-1]
  ],[
    [n,h[2],0],[r,h[2],-1],[r,centre[2],2],[n,centre[2],-1]
  ],[
    [r,d[2],0],[d[1],d[2],3],[e[0],e[2],0],[e[1],e[2],1],
    [e[1],eo,0],[east.projectU,eo,1],[east.projectU,ei,2],[e[1],ei,1],
    [e[1],rear[2],2],[r,rear[2],3],[r,centre[2],-1],[r,h[2],3]
  ]]
  const L=c.monoLeft,R=c.monoRight,C=c.crossRoof
  const [vl,vc,vr]=C.streetLip.map(q=>q[2])
  const [bl,bc,br]=C.rearLip.map(q=>q[2])
  // Separate wall and drip lines. The first and final upper roofs extend
  // a little way across the lower one. Use the surveyed front setbacks.
  const bands=[
    [[0,...L.U,...L.V],[0,L.extendedU,L.U[0],...L.extendedV],[1,C.U[0],l,bl,vl]],
    [[1,l,m,bc,vc]],[[1,m,n,bc,vc]],
    [[1,n,C.streetLip[1][1],bc,vc],[1,C.streetLip[1][1],r,bc,vr]],
    [[1,r,C.U[1],br,vr],[2,...R.U,...R.V],[2,R.U[1],R.extendedU,...R.extendedV]]
  ]
  const paint=Object.fromEntries(Object.entries(swatches).map(([key,value])=>[key,label(value)]))
  function profile(k,edges){
    const walls=[],trace=[]
    const centre=(edge,side=false)=>{
      const e=edges[edge],a=e.cx-x,b=e.cz-z
      return side?a*v-b*u:a*u+b*v
    }
    const record=(i,kind,name,course,o)=>{
      const e=edges[i]
      const metres=[e.x,e.z,e.u,e.v].map(v=>Math.round(v*10))
      assert(Number.isFinite(paint[name]))
      walls.push([...metres,[[1000,kind,paint[name],course]]])
      if(o){
        for(const [l,r] of o.windows)assert(Math.max(r+o.x,-l-o.x)<e.w*50,
          'Inconsistent opening '+[k,i,l,r,e.w])
        trace.push([i,[o]])
      }
    }
    const empty=()=>({x:0,y:0,windows:[]})
    const entry=(o,t,body,obscured)=>{
      const [a,d]=c.gableProfile.doorDU
      const w=(d-a)*.5
      o.door=[cm(t-w),cm(t+w),cm(c.thresholdY[k]),cm(c.gableProfile.doorLeafHeadY),
        cm(c.gableProfile.doorHeadY),body]
      if(obscured)o.inferred=true
      return o
    }
    const frame=(i,o)=>{
      const q=empty(),t=centre(i)
      function win([l,r],[a,d],post,rail){
        const bars=post==null?null:Array.isArray(post)?post.map(x=>cm(x-t)):cm(post-t)
        q.windows.push([cm(l-t),cm(r-t),cm(a),cm(d),cm(d),bars,rail==null?null:cm(rail)])
      }
      win(o.upperU,o.upperY,o.upperPostU,o.upperRailY)
      if(o.lowerU)win(o.lowerU,[c.thresholdY[k]+.12,o.lowerHeadY],o.lowerPostU)
      return q
    }
    if(k===0){
      record(0,'p','left',0,frame(0,c.left))
      record(2,'p','upperpanel',0,entry(empty(),c.endDoorU[0]-centre(2),paint.leftDoor,true))
    }else if(k===4){
      const link=frame(0,c.link)
      const lower=c.link.approximateLower
      link.link=[...lower.U.map(t=>cm(t-centre(0))),...lower.Y.map(cm),cm(lower.join),paint.creamB]
      record(0,'p','upperpanel',0,entry(link,c.endDoorU[1]-centre(0),paint.leftDoor,true))
      const end=frame(2,c.right)
      end.surround=[cm(c.right.upperU[0]-centre(2)-.123),cm(c.right.upperU[1]-centre(2)+.123),
        cm(c.thresholdY[k]+.105),cm(c.right.upperY[1]+.113),19]
      record(2,'p','right',0,end)
      for(const [i,w] of [[3,c.end.frontLower],[5,c.end.centreUpper],[7,c.end.rearUpper]]){
        const a=centre(i,true),q=empty()
        q.windows.push([cm(-w.V[1]-a),cm(-w.V[0]-a),cm(w.Y[0]),cm(w.Y[1]),cm(w.Y[1]),
          w.postV==null?null:cm(-w.postV-a),null])
        record(i,i===5?'b':'p',i===5?'sideBrick':'sideBoard',i===5?82:0,q)
      }
    }else{
      const panel=panels[k-1],g=c.gableProfile
      const [a,b]=g.upperY,[f,h]=g.lowerY
      const q={x:cm(panel.centreU-centre(0)),y:0,windows:[
        [...g.upperDU.map(cm),cm(a),cm(b),cm(b),null,cm(g.upperRailY)],
        [...g.lowerDU.map(cm),cm(f),cm(h),cm(h),cm(g.lowerPostDU),null]
      ],hood:[cm(g.hoodHalfWidth),cm(g.hoodFootY),cm(g.hoodLipV-g.planeV),paint.upperpanel]}
      entry(q,(g.doorDU[0]+g.doorDU[1])*.5,paint[panel.door],false)
      record(0,'s',panel.cladding,Math.round(g.course*1000),q)
    }
    return {trace,walls}
  }
  const keep=rings.map((ring,k)=>{
    const id=c.ids[k]
    const path=ring.flatMap(point)
    const edge=ring.map(q=>q[2])
    // Quantisation must round both sides of a shared edge at the same
    // points, even where only the next roof sets back from the street.
    const stops=[...new Set(bands.flat().filter(q=>q[0]===1).flatMap(q=>q.slice(3)))]
    const cross={base,planes,stops,bands:bands[k],span:k===0?[b[0],1]:k===4?[e[0],-1]:null,
      unseen:paint.sideBoard}
    return {id,before:c.stamps[k],path,edge,cross,sections:edges=>profile(k,edges)}
  })
  return {sheet:c.sheet,keep,drop:[]}
}
