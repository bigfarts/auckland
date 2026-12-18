// Open strokes on the painted concrete, with a little depth to cast
// the oblique afternoon shadows visible along the gold Art Deco type.
const gold=0xc89e59
const letter={
 A:[[0,0,.5,1,1,0],[.214,.417,.786,.417]],
 E:[[1,1,0,1,0,0,1,0],[0,.51,.834,.51]],
 I:[[.5,0,.5,1]],
 L:[[0,1,0,0,1,0]],
 M:[[0,0,0,1,.5,.398,1,1,1,0]],
 N:[[0,0,0,1,1,0,1,1]],
 P:[[0,0,0,1,.72,1,.89,.923,1,.774,1,.639,.91,.51,.77,.442,0,.442]],
 T:[[0,1,1,1],[.5,1,.5,0]]
}
const widths={C:1.23,I:.141,N:1.091,E:.917,M:1.204,A:1.076,P:.974,O:1.21,T:.983,L:.846}
for(const name of ['C','O']){
  const start=name==='C'?.612:0
  letter[name]=[Array.from({length:19},(_,i)=>{
    const t=start+(Math.PI*2-2*start)*i/18
    return [.5+.5*Math.cos(t),.5+.5*Math.sin(t)]
  }).flat()]
}
export function inscription(b,text,x,y,z,w,h){
  if(b.level>1)return
  const letters=Array.from(text),gap=.234
  const k=w/(letters.reduce((sum,ch)=>sum+widths[ch],0)+(text.length-1)*gap)
  let a=x-w*.5
  for(const ch of letters){
    const d=k*widths[ch]
    for(const line of letter[ch]){
      for(let i=2;i<line.length;i+=2){
        const X=a+d*line[i-2],Y=y+h*(line[i-1]-.5)
        const U=a+d*line[i],V=y+h*(line[i+1]-.5)
        const r=.054*h
        if(!b.level)b.beam(X,Y,U,V,z+.032,r*2,.064,gold,'metal')
        else{
          const f=r/Math.hypot(U-X,V-Y),dx=(V-Y)*f,dy=(X-U)*f
          b.face('metal',gold,[X+dx,Y+dy,z+.06],[U+dx,V+dy,z+.06],[U-dx,V-dy,z+.06],[X-dx,Y-dy,z+.06])
        }
      }
    }
    a+=d+gap*k
  }
}
