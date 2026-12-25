// The laser fixes the height and the optical survey the rim diameter and
// finish class. The taper, rolled hem and flashing are inferred. A round
// return in a nadir photograph does not establish that the fan is exposed.
import {V} from '../mesh.js'

function apron(b,q,r,seat){
  // Keep the flashing inside the tested support square. Bend it up at
  // the collar and lose the inner edge under the duct on every pitch.
  const ring=(a,y)=>[q.surface(-a,a,y),q.surface(a,a,y),q.surface(a,-a,y),q.surface(-a,-a,y)]
  const lip=ring(.929*r,seat),fold=ring(.886*r,seat+.017),foot=ring(.345*r,seat+.022)
  for(let k=0;k<4;k++){
    const j=(k+1)%4
    b.face('paint',0x515652,lip[k],lip[j],fold[j],fold[k],null,[.39,.39,.81,.81])
    b.face('paint',0x878b87,fold[k],fold[j],foot[j],foot[k],null,[.86,.86,.13,.13])
  }
  if(b.level!==0)return
  // Sealing washers with a slightly raised centre, kept on the sloped
  // sheet. The head is deliberately a few millimetres above the flange.
  for(const u of [-r*.759,r*.759])for(const v of [-r*.759,r*.759]){
    const head=q.surface(u,v,seat+.031)
    const edge=[]
    for(let k=0;k<6;k++){
      const a=k*Math.PI/3
      edge.push(q.surface(u+.017*Math.cos(a),v-.017*Math.sin(a),seat+.019))
    }
    for(let k=0;k<6;k++)b.face('paint',0x9b9b8f,edge[k],edge[(k+1)%6],head,null,null,[.23,.23,.91])
  }
}

export function roofCowl(b,q,diameter,height,weathered){
  // The distant worker emits its own compact ring on the packed roof.
  if(b.level===3)return
  const simple=b.level===2,close=b.level===0
  const [x,y,z]=q.point(0,q.center,0)
  const r=diameter*.5,h=Math.max(height,q.b-y+.22)
  const low=Math.max(q.b+.117,y+h*.397)
  const top=y+h,rise=top-low
  const sides=simple?8:close?24:12
  const zinc=weathered?0x777365:0x899292
  const cap=weathered?0xaaa897:0xb7c1c2
  const metal=simple?'paint':'metal'
  const seat=q.curve+.006
  const flat=!simple&&q.curve<.037
  if(flat)apron(b,q,r,seat)

  // The angular variation follows each runoff trace from the crown to
  // the lip. Vary the strength more on the optically weathered covers.
  const phase=x*.798+z*.523
  const columns=[]
  for(let k=0;k<sides;k++){
    const a=k*2*Math.PI/sides
    const c=Math.cos(a),s=-Math.sin(a)
    const streak=(1+Math.sin(a*5+phase))*(1+Math.sin(a*3-phase))*.25
    const wave=.024*Math.sin(7*a+phase)+.012*Math.sin(11*a-phase)
    columns.push({c,s,wave,patina:1-streak*(weathered?.34:.167)})
  }
  const ring=(width,level,up=0)=>{
    const radial=Math.sqrt(1-up*up)
    return columns.map(({c,s,wave,patina})=>({
      p:[x+c*r*width,level,z+s*r*width],
      n:V((c-wave*s)*radial,up,(s+wave*c)*radial).normalize(),patina
    }))
  }
  let prev=ring(.635,q.a-.086)
  function band(width,level,material,colour,base,edge,up){
    const next=ring(width,level,up)
    for(let k=0;k<sides;k++){
      const j=(k+1)%sides
      const a=prev[k],u=prev[j],v=next[j],d=next[k]
      b.face(material,colour,a.p,u.p,v.p,d.p,null,
        [base*a.patina,base*u.patina,edge*v.patina,edge*d.patina],
        up==null?null:[a.n,u.n,v.n,d.n])
    }
    prev=next
  }
  // Keep the raised collar clear of the high side of both the boot
  // and a pitched roof. Darken the duct again under the cap return.
  if(flat)band(.564,q.b+seat+.047,'paint',0x525957,.21,.69)
  if(close&&flat&&low>q.b+seat+.145){
    // Rolled joint above the flashing on the taller ducts.
    band(.594,q.b+seat+.068,metal,zinc,.48,.82)
    band(.591,q.b+seat+.081,metal,zinc,.82,.89)
  }
  if(!simple)band(.564,low-.021,metal,zinc,flat?.56:.24,.44,0)
  band(.58,low,'paint',simple?zinc:0x383d3c,simple?.27:.5,.43,0)
  band(.633,low+.126*rise,'paint',0x2a2e2e,.54,.32,0)
  band(simple?1:.981,low+.141*rise,'paint',0x424944,.32,.84)
  if(!simple){
    band(1,low+.183*rise,metal,zinc,.68,1)
    band(.978,low+.223*rise,'paint',zinc,.78,.41)
  }
  if(close){
    // The spun skirt has a narrow bead below the pressed crown. Avoid
    // driving a single specular highlight all the way down the housing.
    band(.96,low+.409*rise,'paint',cap,.53,.83,.067)
    band(.976,low+.431*rise,metal,zinc,.66,.92)
    band(.968,low+.464*rise,metal,cap,.83,.98)
  }
  band(.953,low+.512*rise,metal,cap,.78,.954,.223)
  band(close?.812:.688,low+(close?.774:.87)*rise,metal,cap,.954,.992,close?.594:.811)
  if(close){
    band(.619,low+.914*rise,metal,cap,.992,.97,.877)
    band(.337,low+.983*rise,metal,cap,.97,.94,.97)
  }
  const up=V(0,1,0)
  for(let k=0;k<sides;k++){
    const a=prev[k],u=prev[(k+1)%sides]
    b.face(metal,cap,a.p,u.p,[x,top,z],null,null,[a.patina,u.patina,.93],[a.n,u.n,up])
  }
}
