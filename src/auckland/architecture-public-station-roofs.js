// Split the higher appliance hall from the lower office wing where
// the elevation survey resolves two different eave heights. Use the
// original footprint edges on both sides of the seam, including doors.
import {edges,fascia,roof} from './roofs.js'
import {field,plate,sill} from './architecture-public-foyer.js'
import {footing} from './architecture-recess.js'

const white=0xe0ded4,steel=0x676e73,dark=0x3d4243,iron=0x929899

// Clipped folded sheet over the individual wing. The partition is a
// common chord of the main hall and annexe. Only expose its upper wall.
function splitHall(b,m,p,lines,low,frontage){
  const north=m.id===3831229
  const [a,d,drip,top]=north?[4,9,4.611,5.098]:[8,11,4.811,5.113]
  const trim=north?p.trim:0x8b928f
  for(let high=0;high<=1;high++){
    const outer=high?lines.slice(a,d):lines.slice(d).concat(lines.slice(0,a))
    const start=outer[0],end=outer.at(-1)
    const chord=edges([[end.u,end.v],[start.x,start.z]])[0]
    const ring=outer.concat(chord)
    const wall=low+(high?drip:p.height)
    const peak=low+(high?top:p.height+.342)
    const h=roof(b,ring.map(e=>[e.x,e.z]),[],ring,wall,peak,2,iron,b.level<2)
    const plan=high?{...p,height:drip}:p
    for(const e of outer){
      const i=lines.indexOf(e)
      b.at(e.cx,low,e.cz,e.yaw,()=>frontage(b,m,plan,e,low,i,h))
      fascia(b,e,wall,h,p.body,trim,b.level<2,false,p.material,high?.264:.113)
    }
    if(high)fascia(b,chord,low+p.height-.187,h,p.body,trim,false,false,p.material)
  }
  return true
}

// The entrance at Laingholm sits to the left of the taller gable. Its
// name is applied to the masonry. Keep the panes above the opaque panels
// on the same rake as the eave. The surveyed wall is the collision plane.
function laingholmWing(b,p,e,low,h){
  const grade=(t,v)=>b.ground(e.cx+t*e.nz+v*e.nx,e.cz-t*e.nx+v*e.nz)-low
  const l=-e.w*.5,r=e.w*.5
  field(b,l,r,-1.075,p.height,0,p.body,b.level<2?'archBrick':'far')
  if(b.level>=2)return
  const start=grade(.219,.293)+.133
  field(b,-.449,r,-.563,p.height,.03,white)
  const pane=[-.421,.068,.966,2.411,r-.058]
  const height=x=>h(e.cx+x*e.nz,e.cz-x*e.nx)-low-.287
  for(let i=1;i<pane.length;i++){
    const x=pane[i-1],u=pane[i]
    const y=height(x),v=height(u),head=start+2.138
    const darkPane=0x667177
    b.face('metal',0x42494e,[x,head,.048],[u,head,.048],[u,v,.048],[x,y,.048])
    b.face('balustrade',darkPane,[x,head,.062],[u,head,.062],[u,v,.062],[x,y,.062])
    if(i<3){
      field(b,x,u,start,head,.047,0x38454d)
      plate(b,x,u,start+.036,head,.061,darkPane)
    }
    else{
      field(b,x,u,start-.17,start+.635,.064,0x738598)
      field(b,x,u,start+.636,head,.063,0xd4d7d1)
      sill(b,(x+u)*.5,start+.622,u-x,.064,.058,white,.093)
    }
    b.line(x,y,.093,u,v,.093,.074,.091,white)
    sill(b,(x+u)*.5,head,u-x,.112,.094,white,.095)
    sill(b,x,(y+start)*.5,.081,y-start,.074,white,.114)
  }
  sill(b,.764,start+1.061,.035,.437,.087,dark,.115)
  const x=-2.242,y=1.811
  b.label('LAINGHOLM',x,y+.178,.044,2.556,.347,dark,p.body,'vinyl')
  b.label('FIRE STATION',x,y-.237,.044,3.003,.324,dark,p.body,'vinyl')
  footing(b,grade,l,r)
}

function endGable(b,m,p,lines,low,frontage){
  const e=lines[4],laingholm=m.id===3710196
  const angle=Math.round(Math.atan2(-e.nx,e.nz)*720/Math.PI)
  const ring=lines.map(a=>[a.x,a.z])
  const x0=Math.min(...ring.map(a=>a[0])),z0=Math.min(...ring.map(a=>a[1]))
  const theta=angle*Math.PI/720
  const origin=(e.cx-x0)*Math.cos(theta)+(e.cz-z0)*Math.sin(theta)
  const [rise,pitch,x]=laingholm?[5.223,21,0]:[5.917,27,3.694]
  // Quarter-degree horizontal axes, pitch in %, lengths in decimetres.
  const data=[angle,-pitch,(rise-p.height)*10,-1500,1500,(origin+x)*10]
  const h=roof(b,ring,[],lines,low+p.height,low+rise,2,iron,b.level<2,'roof',data)
  for(const [i,a] of lines.entries()){
    b.at(a.cx,low,a.cz,a.yaw,()=>{
      if(laingholm&&i===2)laingholmWing(b,p,a,low,h)
      else frontage(b,m,p,a,low,i,h)
    })
    const pale=!laingholm&&i===4
    fascia(b,a,low+p.height,h,pale?white:p.body,steel,b.level<2,false,pale?'plaster':p.material,.282)
  }
  return true
}

export function stationEnvelope(b,m,p,lines,low,frontage){
  const {id}=m
  if(id===3831229&&lines.length===14||id===4183785&&lines.length===16)
    return splitHall(b,m,p,lines,low,frontage)
  if(id===3710196&&lines.length===6||id===3918104&&lines.length===18)
    return endGable(b,m,p,lines,low,frontage)
  return false
}
