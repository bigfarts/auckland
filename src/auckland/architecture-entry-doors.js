// Joinery follows the existing measured doorstep. Widths, stops, raised
// panels, fanlights and door leaves are expressed in the entrance frame.
// Door studies include Auckland timber joinery and the BRANZ Renovate
// villa, bungalow and postwar examples.
import {shade} from '../mesh.js'
import {bead} from './architecture-panelling.js'
import {leadlights} from './architecture-victorian.js'
import {roomCoordinates} from './architecture-rooms.js'
import {finishedFace,enamel,oak,alloy} from './architecture-joinery-finish.js'
import {screenChoice,screenDoor} from './architecture-entry-screen.js'

const brass=0xbf9861,nickel=0xc2c0b6,iron=0x2c3030
const colour=[0x34504b,0x692f2e,0x264752,0x4c372f,0x232d31,0x436161,0x834632,0x31524a]
const stain=[0x946d45,0x805838,0xac7c4d,0x865640,0xb98f5f,0x78523a]
const steel=[0x34363a,0x3c3e3b,0x2f3131,0x424948,0x526066]

function skin(b,l,r,a,c,z,tint){
  if(r<=l||c<=a)return
  b.face('paint',tint,[l,a,z],[r,a,z],[r,c,z],[l,c,z])
}

function privacy(b,l,r,a,c,z,tint,profile){
  if(r<=l||c<=a)return
  const start=b.batches.get('housePane')?.u.length||0
  b.face('housePane',tint,[l,a,z],[r,a,z],[r,c,z],[l,c,z],[0,0,1,0,1,1,0,1])
  roomCoordinates(b,start,profile,{x:0,y:1.47,obscure:true})
}

// Bevels are four actual planes, including the shadow below the top rail.
// Leave a fine dark bead just outside the tongue of a raised field.
function field(b,l,r,a,c,z,tint,raised=true,finish=enamel,salt=0){
  const front=z+(raised?.027:.006),back=z+(raised?.006:.026)
  const margin=Math.min(.033,(r-l)*.22,(c-a)*.22)
  skin(b,l-.007,r+.007,a-.007,c+.007,z+.003,shade(tint,.581))
  const q=[[l,a,back],[r,a,back],[r,c,back],[l,c,back]]
  l+=margin;r-=margin;a+=margin;c-=margin
  const face=[[l,a,front],[r,a,front],[r,c,front],[l,c,front]]
  finishedFace(b,l,r,a,c,front,tint,finish,salt)
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    b.face('paint',tint,q[i],q[j],face[j],face[i],null,[.737,.737,.961,.961])
  }
}

function mortice(b,x,z,finish,style,detail){
  if(!detail){
    skin(b,x-.032,x+.032,.893,1.12,z+.034,finish)
    return
  }
  if(style===3){
    // Straight stainless or powder-coated pull with two stand-offs, a
    // separate escutcheon and a cylinder above the lower fixing.
    const bar=.463+Math.abs(x)*.641
    for(const h of [.866,.866+bar])b.box(x,h,z+.039,.029,.039,.071,finish,'metal')
    b.box(x,.866+bar*.5,z+.076,.029,bar+.117,.033,finish,'metal')
    const u=x+Math.sign(x)*.061
    bead(b,u-.021,u+.021,.958,1.083,z,z+.016,iron)
    skin(b,u-.009,u+.009,1.038,1.068,z+.018,nickel)
    return
  }
  bead(b,x-.028,x+.028,.904,1.108,z,z+.012,finish)
  skin(b,x-.003,x+.003,.932,.961,z+.014,iron)
  b.pipe([x,1.047,z+.009],[x,1.047,z+.063],.015,finish,'metal',style?.022:.034,6,false)
  if(style===1)b.box(x-Math.sign(x)*.059,1.047,z+.062,.149,.023,.024,finish,'metal')
  else if(style===2){
    b.box(x,1.039,z+.063,.043,.066,.038,finish,'metal')
    b.box(x,.958,z+.056,.019,.187,.026,finish,'metal')
    b.box(x,.871,z+.028,.036,.035,.06,finish,'metal')
  }else b.pipe([x,1.047,z+.057],[x,1.047,z+.083],.036,finish,'metal',.02,7)
}

function leaves(b,p,h,body,style,detail,z,finish){
  const modern=p.modern
  const key=p.salt
  const trim=shade(body,.736)
  const clear=modern?0x9bada5:0x9baca1
  const tall=h>1.931
  if(modern&&style===1){
    // Vertical tongue and groove with a recessed stile at either side.
    const n=key%2?9:7
    const depth=.75/n
    for(let i=0;i<n;i++){
      const l=-.375+depth*i
      const tint=shade(body,.933+.026*((key+i*3)%6))
      if(detail)finishedFace(b,l,l+depth,.101,h-.099,z+.004,tint,finish,key)
      else skin(b,l,l+depth,.101,h-.099,z+.004,tint)
      skin(b,l,l+.006,.101,h-.099,z+.008,trim)
      if(detail)b.face('paint',body,[l+.006,.101,z+.009],[l+.01,.101,z+.015],
        [l+.01,h-.099,z+.015],[l+.006,h-.099,z+.009])
    }
    skin(b,.37,.377,.101,h-.099,z+.009,trim)
    return
  }
  if(modern&&style!==3){
    const divisions=style===2?5:7
    const pitch=h/divisions
    const light=style===2
    for(let i=1;i<divisions;i++){
      const v=pitch*i
      skin(b,-.457,.457,v-.008,v+.004,z+.006,trim)
      if(detail)skin(b,-.457,.457,v+.004,v+.009,z+.009,shade(body,1.184))
      if(light&&i>1){
        skin(b,-.36,.266,v-.119,v+.071,z+.016,iron)
        privacy(b,-.346,.252,v-.105,v+.059,z+.018,clear,p)
      }
    }
    if(!light){
      skin(b,-.334,-.166,.383,h-.168,z+.011,iron)
      privacy(b,-.319,-.181,.397,h-.182,z+.016,clear,p)
    }
    return
  }
  if(modern){
    // A timber surround to a tall, clear opening with three stack lights.
    const c=h-.126
    skin(b,-.356,.212,.161,c,z+.014,iron)
    privacy(b,-.339,.195,.178,c-.017,z+.016,clear,p)
    const n=key%3===0?1:3
    for(let i=1;i<n;i++){
      const y=.181+(c-.2)*i/n
      bead(b,-.351,.21,y-.023,y+.023,z+.012,z+.034,body)
    }
    return
  }
  const low=style===0?h*.68:style===1?h*.6:style===2?h*.512:h*.547
  const c=h-.129
  const n=style===1?3:style===2?2:1
  const rib=(l,r,a,c)=>{
    if(detail)field(b,l,r,a,c,z,body,key%7!==2,finish,key)
    else skin(b,l,r,a,c,z+.006,trim)
  }
  if(n===1&&style!==0&&tall){
    rib(-.347,.347,.141,low*.518)
    rib(-.347,.347,low*.518+.078,low-.131)
  }else for(let i=0;i<n;i++){
    const pitch=.744/n
    rib(-.372+i*pitch+.027,-.372+(i+1)*pitch-.027,.153,low-.114)
  }
  const dark=shade(body,.474)
  skin(b,-.354,.354,low-.026,c+.018,z+.01,dark)
  privacy(b,-.334,.334,low-.007,c,z+.014,clear,p)
  if(style===2&&detail){
    const lead=0x374044
    for(const t of [-.266,.266])skin(b,t-.006,t+.006,low-.011,c,z+.02,lead)
    for(const a of [low+.078,c-.081]){
      skin(b,-.334,.334,a-.006,a+.006,z+.02,lead)
      for(const t of [-.3,.3]){
        const v=a<low+.079?a-.043:a+.039
        skin(b,t-.028,t+.028,v-.036,v+.036,z+.021,key%5===1?0x435f69:0x773b2c)
      }
    }
  }else if(style!==3){
    const columns=style===0?3:2
    for(let i=1;i<columns;i++){
      const x=-.334+i*.668/columns
      bead(b,x-.018,x+.018,low-.014,c+.008,z+.012,z+.042,body)
    }
    if(style===0||key%2){
      const y=(low+c)*.5
      bead(b,-.352,.352,y-.018,y+.018,z+.012,z+.043,body)
    }
  }else if(detail&&key%3===2){
    const v=low-.074
    bead(b,-.121,.121,v-.026,v+.026,z+.006,z+.021,brass)
    skin(b,-.092,.092,v-.011,v+.014,z+.023,iron)
  }
}

// Side-lights are positioned behind the closing stops and share the
// privacy glass, colour and occupancy of the central leaf.
function surround(b,p,h,tone,frame,detail){
  const front=.171
  for(const sign of [-1,1]){
    const x=.576*sign
    const low=p.salt%3===1?.163:.571
    skin(b,x-.081,x+.081,low-.016,h-.056,.146,iron)
    privacy(b,x-.073,x+.073,low,h-.068,.151,0x9eaea6,p)
    if(low>.24&&detail)field(b,x-.073,x+.073,.136,low-.097,.149,frame)
    if(p.salt%3===1)for(const y of [.356,.527,h-.228,h-.407])
      bead(b,x-.082,x+.082,y-.014,y+.014,.151,front,frame)
    bead(b,x+sign*.088-.026,x+sign*.088+.026,.019,h+.069,.128,.209,frame)
  }
  const top=2.528
  skin(b,-.634,.634,h+.064,top,.138,iron)
  privacy(b,-.616,.616,h+.078,top-.016,.149,0x9baaa4,p)
  if(p.salt%3!==1){
    for(let i=-1;i<=1;i++){
      const x=i*(p.bungalow?.313:.276)
      skin(b,x-.009,x+.009,h+.079,top-.015,.161,tone)
      if(detail&&p.salt%2===0){
        const y=(h+.076+top)*.5
        const tint=i?0x657a77:0x946540
        b.face('paint',tint,[x-.072,y,.167],[x,y-.122,.167],[x+.072,y,.167],[x,y+.122,.167])
      }
    }
  }
  for(const v of [h+.039,2.553])bead(b,-.68,.68,v-.028,v+.028,.119,.181,frame)
}

function original(b,p,tone,h){
  // The matching leadwork is shared with heritage façades.
  for(const sign of [-1,1]){
    const light=.585*sign,u=.205*sign
    privacy(b,light-.069,light+.069,.495,2.085,.162,0xbfcab9,p)
    for(const v of [.5,1.48]){
      skin(b,u-.177,u+.177,v-.395,v+.395,.189,shade(tone,1.272))
      if(v>1)privacy(b,u-.143,u+.143,v-.357,v+.357,.204,0x869894,p)
      else skin(b,u-.143,u+.143,v-.357,v+.357,.204,tone)
    }
    bead(b,light+sign*.086-.037,light+sign*.086+.037,.005,h+.412,.123,.211,p.trim)
  }
  privacy(b,-.61,.61,2.222,2.497,.145,0x9ba89e,p)
  leadlights(b,p,0,0,0)
}

// The closing stop is proud of the leaf. Fold the outer jamb, the
// narrow stop face and the weather seal through both head mitres.
function doorStop(b,h,frame,half){
  const section=(w,top,z)=>[[-w,0,z],[-w,h+top,z],[w,h+top,z],[w,0,z]]
  const fold=(a,c,col,outer,inner)=>{
    for(let i=0;i<3;i++)b.face('paint',col,a[i],c[i],c[i+1],a[i+1],null,
      [outer,inner,inner,outer])
  }
  const rim=section(half+.023,.026,.182),face=section(half+.008,.009,.19)
  fold(section(half+.030,.031,.116),rim,frame,.483,.892)
  fold(rim,face,frame,.873,.972)
  fold(face,section(half-.002,-.002,.165),iron,.864,.421)
}

export function entryDoor(b,p,x,y,z,h,tall,detail,choice,revealTrim,leafTone,span){
  const key=p.salt
  const style=(key>>2)%4
  const classic=tall&&p.period==='villa'&&key%7<3
  const timber=stain[(key>>4)%stain.length]
  const finish=p.modern?key%5?nickel:iron:p.old&&key%4?brass:nickel
  const modern=p.modern&&(style===1||key%7===2)
  // A traced stop can be visible where the leaf is entirely shaded.
  // Use a neutral painted estimate there, with no inferred glazing.
  const obscured=revealTrim!=null
  // A narrow surveyed recess still needs a stop, seal and a mortice
  // clear of its outer edge. Move the hardware with the leaf edge.
  const half=obscured&&span?Math.min(.471,span*.5-.046):.471
  const body=obscured?leafTone??0x393b3b:classic?choice:modern?timber:p.modern?steel[key%steel.length]:
    p.eraStyle==='country'||p.eraStyle==='ranch'&&key%3?p.stain:
    key%4===0?timber:key%5===0?p.trim:colour[(key>>3)%colour.length]
  const post=revealTrim??(p.modern?p.frame:p.trim)
  const surface=obscured?enamel:body===timber||body===p.stain?oak:p.modern?alloy:enamel
  b.at(x,y,z,0,()=>{
    const w=tall?.728:.558
    const c=tall?2.611:h+.062
    // A recessed single leaf sits inside a smaller wall cut. The
    // lining and threshold already enclose all four outside edges.
    if(z<0&&!tall) b.face('paint',post,[-w,0,.116],[w,0,.116],[w,c,.116],[-w,c,.116],
      null,[.69,.69,.973,.973])
    else bead(b,-w,w,0,c,-.074,.116,post)
    if(detail)doorStop(b,h,post,half)
    else skin(b,-half-.026,half+.026,.003,h+.021,.12,iron)
    if(detail)finishedFace(b,-half,half,.017,h,.166,body,surface,key)
    else skin(b,-half,half,.017,h,.166,body)
    if(!obscured&&classic)original(b,p,body,h)
    else if(!obscured){
      if(tall)surround(b,p,h,body,post,detail)
      leaves(b,p,h,body,style,detail,.166,surface)
    }
    if(detail){
      bead(b,-half+.003,half-.003,.015,.059,.166,.191,shade(body,.74))
      if(key%3===1)skin(b,-half+.021,half-.021,.053,.061,.194,nickel)
    }
    const x=half-(p.modern?.129:.075)
    mortice(b,x,classic?.225:.173,finish,p.modern?3:p.old?key%3:1,detail)
    if(!obscured&&!tall&&h>1.818&&screenChoice(p))screenDoor(b,p,h,detail)
  })
}
