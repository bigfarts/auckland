// An elevated L-shaped patio with an outside flight. Its long axis
// follows the canopy beam. The front and rear rooms can meet at either
// end, so only the exposed side and short return need closing.
import {shade} from '../mesh.js'

export function raisedPatio(b,deck,at,datum,railColour){
  const {bounds:[l,r,wall,side,edge],flight:[toe,crown,low,count],top,rail,colour}=deck
  const n=count-1,rise=(top-low)/count,run=(crown-toe)/n
  const origin=at(0,0,0),axis=at(1,0,0)
  const tx=axis[0]-origin[0],tz=axis[2]-origin[2]
  const dark=shade(colour,.61),rim=shade(colour,1.08)
  const near=b.level<2
  const flat=(a,d,x,z,y,tint)=>{
    b.face('paint',tint,at(a,x,y),at(d,x,y),at(d,z,y),at(a,z,y))
  }
  const surface=(x,z,a,d)=>{
    if(b.level){
      flat(a,d,x,z,top,colour)
      return
    }
    // Keep a single plane across the two connected runs. Colour
    // the joins without lifting or overlapping a second walking face.
    const m=Math.round((d-a)/.139)
    for(let i=0;i<m;i++){
      const u=a+(d-a)*i/m,v=a+(d-a)*(i+1)/m
      flat(u,v-.005,x,z,top,shade(colour,.953+.082*((i*13)%17)/16))
      flat(v-.005,v,x,z,top,dark)
    }
  }
  surface(wall,side,l,r)
  surface(side,edge,crown,r)
  const steps=[]
  for(let i=0;i<n;i++){
    const a=toe+run*i,d=a+run,y=low+rise*(i+1)
    flat(a,d,side,edge,y,colour)
    steps.push(d-toe,y+datum)
  }
  if(!near)return
  const route=(x,z,a,steps)=>{
    const [ox,,oz]=at(a,(x+z)*.5,0)
    ;(b.gardenSteps??=[]).push({x:ox,z:oz,tx,tz,half:(z-x)*.5,steps,elevated:true})
  }
  route(wall,side,l,[r-l,datum+top])
  route(side,edge,toe,[...steps,r-toe,datum+top])

  const ground=(x,z)=>{
    const [u,,v]=at(x,z,0)
    return b.ground(u,v)-datum
  }
  const bottom=Math.min(low,ground(r,edge),ground(crown,edge),ground(toe,side))-.18
  b.at(origin[0],datum,origin[2],Math.atan2(-tz,tx),()=>{
    const skirt=(a,d,z)=>{
      b.box((a+d)*.5,(top+bottom)*.5-.008,-z,d-a,top-bottom-.016,.066,dark)
      b.box((a+d)*.5,top-.066,-z-.019,d-a,.125,.082,colour)
      if(!b.level){
        for(let h=top-.2;h>bottom;h-=.126)
          b.box((a+d)*.5,h,-z-.035,d-a,.113,.035,colour,'paint',.712)
      }
      b.hit((a+d)*.5,-z,d-a,.08)
    }
    skirt(l,crown,side-.034)
    skirt(crown,r,edge-.034)
    // Close the cut behind the top tread and the side past the room.
    b.box(r-.029,(top+bottom)*.5,-(side+edge)*.5,.052,top-bottom-.01,edge-side,dark)
    b.hit(r-.029,-(side+edge)*.5,.066,edge-side)
    for(let i=0;i<=n;i++){
      const a=toe+run*i,y=low+rise*(i+1),width=edge-side
      const h=i?rise:Math.max(rise,y-ground(a,edge)+.08)
      b.box(a+.017,y-h*.5-.004,-(side+edge)*.5,.034,h+.004,width,dark)
      if(!b.level)b.box(a,y-.013,-(side+edge)*.5,.046,.025,width,rim)
      if(i<n)b.box(a+run*.5,(y+bottom)*.5,-edge+.036,run,y-bottom-.008,.068,colour)
    }
    b.hit((toe+crown)*.5,-edge+.03,crown-toe,.068)

    // Tops and lengths are signed. The light framing, spacing and
    // return to the last room are inferred where the scan is sparse.
    const guard=(a,z,yaw,length)=>{
      b.at(a,0,-z,yaw,()=>{
        const h=rail-top,m=Math.ceil(length/1.55)
        for(let i=0;i<=m;i++)b.box(i*length/m,top+h*.5,0,.073,h,.076,railColour)
        b.box(length*.5,rail-.025,0,length+.092,.05,.099,railColour)
        b.box(length*.5,top+.106,0,length,.056,.053,railColour)
        if(!b.level){
          const slots=Math.floor(length/.134)
          for(let i=1;i<slots;i++){
            if(Math.abs(i*m/slots-Math.round(i*m/slots))<.055)continue
            b.box(i*length/slots,top+h*.5+.033,0,.029,h-.14,.029,railColour)
          }
        }
      })
    }
    guard(crown+.048,edge-.044,0,r-crown-.101)
    guard(r-.053,side-.23,Math.PI*.5,edge-side+.14)
  })
}
