// Cedar cladding wraps the split gables, rigging deck and the broad
// curved apron. Use the same metre-scale grain as the public boardwalk.
export const cladding=0x716d67,fade=0x817c79,lintel=0x5b5148,trim=0xc8c4b7
export function siding(b,x,z,p,q,low,high,col=cladding,start=0){
  const end=start+Math.hypot(x-p,z-q)
  b.face('lookoutDeck',col,[x,low,z],[p,low,q],[p,high,q],[x,high,z],
    [start,low,end,low,end,high,start,high],[.766,.77,.976,.976])
  return end
}
export function railPanel(b,x,z,p,q,low,high,start=0){
  const end=siding(b,x,z,p,q,low,high,fade,start)
  const cap=high+.093
  b.line(x,high,z,p,high,q,.045,.094,lintel)
  if(b.level===2)return end
  b.line(x,cap,z,p,cap,q,.047,.081,0xa1a19a,'lookoutRail')
  const n=Math.ceil((end-start)/1.472)
  for(let j=0;j<n;j++){
    const f=j/n
    b.box(x+f*(p-x),high+.041,z+f*(q-z),.038,.082,.049,lintel)
  }
  return end
}

export function pane(b,x,y,w,h,n=1,transom=0){
  b.box(x,y,0,w+.109,h+.126,.092,lintel)
  b.box(x,y,.049,w+.076,h+.079,.064,trim)
  b.box(x,y,.085,w,h,.015,0xbcc2bc,'glass')
  if(b.level===2)return
  for(let j=1;j<n;j++)b.box(x+w*(j/n-.5),y,.108,.063,h+.061,.068,trim)
  if(transom)b.box(x,y+transom,.116,w+.126,.044,.054,trim)
  if(!b.level){
    b.box(x,y-h*.5-.045,.092,w+.126,.048,.114,0xafada3)
    for(const v of [-1,1])b.box(x+v*(w*.5+.013),y,.088,.025,h,.042,trim)
  }
}

export function portlight(b,x,y){
  const n=b.level?12:24
  b.pipe([x,y,.001],[x,y,.082],.407,0xd8d7ca,'lookoutRail',.41,n,false)
  // Keep the glass normals planar and bevel the retaining ring
  // separately. Reusing the cylinder normals distorts the reflection.
  b.at(x,y,0,0,()=>{
    b.disc(0,.082,0,.41,0xd8d7ca,'lookoutRail',n)
    b.disc(0,.088,0,.357,0x262320,'paint',n)
    b.disc(0,.093,0,.328,0x797974,'glass',n)
  },Math.PI*.5)
  if(!b.level)for(let i=0;i<8;i++){
    const a=i*Math.PI*.25
    b.box(x+.383*Math.cos(a),y+.383*Math.sin(a),.088,.014,.014,.018,0x625850)
  }
}

// Render club identification in place of event-dependent sponsor art.
export function board(b,x,y,w,h,ocean=false){
  const c=ocean?0x314d69:0xeae9df
  b.box(x,y,.059,w,h,.062,c)
  if(b.level===2)return
  b.box(x,y-h*.37,.102,w-.027,h*.251,.019,0x315a77)
  const cx=x+.285*w,scale=h*.537
  const face=(a,d,e,col)=>b.face('paint',col,...[a,d,e].map(([u,v])=>[cx+u*scale,y+v*scale,.116]))
  face([-.074,-.29],[.339,-.29],[-.074,.691],ocean?0xfff7e4:0x51789c)
  face([-.395,-.29],[-.137,-.29],[-.137,.424],0xb4553f)
  b.label('KOHIMARAMA',x-w*.196,y+.238*h,.139,w*.52,h*.207,ocean?0xf9f8f1:0x235072,null,'shopfront')
  b.label('YACHT CLUB',x-w*.194,y-.023*h,.139,w*.493,h*.177,ocean?0xf9f8f1:0x265477,null,'shopfront')
}
