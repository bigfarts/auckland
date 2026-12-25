// Wall sections of the port sheds. The service doors, cladding changes,
// glazing bands and sign are visible in the builder's photographs.
// Use closed shutters, retaining the registered footprint and yard.
import {word} from './architecture-frame.js'
import {footing,recess} from './architecture-recess.js'

const dark=0x3b4145,flash=0x777e7e,metal=0x9ea4a3,pale=0xc5c7c3,blue=0x215187
const sides=[-1,1]
function panel(b,l,r,y,h,d,c,id='paint',dim=.78){
  if(r>l&&h>y)b.face(id,c,[l,y,d],[r,y,d],[r,h,d],[l,h,d],
    [l,y,r,y,r,h,l,h],[dim,dim,.98,.98])
}

// One local frame per elevation, with the outer surface at depth zero.
// UVs and the foot shadow track the real height at both ends of the
// sheet even on a skewed valley or a triangular clerestory return.
function along(b,plan,x,z,u,v,draw){
  const [a,d,t]=plan.axis,c=Math.cos(t),s=Math.sin(t)
  const X=a+x*c-z*s,Z=d+x*s+z*c
  const yaw=-t-Math.atan2(v-z,u-x),nx=Math.sin(yaw),nz=Math.cos(yaw)
  const grade=(x,z)=>b.ground(X+nz*x+nx*z,Z-nx*x+nz*z)
  b.at(X,0,Z,yaw,()=>draw(Math.hypot(u-x,v-z),grade))
}

export function shopPanels(b,f,plan){
  const {twin,tall,rear,west,end,lean,long}=plan
  return (q,x,z,u,v,a,c,h,k)=>{
    const colour=q===twin?0x929496:q===tall||q===rear?0x9c9994:q===west?0xb3b6b6:
      q===long?0xafa69a:q===end||q===lean?0xb4ab9c:q.skin??0x979b99
    const face=(q===tall||q===rear)&&x===q.right&&u===x
    const forward=(q===end||q===lean)&&z===q.end&&v===z
    const cut=face?16.06:forward?q===end?11.92:6.43:0
    a=Math.max(cut,a);c=Math.max(cut,c)
    const start=h-a<.0001,finish=k-c<.0001
    if(f.far){
      if(start)f.face(colour,[x,h,z],[u,c,v],[u,k,v],null,25)
      else if(finish)f.face(colour,[x,a,z],[u,k,v],[x,h,z],null,25)
      else f.face(colour,[x,a,z],[u,c,v],[u,k,v],[x,h,z],25)
      return
    }
    along(b,plan,x,z,u,v,(w,grade)=>{
      const p=[0,a,0],r=[w,c,0],t=[w,k,0],l=[0,h,0]
      const pts=start?[l,r,t]:finish?[p,r,l]:[p,r,t,l]
      const offset=x===u?Math.sign(v-z)*z:Math.sign(u-x)*x
      const uv=pts.flatMap(([x,y])=>[offset+x,y])
      const ao=pts.map(([,y])=>Math.min(.994,.488+(y-2.2)*.064))
      b.face('batten',colour,pts[0],pts[1],pts[2],pts[3],uv,ao)
      if(w<.181||Math.min(h,k)<Math.max(a,c)+.31)return
      // Shadow under the eave, folded return and an outward lip to
      // catch the sky. Keep the flashing below the measured roof skin.
      b.face('paint',dark,[0,h-.262,.008],[w,k-.262,.008],[w,k,.008],[0,h,.008])
      if(b.level<2)b.line(0,h-.081,.039,w,k-.081,.039,.134,.186,flash)
      if(Math.max(a,c)>3.3)return
      const primary=q===twin&&(z===twin.end&&v===z||x===twin.right&&u===x)
      const entry=q===twin&&z===twin.end&&v===z&&Math.min(x,u)<70
      const toe=entry?3.11:Math.min(4.5,Math.max(grade(0,0),grade(w,0))+.926)
      panel(b,0,w,2.24,toe,.007,0x8c8a82,'plaster',.426)
      if(!entry)panel(b,0,w,toe-.039,toe+.053,.025,dark)
      const split=q===twin?7.125:q===west?8.12:q===long?5.972:6.16
      if(Math.min(h,k)>split+.381){
        const cap=primary?split+.986:split
        panel(b,0,w,split-.073,cap,.018,primary?blue:flash,primary?'batten':'paint')
        panel(b,0,w,cap,cap+.063,.031,dark)
      }
      if(!b.level)footing(b,grade,0,w,0,.261,.482)
      if(w<1.194||b.level===2)return
      const cap=Math.min(h,k)-.286
      const step=Math.ceil(w/5.67)
      for(let j=1;j<=step;j++){
        const i=Math.min(w-.073,w*j/step),end=h+(k-h)*i/w-.145
        const low=entry?7.13:toe
        panel(b,i-.052,i+.04,low,end,.026,0x515857)
        panel(b,i+.04,i+.063,low,end,.029,pale)
        if(!b.level&&j===step&&w>3.5&&!entry){
          b.box(i,(end+low)/2,.041,.103,end-low,.113,flash)
          recess(b,{left:0,right:w,base:toe,head:cap,z:.025},i,(low+cap)/2,.111,cap-low,.136,.41)
        }
      }
    })
  }
}

// Roll-up leaves are set behind the face, with a real head, reveals
// and steel channels on the jambs. No equipment enters the through lane.
export function shutter(b,plan,x,z,u,v,top,doors,offset){
  along(b,plan,x,z,u,v,(w,grade)=>{
    const pitch=w/doors
    for(let j=0;j<doors;j++){
      const mid=(j+.5)*pitch,l=j*pitch+offset,r=(j+1)*pitch-offset
      const low=grade(mid,0)-.031,h=top-.395,d=-.253
      // Rotate the folded profile across the horizontal shutter slats.
      const v=(h-2.25)*.135/.178
      b.face('batten',top>14?0x74797b:0x989993,[l,2.25,d],[r,2.25,d],[r,h,d],[l,h,d],
        [v,l,v,r,0,r,0,l],[.786,.786,.664,.664])
      panel(b,j*pitch,l,2.24,top,0,0x989894,'batten',.518)
      panel(b,r,(j+1)*pitch,2.24,top,0,0x989894,'batten',.518)
      panel(b,l,r,h,top,0,flash)
      b.face('metal',dark,[l,h,d],[r,h,d],[r,h,0],[l,h,0])
      for(const s of sides){
        const p=s<0?l:r
        if(b.level>1)panel(b,p-.082,p+.082,2.34,h,.069,metal)
        else b.box(p+s*.047,(h+2.34)/2,-.096,.133,h-2.34,.366,metal,'metal',.538)
        if(b.level>1)continue
        panel(b,p-.045,p+.045,low+.076,low+1.072,.104,0xc2a04c)
        for(const y of [.37,.69])panel(b,p-.044,p+.044,low+y,low+y+.126,.116,dark)
      }
      if(b.level>1)continue
      b.box(mid,h+.119,.064,r-l+.415,.261,.262,0x555859)
      const n=Math.floor((h-low)/.178)
      for(let i=0;i<n;i++){
        const y=h-(i+.42)*(h-low)/n
        panel(b,l,r,y-.029,y,d+.012,top>14?0x32373b:0x5f6264)
      }
      if(!b.level){
        recess(b,{left:l,right:r,base:low,head:h,z:d+.026},mid,h,r-l,.027,.944,.736)
        footing(b,grade,j*pitch,(j+1)*pitch)
      }
    }
  })
}

export function door(f,x,z,nx,nz,base){
  const dark=0x42494a,zinc=0x9fa39f
  const p=(u,h,d)=>[x+nz*u+nx*d,base+h,z-nx*u+nz*d]
  const leaf=(w,a,h,d,tone)=>f.face(tone,p(-w,a,d),p(w,a,d),p(w,h,d),p(-w,h,d),25)
  leaf(.611,0,2.281,.069,dark)
  leaf(.533,.04,2.17,.082,0x878f8c)
  if(f.far)return
  leaf(.38,1.066,1.946,.094,dark)
  f.glass(0x405565,25,1,1,p(-.334,1.12,.105),p(.334,1.12,.105),
    p(.334,1.885,.105),p(-.334,1.885,.105),19)
  f.line(p(-.629,2.233,.128),p(.629,2.233,.128),.107,zinc,.186)
  for(const n of sides)f.line(p(n*.584,0,.093),p(n*.584,2.219,.093),.065,zinc,.117)
  if(!f.coarse)f.line(p(.418,.93,.155),p(.418,1.119,.155),.052,dark)
}

export function windows(f,x,z,u,v,y,h,count){
  const width=Math.hypot(u-x,v-z)
  const nx=(z-v)/width,nz=(u-x)/width
  const p=(t,y,d=.091)=>[x+nz*t+nx*d,y,z-nx*t+nz*d]
  f.face(dark,p(0,y-.13),p(width,y-.13),p(width,h+.1),p(0,h+.1))
  f.glass(0x425357,f.far?1:25,count,1,p(.09,y,.102),p(width-.09,y,.102),
    p(width-.09,h,.102),p(.09,h,.102),97)
  if(f.far)return
  for(const a of [y-.069,h+.045])f.line(p(0,a),p(width,a),.104,dark,.216)
  for(let i=0;i<=count;i++){
    const j=.071+(width-.142)*i/count
    f.strip(p(j,y,.126),p(j,h,.126),.072,dark,[nx,0,nz])
  }
}

export function shopElevations(b,f,plan){
  const {twin,west,tall,lean,end}=plan
  const x=tall.right,a=8.22,d=tall.end
  const leaf=(l,r,z,v,h,n,w)=>{
    if(!f.far)shutter(b,plan,l,z,r,v,h,n,w)
    else f.face(dark,[l,2.25,z],[r,2.25,v],[r,h,v],[l,h,z],25)
  }
  leaf(x,x,d,a,16.06,2,.962)
  leaf(end.left,end.right,a,a,11.92,1,.934)
  leaf(lean.left,lean.right,a,a,6.43,1,.723)
  if(!f.far){
    for(let k=0;k<8;k++)
      word(f,'WORKSHOP'[k],[x+.084,16.59,18.551+(3.5-k)*1.523],1.974,1.364,0x13a8c8,[0,-1])
    f.box(x+.034,15.977,(a+d)/2,.171,.123,d-a,flash)
    f.box((tall.left+x)/2,5.594,d+.026,x-tall.left-.336,5.911,.092,0x163f87)
  }
  for(const y of [3.988,11.706,15.008])
    windows(f,tall.left+.194,d,x-.183,d,y,y+1.482,12)
  // The hangar band and the dark clerestory behind the parking bays
  // coincide with a sharp fall in wall returns beneath the eave.
  windows(f,twin.right,west.top-.117,twin.right,twin.top+.115,9.562,12.831,24)
  windows(f,142.984,-15.44,106.113,-15.44,6.4,7.306,17)
  windows(f,131.77,8.22,142.963,8.22,6.401,8.033,8)
}
