// A measured door may face a covered deck with a separate stair. Keep
// both runs in the registered door frame, including the climb and turn.
import {shade} from '../mesh.js'
import {pitchedLight} from './architecture-gable-frames.js'
import {landing} from './architecture-steps.js'
import {level,plane} from './architecture-wing-math.js'
import {drainpipe} from './architecture-wing-fittings.js'
import {bandLight,rectangle} from './architecture-band-joinery.js'

function balusters(b,p,l,r,y,rail,cap,plain=false){
  const w=r-l,x=(r+l)*.5,high=y+rail
  b.hit(x,0,w,.093)
  b.box(x,high-.025,0,w,.052,.106,cap)
  b.box(x,y+.086,0,w,.063,.084,p.trim)
  b.box(x,high-.069,0,w,.044,.082,p.trim)
  if(plain){
    const n=Math.max(1,Math.round(w/(b.level?.208:.127)))
    for(let i=1;i<n;i++)b.box(l+w*i/n,y+rail*.5,0,.042,rail-.127,.036,p.frame)
    return
  }
  const count=Math.max(1,Math.round(w/.368))
  for(let i=0;i<count;i++){
    const u=l+w*i/count,d=w/count
    if(i)b.box(u,y+rail*.5,0,.052,rail-.142,.053,p.frame)
    if(b.level){
      b.box(u+d*.5,y+rail*.5,0,.04,rail-.308,.039,p.frame)
      continue
    }
    // Narrow rectangular holes continue through the balustrade.
    for(const v of [y+.218,high-.205])
      b.box(u+d*.5,v,0,d,.029,.036,p.frame)
    for(const sign of [-1,1])
      b.box(u+d*(.5+sign*.158),y+rail*.5,0,.029,rail-.42,.035,p.frame)
  }
}

// A curved fret with open spaces between its spokes. Keep daylight
// under the brackets even in the middle distance.
function bracket(b,p,x,y,dir){
  let [a,c]=[x+dir*.036,y-.333]
  const count=b.level?3:7
  for(let j=1;j<=count;j++){
    const t=Math.PI*.5*j/count
    const u=x+dir*(.036+.326*Math.sin(t)),v=y-.333*Math.cos(t)
    b.line(a,c,0,u,v,0,.024,.052,p.trim)
    if(!b.level&&j<count)b.line(x+dir*.041,y-.023,0,u,v,0,.017,.035,p.frame)
    a=u
    c=v
  }
}

function gallery(b,p,s,marks,corner=false){
  const {beam,rail,cap}=s.veranda,top=beam-.087
  const l=marks[0],r=marks.at(-1),x=(l+r)*.5
  b.box(x,beam,0,r-l+.126,.211,.151,p.trim,'paint',.781)
  if(!b.level)b.box(x,top,0,r-l+.133,.046,.174,p.frame)
  for(const [i,u] of marks.entries()){
    const h=top-s.y
    if(i||!corner){
      b.box(u,s.y+h*.5,0,.102,h+.062,.104,p.trim,'paint',.743)
      if(!b.level)for(const [v,w] of [[s.y+.127,.134],[top-.072,.133],[top-.017,.161]])
        b.box(u,v,0,w,.062,w,p.frame)
    }
    if(i){
      const a=marks[i-1]
      if(corner||s.x<a||s.x>u)balusters(b,p,a,u,s.y,rail,cap)
      if(b.level<2){
        bracket(b,p,a,top,1)
        bracket(b,p,u,top,-1)
      }
    }
  }
}

function floor(b,p,wide,depth,y,low){
  const tone=0x827c70
  b.box(wide*.5,(low+y-.068)*.5,-depth*.5-.019,wide-.072,y-low-.068,depth-.038,
    shade(p.body,.61),'paint',.391)
  b.box(wide*.5,y-.046,-depth*.5,wide,.089,depth,tone)
  if(!b.level){
    const n=Math.ceil(depth/.102)
    for(let i=0;i<n;i++){
      const z=-i*depth/n,v=z-depth/n+.003
      b.face('paint',shade(tone,.972+(i*19%13)*.006),
        [0,y,z],[wide,y,z],[wide,y,v],[0,y,v],null,[.967,.984,.881,.887])
    }
  }
  const pitch=p.wallCourse||.15
  for(let h=y-.069;h>low;h-=pitch){
    const k=h-pitch,col=shade(p.body,h>y-.95?1:.781)
    b.face('paint',col,[0,k,.013],[wide,k,.013],[wide,h,-.007],[0,h,-.007],null,[1,1,.746,.746])
  }
  b.box(wide*.5,y-.051,.004,wide+.016,.096,.05,p.trim,'paint',.691)
}

function deck(b,p,s,grade){
  const {x,y,l,r,width,depth,veranda:q}=s
  const floorAt=(u,z)=>Math.min(y-.21,grade(u,z)-.16)
  const foot=Math.min(...[l,x,r].map(t=>floorAt(t,depth)))
  const low=Math.min(...[depth,0,-q.return*.5,-q.return].map(t=>floorAt(r,t)))
  b.at(l,0,depth,0,()=>floor(b,p,r-l,depth,y,foot))
  b.at(r,0,0,Math.PI/2,()=>floor(b,p,q.return,q.extension,y,low))
  const posts=q.front.map(u=>l+u),end=posts.at(-1),z=depth-.071
  b.at(0,0,z,0,()=>gallery(b,p,s,posts))
  b.at(end,0,z,Math.PI/2,()=>gallery(b,p,s,[0,...q.side],true))
  if(b.level<2){
    landing(b,{...p,old:true},s,grade)
    for(let i=1;i<=s.count;i++){
      const a=y-i*s.rise
      b.box(x,a+s.rise*.5-.026,depth+(i-1)*s.run,width-.037,s.rise-.024,.021,p.trim,'paint',.691)
    }
  }
}

// Open corner porch. The same landing supplies the visible boards, the
// treads, the rail collisions and the height used by a pedestrian.
export function turnLanding(b,p,s,grade){
  const {turn,originX,originZ,width,l,r,y,depth,deckRail:rail}=s
  const low=Math.min(grade(l,0),grade(l,depth),grade(r,0),grade(r,depth),y-.21)-.184
  b.at(l,0,depth,0,()=>floor(b,p,r-l,depth,y,low))
  b.at(0,0,depth-.066,0,()=>balusters(b,p,l,r,y,rail,p.trim,true))
  b.at(originX-turn*.054,0,0,-Math.PI/2,()=>{
    const a=originZ-width*.5,d=originZ+width*.5
    for(const [lo,hi,x] of [[0,a,a],[d,depth,d]]){
      if(hi-lo<.155)continue
      balusters(b,p,lo,hi,y,rail,p.trim,true)
      b.box(x,y+rail*.5,0,.079,rail+.088,.081,p.trim)
    }
  })
  if(b.level<2)landing(b,{...p,old:true},s,grade)
}

// Segmental head in a rectangular timber surround. A dark, continuous
// pane behind the trim keeps the normal reflection and room coordinates.
export function archedTrim(b,p,q,[,jamb,sill,head,rise]){
  const {l,r,a,c}=q,L=l+jamb,R=r-jamb,top=c-head
  const z=.037
  rectangle(b,l,L,a,c,z,p.frame)
  rectangle(b,R,r,a,c,z,p.frame)
  rectangle(b,L,R,a,a+sill,z,p.frame)
  const n=[14,8,4][b.level]
  for(let k=0;k<n;k++){
    const x=L+(R-L)*k/n,u=L+(R-L)*(k+1)/n
    const y=top-rise*(2*k/n-1)**2,v=top-rise*(2*(k+1)/n-1)**2
    b.face('paint',p.frame,[x,y,z],[u,v,z],[u,c,z],[x,c,z])
    if(!b.level)b.line(x,y,z,u,v,z,.021,.033,shade(p.frame,.79),'paint')
  }
  if(!b.level)b.box((l+r)*.5,a+.01,z,r-l+.121,.066,.165,p.trim)
}

export function glazedEntry(b,p,s,grade,cut,h,tint){
  const {l,r,a}=cut,x=(l+r)*.5
  bandLight(b,p,{...cut,bar:[],rail:h})
  rectangle(b,l+.018,r-.018,a,a+.286,-.042,tint)
  rectangle(b,x-.048,x+.048,a,h,.034,tint)
  if(b.level<2){
    for(const u of [l+.077,x,r-.077])b.box(u,(h+a)*.5,-.011,.096,h-a,.057,tint)
    for(const v of [a+.269,h])b.box(x,v,-.012,r-l,.073,.064,tint)
    for(const rail of s?.veranda.rails??[])b.box(x,rail,-.045,r-l,.028,.043,tint)
    b.box(x+.036,a+.964,.023,.037,.178,.021,0x73716a,'metal')
    b.box(x+.082,a+.972,.062,.134,.025,.027,0xaaa695,'metal')
  }
  if(s)deck(b,p,s,grade)
}

export function fanlight(b,p,q,[rail,...counts]){
  const edges=[q.l,...q.bar,q.r],middle=(rail+q.c)*.5
  const bar=(l,r,a,c,z=.008)=>b.box((l+r)*.5,(a+c)*.5,z,r-l,c-a,.048,p.frame)
  bar(q.l,q.r,rail-.026,rail+.026)
  for(const x of q.bar)bar(x-.058,x+.058,q.a,q.c)
  if(b.level===2)return
  bar(q.l,q.r,middle-.011,middle+.011,-.035)
  for(const [i,n] of counts.entries()){
    const l=edges[i],w=edges[i+1]-l
    for(let k=1;k<n;k++){
      const x=l+w*k/n
      bar(x-.011,x+.011,rail,q.c,-.036)
    }
    if(w>.923){
      const x=l+w*.5
      bar(x-.018,x+.018,q.rail,rail,-.027)
    }
  }
}

// A turned top and drop sit on opposite ends of a square post. The
// second gable can have a shorter spike even with the same mouldings.
function finial(b,p,x,y,tip){
  const d=.081,scale=Math.min(1,tip-y+.194)
  const ring=(a,c,r,v)=>b.pipe([x,a,d],[x,c,d],r,p.frame,'paint',v,b.level?6:10,false)
  const profile=(end,rows)=>{
    let [a,r]=rows[0]
    for(const [c,v] of rows.slice(1)){
      ring(end+a*scale,end+c*scale,r*scale,v*scale)
      a=c
      r=v
    }
  }
  const low=y-.673*scale,high=y+.178*scale
  b.box(x,(high+low)*.5,d,.141*scale,high-low,.159,p.trim)
  if(b.level===2)return ring(high,tip,.047,.009)
  profile(low,[[-.192,.006],[-.162,.021],[-.151,.016],[-.131,.041],
    [-.087,.043],[-.078,.027],[-.055,.058],[-.039,.071],[.002,.069]])
  profile(high,[[-.005,.07],[.043,.059],[.069,.038],[.079,.054],[.103,.054],
    [.118,.041],[.146,.057],[.173,.056],[.19,.037]])
  ring(high+.19*scale,tip-.044,.047*scale,.011)
  ring(tip-.044,tip-.028,.012,.023)
  ring(tip-.028,tip,.023,.002)
}

// Use the intersection of the measured pitches for both the rake
// mitres and the turned pendant. The wall origin and roof lip differ.
function rake(b,p,section,base,[k,u,w,a,d,tip,tie,loop]){
  const {base:[x,z,c,s],roofs}=section
  const [one,two]=roofs[k][1]
  const width=Math.hypot(a-u,d-w)
  const at=(q,t)=>q[0]+q[1]*(u+(a-u)*t)+q[2]*(w+(d-w)*t)
  const A=at(one,0)-at(two,0),B=at(one,1)-at(two,1)
  if(A*B>=0)return
  const t=A/(A-B),h=at(one,t)
  const yaw=Math.atan2(c*(d-w)-s*(a-u),c*(a-u)+s*(d-w))
  b.at(x+c*u+s*w,base,z+s*u-c*w,yaw,()=>{
    if(tip)finial(b,p,width*t,h,tip)
    if(tie){
      const l=width*t*(1-tie/(h-at(one,0))),r=width*(t+(1-t)*tie/(h-at(two,1)))
      b.box((l+r)*.5,h-tie,.004,r-l,.138,.121,p.trim)
      b.box(width*t,h-tie*.5,0,.137,tie,.124,p.trim)
      if(loop){
        // Lined triangle above the crosspiece. Only the service tail
        // between the attachment and the rake has a known position.
        const [drop,reach,sag]=loop,x=width*t,y=h-drop
        b.face('paint',shade(p.trim,.91),[l,h-tie,-.048],[r,h-tie,-.048],[x,h,-.048])
        if(!b.level){
          b.pipe([x,y,.05],[x,y,.142],.042,0x45453e,'metal',.037,7)
          const end=Math.abs(reach)*tie/(reach>0?r-x:x-l)+.078
          let prev=[x,y,.135]
          for(let i=1;i<=7;i++){
            const f=i/7
            const q=[x+reach*f,y+(drop-end)*f-sag*4*f*(1-f),.135-.076*f]
            b.pipe(prev,q,.009,0x393736,'paint',.009,5)
            prev=q
          }
        }
      }
    }
    if(b.level===2)return
    for(const i of [0,1]){
      const a=Math.min(at(one,i),at(two,i))
      const trim=section.rakeMetal?section.rim:p.trim
      const fold=section.rakeMetal?shade(section.rim,1.126):p.frame
      b.line(i*width,a-.078,.028,t*width,h-.078,.028,.139,.081,trim)
      if(!b.level)b.line(i*width,a-.012,.057,t*width,h-.012,.057,.022,.063,fold)
    }
  })
}

function aerial(b,u,w,h,lower,roof){
  const metal=0x757977
  const rod=(a,c,r=.009)=>b.pipe(a,c,r,metal,'metal',r,5,false)
  rod([0,roof(u,w)-.047,0],[0,h,.004],.018)
  for(const sign of [-1,1]){
    const d=sign*.734
    const at=roof(u,w-d)
    rod([0,h-1.075,0],[0,at-.02,d],.012)
    b.box(0,at,d,.067,.057,.096,metal,'metal')
  }
  for(const [y,a,c,n] of [[h,-.986,.759,11],[lower,-.633,.558,7]]){
    b.line(0,y,a,0,y,c,.024,.023,metal,'metal')
    b.box(0,y-.017,0,.085,.079,.112,metal,'metal')
    for(let j=0;j<n;j++){
      const z=a+.039+(c-a-.078)*j/(n-1)
      const width=(j/n)**3*.233+.124
      rod([-width,y+.01,z],[width,y+.01,z],.007)
    }
  }
  if(!b.level){
    let last=[0,h,.313]
    for(let i=1;i<=9;i++){
      const t=i/9,next=[0,h-1.37*t*t,.313*(1-t*t)+.095*Math.sin(t*Math.PI)]
      rod(last,next,.006)
      last=next
    }
  }
}

// Curved sheets project over the garden side. An offset wall changes
// the inner rail while the gutter remains straight across all the bays.
function sunCanopy(b,[l,r,back,front,high,low,rise,count]){
  const steps=[8,4,2][b.level],pitch=(r-l)/count
  const frame=0xd1d2cc
  for(let k=0;k<steps;k++){
    const profile=i=>{
      const t=i/steps
      return [high+(low-high)*t+4*rise*t*(1-t),-back+(back-front)*t]
    }
    const [a,y]=profile(k),[d,z]=profile(k+1)
    b.face('balustrade',0x74838b,[l,d,z],[r,d,z],[r,a,y],[l,a,y])
    if(b.level===2)continue
    for(let j=0;j<=count;j++){
      const x=l+pitch*j
      b.line(x,a-.009,y,x,d-.009,z,.051,.045,frame,'metal')
    }
  }
  b.box((l+r)*.5,low,-front,r-l+.047,.063,.065,frame,'metal')
  if(!b.level)b.box((l+r)*.5,high-.02,-back,r-l+.016,.112,.068,frame,'metal')
}

// Roof dish. The mounting shoe sits on the actual hip. The tilt and
// concealed feed arm are estimates, independent of the measured centre.
function reflector(b,[u,w,h,radius,yaw],roof){
  const n=b.level?12:20,rings=b.level?1:3
  const h0=roof(u,w)
  b.at(u,h,-w,yaw,()=>{
    const point=(t,k)=>{
      const a=k*2*Math.PI/n,x=radius*t*Math.cos(a),y=radius*t*Math.sin(a)
      const z=.189*radius*t*t
      return [x,.974*y+.226*z,-.226*y+.974*z]
    }
    for(let i=0;i<rings;i++)for(let k=0;k<n;k++){
      const a=point(i/rings,k),d=point(i/rings,k+1)
      const u=point((i+1)/rings,k),v=point((i+1)/rings,k+1)
      b.face('paint',0x777976,a,u,v,i?d:null)
      b.face('paint',0x504f50,a,i?d:v,i?v:u,i?u:null)
      if(!b.level)b.pipe(u,v,.007,0x434544,'metal',.007,5,false)
    }
    b.pipe([0,h0-h-.096,-.101],[0,.01,-.101],.027,0x696b68,'metal')
    b.pipe([0,-.013,-.114],[0,-.013,.002],.061,0x4e5253,'metal')
    if(!b.level){
      b.pipe([0,-radius*.86,-.096],[0,-radius*.87,radius*.98],.012,0x979997,'metal')
      b.pipe([0,-radius*.87,radius*.98],[0,-radius*.61,radius*.92],.026,0x6b6a65)
    }
  })
}

// Width and depth are horizontal measurements. Pitch and position
// come from the registered cap, including the small crossfall.
function roofLight(b,section,[wing,k,u,w,width,depth,rise]){
  const sheet=section.roofs[wing][1][k]
  const at=(i,j,h,lip=0)=>{
    const x=u+i*(width*.5+lip),v=w+j*(depth*.5+lip)
    return [x,plane(sheet,x,v)+h,-v]
  }
  const ring=(h,d)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>at(i,j,h,d))
  const trim=ring(rise,0),frame=ring(rise-.014,-.014)
  const apron=ring(.016,.061),rim=ring(.026,0)
  for(let j=0;j<4;j++){
    const k=(j+1)%4
    if(!b.level)b.face('metal',0x888780,apron[j],apron[k],rim[k],rim[j])
    b.face('paint',0x4a4a49,rim[j],rim[k],trim[k],trim[j])
    b.line(...trim[j],...trim[k],.047,.047,0x716f67,'metal')
  }
  b.face('glass',0x788588,...frame,[0,0,1,0,1,1,0,1])
}

// A break in the lower roof does not end an upper wall. Continue the
// nearest measured board only across a common endpoint, equal eave and
// unchanged direction. Do not transfer any openings to the next part.
function continuousBoard({dormers,joints,roofs},index){
  const [top,,x,z,u,w]=joints[index],dx=u-x,dz=w-z
  for(const [j,,,,,,,board] of dormers){
    if(!board||j===index)continue
    const [other,,a,b,c,d]=joints[j],du=c-a,dw=d-b
    if(!(x===c&&z===d||u===a&&w===b))continue
    if(dx*du+dz*dw<=0||Math.abs(dx*dw-dz*du)>.001)continue
    const point=x===c&&z===d?[x,z]:[u,w]
    if(Math.abs(level(roofs[top][1],...point)-level(roofs[other][1],...point))<.02)return board
  }
}

// At a setback the upper pipe terminates above the next roof. Use the
// actual slope at both ends. Keep the last bend off the lower flashing.
function outlet(b,p,section,index,t,w){
  const [upper,lower,x,z,u,d]=section.joints[index]
  const span=Math.hypot(u-x,d-z),dx=(u-x)/span,dz=(d-z)/span
  for(const [j,station,reach] of section.outlets){
    const a=station-t
    if(j!==index||a<0||a>=w)continue
    const X=x+dx*station,W=z+dz*station
    const height=(k,r)=>level(section.roofs[k][1],X+dz*r,W-dx*r)
    const low=height(lower,.105)+.217,high=height(upper,reach)-.096
    if(low+.48>=high)continue
    drainpipe(b,p.trim,a,low,high,high-.39,reach)
    b.pipe([a,low+.021,.105],[a,height(lower,.282)+.074,.282],.05,p.trim,'paint',.051,7)
  }
}

// A mitred cover board closes the exposed ends of two stepped siding
// panels. The joints use survey metres while the adjoining outside wall
// is rounded to a decimetre. Keep both ends on the local folded roofs.
function coverBoards(b,p,section,base){
  const {base:[x,z,c,s],joints,roofs,corners:width}=section
  const done=new Set()
  b.at(x,base,z,Math.atan2(-s,c),()=>{
    for(const [upper,lower,u,w,a,d] of joints){
      for(const [i,k] of [[u,w],[a,d]]){
        const key=i+','+k
        if(done.has(key))continue
        const low=level(roofs[lower][1],i,k)-.106
        const high=level(roofs[upper][1],i,k)-.063
        if(high-low<.315)continue
        done.add(key)
        b.box(i,(low+high)/2,-k,width,high-low,width,p.trim)
      }
    }
  })
}

// The roof callback clips the two slopes at the ridge. Carry the cut
// across that seam, creating the recessed sash only once. Offsets are
// still relative to the start of the complete measured gable.
export function gableJoin(b,p,section,roof,base,elevation){
  roof.join(b,p.body,(U,V,L,R,w,rim,index,t)=>{
    const y=U[1]-base,v=V[1]-base,a=L[1]-base,c=R[1]-base
    const bottom=Math.min(y,v)
    const rows=section.dormers.filter(q=>q[0]===index)
    // A low garage can have a different finish from the upper room.
    // Carry the registered board and its course through every roof cut.
    const board=rows[0]?.[7]??(rows[0]?.[8]?section.dormers.find(q=>q[7])?.[7]:
      continuousBoard(section,index))
    const face=board?{...p,material:'siding',brick:false,body:board[0],
      wallCourse:board[1]*.001,aluminium:!section.timber}:p
    const top=u=>a+(c-a)*u/w,cut=[]
    const yaw=Math.atan2(U[2]-V[2],V[0]-U[0])
    b.at(U[0],base,U[2],yaw,()=>{
      for(const [,l,r,low,h,x,rail,,,half,peak,slats,covering] of rows){
        const bar=Array.isArray(x)?x.map(u=>u-t):x-t
        const q={l:l-t,r:r-t,a:low,c:h,d:h,bar,rail,overRoof:true,slats}
        if(half)q.postHalf=half
        if(covering)Object.assign(q,covering)
        if(peak){
          // A ridge can split this joint into several narrow panels.
          // Cut the two slopes wherever they overlap and draw the sash
          // once, on the fragment containing its measured centre.
          const mid=(q.l+q.r)*.5,high=h+peak[0]
          if(q.l<w&&mid>0)cut.push({...q,r:mid,d:high})
          if(mid<w&&q.r>0)cut.push({...q,l:mid,c:high})
          if(mid>=0&&mid<w)pitchedLight(b,face,{...q,peak})
          continue
        }
        if(q.l<w&&q.r>0)cut.push(q)
        // A single opening can span several roof cuts. Pick one
        // station for the frame, even when it has multiple posts.
        const at=Array.isArray(bar)?(q.l+q.r)*.5:bar
        if(at>=0&&at<w)bandLight(b,face,q)
      }
      if(section.outlets&&b.level<2)outlet(b,p,section,index,t,w)
      elevation(b,face,0,w,bottom,top,[],cut)
    })
  })
  const {stack,mast,base:[x,z,c,s]}=section
  if(section.corners&&b.level<2)coverBoards(b,p,section,base)
  for(const row of section.rakes??[])rake(b,p,section,base,row)
  const height=(a,v)=>roof(x+c*a+s*v,z+s*a-c*v)-base
  if(section.shade||section.reflector||section.roofLights)b.at(x,base,z,Math.atan2(-s,c),()=>{
    if(b.level<2)for(const row of section.roofLights??[])roofLight(b,section,row)
    if(section.shade)sunCanopy(b,section.shade)
    if(section.reflector&&b.level<2)reflector(b,section.reflector,height)
  })
  if(stack){
    const [u,w,breadth,d,h,tint]=stack
    const low=Math.min(...[-.5,.5].flatMap(i=>[-.5,.5].map(j=>height(u+i*breadth,w+j*d))))-.105
    b.at(x+c*u+s*w,base,z+s*u-c*w,Math.atan2(-s,c),()=>{
      b.box(0,(low+h-.26)*.5,0,breadth,h-.26-low,d,tint,'homeBrick',.611)
      for(let i=0;i<4;i++){
        const stretch=i*.067
        b.box(0,h-.277+i*.077,0,breadth+stretch,.08,d+stretch,tint,'homeBrick',.741)
      }
      b.box(0,h+.009,0,breadth+.086,.074,d+.071,0x796d5c)
      if(!b.level){
        b.pipe([0,h+.043,0],[0,h+.123,0],.118,0x484741)
        b.pipe([0,h+.124,0],[0,h+.168,0],.186,0x65625b,'metal',.086)
      }
    })
  }
  if(mast&&b.level<2){
    const [u,w,h,lower]=mast
    b.at(x+c*u+s*w,base,z+s*u-c*w,Math.atan2(-s,c),()=>aerial(b,u,w,h,lower,height))
  }
}
