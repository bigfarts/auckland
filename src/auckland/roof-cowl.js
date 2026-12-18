// Round cowls are fitted only where the native photo resolves the cover.
// The laser supplies each height, the optical survey the rim diameter.
import {V} from '../mesh.js'

export function roofCowl(b,q,diameter,height,weathered){
  // The distant worker emits its own compact ring on the packed roof.
  if(b.level===3)return
  const simple=b.level===2
  const {surface}=q
  const [x,y,z]=q.point(0,q.center,0)
  const r=diameter*.5
  const h=Math.max(height,q.b-y+.22)
  const low=Math.max(q.b+.021,y+h*.397)
  const top=y+h
  const rise=top-low
  const sides=simple?8:b.level===1?12:18
  const shade=weathered?0x64645c:0x9ca5a8
  const cap=weathered?0xaaa89c:0xbfc9cb
  const finish=simple?'paint':'metal'
  if(!simple&&q.curve<.078){
    const a=r*.871,seat=q.curve+.024
    b.face('paint',0x777f81,surface(-a,a,seat),surface(a,a,seat),surface(a,-a,seat),surface(-a,-a,seat))
  }
  const sections=[
    [.68,q.a-.09,shade,.26,0],
    [.68,low,shade,.59,0],
    [.96,low+.026*rise,0x353e42,.59,-.92],
    [1,low+.069*rise,shade,.76,0],
    [.988,low+.117*rise,cap,.85,.034],
    [.947,low+.495*rise,cap,.96,.265],
    [.813,low+.767*rise,cap,1,.628],
    [.52,low+.925*rise,cap,1,.889]
  ]
  if(simple)sections.splice(3,2)
  const ring=[]
  for(let k=0;k<sides;k++){
    const a=k*2*Math.PI/sides
    const c=Math.cos(a),s=-Math.sin(a)
    ring.push(sections.map(([width,level,,,up])=>{
      const radial=Math.sqrt(1-up*up)
      return [[x+c*r*width,level,z+s*r*width],V(c*radial,up,s*radial)]
    }))
  }
  for(let k=0;k<sides;k++){
    const prev=ring[k],next=ring[(k+1)%sides]
    const end=sections.length-1
    for(let j=1;j<=end;j++){
      const [,,paint,light]=sections[j],shadow=sections[j-1][3]
      const [a,na]=prev[j-1],[u,nu]=next[j-1],[v,nv]=next[j],[d,nd]=prev[j]
      b.face(j===2?'paint':finish,paint,a,u,v,d,null,[shadow,shadow,light,light],[na,nu,nv,nd])
    }
    b.face(finish,cap,prev[end][0],next[end][0],[x,top,z],null,null,null,
      [prev[end][1],next[end][1],V(0,1,0)])
  }
}
