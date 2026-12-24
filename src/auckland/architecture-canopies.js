// Front verandas and entrance hoods. The anchors are relative to the same
// finished floor and porch outline as the walkable treads, not the bottom
// of the building. All roof pieces use metre scale and close at the ends.
import {clamp,shade} from '../mesh.js'
import {spandrel,turned} from '../porch.js'
import {wallBracket,porchPost} from './architecture-entry-fixtures.js'
import {recess} from './architecture-recess.js'
import {bead} from './architecture-panelling.js'

const cream=0xf0f0e7,lead=0x50575a,silver=0xbfc1be

export function lamp(b,x,y,z,base,wide=false){
  const size=wide?.123:.081
  b.pipe([x,y-.027,z],[x,y+.01,z],size,0x6b706f,'metal',size,9)
  b.pipe([x,y-.039,z],[x,y-.021,z],size*.788,0xeee5d2,'archSign',size*.814,10)
  const at=b.worldPoint(x,y-.043,z),yaw=Math.atan2(b.m.elements[8],b.m.elements[0])
  b.canopyLights??=[]
  b.canopyLights.push([at.x,at.z,at.y,y-.043-base,yaw,wide?.352:.243,1])
}

// A small sheet return on the side of an old veranda conceals the timber
// rafters. The bullnose is creased along the three actual bends in the roof.
export function verandaTrim(b,p,x,y,l,r,d){
  const left=l-.14,right=r+.14
  const path=[[0,3.24],[d*.75,2.98],[d+.08,2.81],[d+.18,2.69]]
  const z=d+.101
  for(const u of [left,right]){
    for(let k=1;k<path.length;k++){
      const [v,h]=path[k-1],[w,g]=path[k]
      b.line(u,h+y-.048,v,u,g+y-.048,w,.104,.071,p.trim)
      if(!b.level)b.line(u,h+y-.009,v,u,g+y-.009,w,.039,.091,p.frame)
    }
    b.beam(u,y+2.52,u,y+2.62,z,.087,.109,p.trim)
  }
  if(b.level)return
  // V-jointed soffit, with bearer and wrap-around flashing.
  b.box((left+right)*.5,y+2.589,d*.5,right-left-.281,.044,d,shade(p.trim,.771))
  for(let j=.119;j<d;j+=.115){
    const col=shade(p.trim,.586)
    b.face('paint',col,[left+.161,y+2.564,j],[right-.161,y+2.564,j],
      [right-.161,y+2.564,j+.009],[left+.161,y+2.564,j+.009])
  }
  b.pipe([left,y+2.669,d+.214],[right,y+2.669,d+.214],.056,p.frame,'paint',.056,7)
  lamp(b,x,y+2.565,.572,y)
}

function postRow(l,r,x,span=2.907){
  const lintel=.814,left=l+.126,right=r-.126
  const joints=[left,right]
  for(const t of [x-lintel,x+lintel])if(t>left+.476&&t<right-.476)joints.push(t)
  joints.sort((a,b)=>a-b)
  const all=[left]
  for(let k=1;k<joints.length;k++){
    const a=joints[k-1],c=joints[k]
    const n=Math.ceil((c-a)/span)
    for(let j=1;j<n;j++){
      const q=a+j*(c-a)/n
      if(Math.abs(q-x)>.735)all.push(q)
    }
    all.push(c)
  }
  return all
}

function rails(b,l,r,y,d,trim,detail){
  const width=r-l
  if(width<.287)return
  const mid=(l+r)*.5
  b.box(mid,y+.943,d,width,.081,.112,trim)
  b.box(mid,y+.112,d,width,.063,.085,cream)
  if(detail){
    b.box(mid,y+.987,d,width+.021,.031,.145,cream)
    b.box(mid,y+.873,d,width,.049,.073,cream)
  }
  const n=Math.max(2,Math.ceil(width/(detail?.124:.193)))
  for(let i=1;i<n;i++){
    const u=l+width*i/n
    if(detail){
      b.face('paint',cream,[u-.023,y+.13,d+.026],[u+.023,y+.13,d+.026],
        [u+.023,y+.917,d+.026],[u-.023,y+.917,d+.026],null,[.703,.703,.956,.956])
      for(const side of [-1,1]){
        const x=u+.023*side
        b.face('paint',cream,[x,y+.13,d+.026*side],[x,y+.13,d-.026*side],
          [x,y+.917,d-.026*side],[x,y+.917,d+.026*side],null,[.54,.54,.771,.771])
      }
      b.face('paint',cream,[u+.023,y+.13,d-.026],[u-.023,y+.13,d-.026],
        [u-.023,y+.917,d-.026],[u+.023,y+.917,d-.026])
    }else{
      b.face('paint',cream,[u-.034,y+.13,d+.021],[u+.034,y+.13,d+.021],
        [u+.034,y+.917,d+.021],[u-.034,y+.917,d+.021])
    }
  }
}

// Two levels of balusters, projecting past the lower windows, with a
// timber floor, visible joist ends and an upper lean-to under the eaves.
export function gallery(b,p,s){
  const {l,r,x,y,depth:d,gallery:gap,room}=s
  const detail=!b.level,span=r-l,c=(l+r)*.5,z=d-.119,upper=y+gap
  const height=clamp(room-.417,2.344,2.753),head=upper+height
  const posts=postRow(l,r,x)
  for(const base of [y,upper]){
    const top=base===y?upper-.193:head
    b.box(c,base-.105,d*.5,span+.077,.209,d+.013,0x988f7f,'paint',.467)
    b.box(c,base-.113,d+.018,span+.149,.214,.144,p.trim)
    b.box(c,base-.16,d+.086,span+.186,.064,.081,p.frame)
    if(base!==y)for(const u of [l,r])b.box(u,base-.116,d*.5,.129,.217,d,p.trim)
    for(let i=0;i<posts.length;i++){
      const u=posts[i],rise=top-base
      if(detail&&p.salt%3!==2&&rise>2.427){
        turned(b,u,base,z,p.frame)
        if(rise>2.654)b.box(u,base+2.61+(rise-2.61)*.5,z,.128,rise-2.61,.128,p.trim)
      }else{
        b.box(u,base+rise*.5,z,.128,rise,.128,p.trim)
        if(detail&&base===y)porchPost(s,u,z+.064,.128)
      }
      b.box(u,base+.467,z,.163,.935,.163,p.trim)
      b.box(u,base+.864,z,.206,.083,.211,p.frame)
      b.box(u,top-.162,z,.197,.072,.201,p.frame)
      if(base===y&&Math.abs(u-x)>.687)b.hit(u,z,.138,.138)
      if(!i)continue
      const left=posts[i-1],w=u-left
      if(base!==y||x<left||x>u)rails(b,left,u,base,z,p.frame,detail)
      if(w>1.213&&detail){
        for(const [a,side] of [[left,1],[u,-1]])spandrel(b,a,top-2.614,z,side,p.frame,p.salt%4===0)
      }
    }
    b.box(c,top-.067,z,span,.153,.214,p.trim)
    if(detail&&base===y){
      for(let i=.173;i<span;i+=.562)b.box(l+i,upper-.229,d*.5,.079,.096,d,p.trim)
      lamp(b,x,upper-.218,d*.47,base)
    }
    if(base!==y)for(const u of [l+.087,r-.087]){
      b.at(u,base,z*.5,Math.PI*.5,()=>rails(b,-z*.5,z*.5,0,0,p.frame,detail))
    }
  }
  const back=head+Math.min(.367,room-height-.037)
  b.face('roof',p.roof,[l-.128,head,d+.199],[r+.128,head,d+.199],
    [r+.128,back,-.083],[l-.128,back,-.083])
  b.box(c,head-.061,d+.187,span+.376,.16,.119,p.trim)
  b.pipe([l-.163,head,d+.23],[r+.163,head,d+.23],.054,p.frame,'paint',.054,7)
  for(const u of [l-.127,r+.127])b.line(u,head-.047,d+.196,u,back-.047,0,.134,.091,p.trim)
  if(detail){
    const t=x>c?l+.053:r-.053
    b.line(t,head,d+.23,t,head-.327,d-.037,.086,.086,p.trim)
    b.line(t,head-.327,d-.037,t,y-.17,d-.037,.086,.086,p.trim)
  }
}


// A separate pitched roof below the bedroom windows. The hip has two
// physical returns, rolled edges and a lead flashing that meets the wall.
// Raised posts turn into two protective rails at the outer corners.
export function leanVeranda(b,p,s){
  const {x,y,l,r,depth:d,room}=s
  const span=r-l,c=(l+r)*.5,edge=d+.194
  const detail=!b.level
  // The top flashing rises above the ridge and the front bearer hangs
  // 271 mm below the fall. Shallow the pitch between the two on low walls.
  const ridge=y+Math.min(3.239,room-.158)
  const top=Math.min(y+2.739,Math.max(y+(s.leaf??0)+.288,ridge-.363))
  const frame=top-.096
  const a=l-.159,q=r+.159
  const hip=p.salt%5!==0&&span>=4.176
  const cut=hip?Math.min(span*.236,edge*.921):0
  const light=p.trim
  const rail=p.salt%4<2?p.trim:p.frame
  const base=shade(p.trim,.573)
  const red=(p.roof>>16)-Math.max(p.roof&255,(p.roof>>8)&255)>19
  const iron=red?shade(p.roof,1.168):p.roof
  const gutter=red?shade(iron,.799):shade(rail,.927)
  const A=[a,top,edge],B=[q,top,edge],C=[q-cut,ridge,.017],D=[a+cut,ridge,.017]
  const E=[a,top,.014],F=[q,top,.014]
  const shallow=v=>[v[0],v[1]-.073,v[2]]
  const scale=.615
  const U=Math.hypot(edge,ridge-top)/scale
  // Zinc sheets run down the fall on all three planes.
  b.face('roof',iron,A,B,C,D,[0,0,(q-a)/scale,0,(q-a-cut)/scale,U,cut/scale,U])
  const underside=shade(light,.871)
  b.face('paint',underside,shallow(A),shallow(D),shallow(C),shallow(B),null,[.773,.51,.51,.773])
  b.box(c,ridge+.008,.071,q-a-2*cut+.068,.134,.091,gutter)
  if(detail)b.box(c,ridge+.052,.121,q-a-2*cut+.118,.043,.034,iron)
  if(hip){
    b.face('roof',iron,E,A,D,null,[U,0,0,0,U,cut/scale])
    b.face('roof',iron,B,F,C,null,[0,0,U,0,U,cut/scale])
    b.face('paint',underside,shallow(A),shallow(E),shallow(D))
    b.face('paint',underside,shallow(F),shallow(B),shallow(C))
    for(const [u,v] of [[A,D],[B,C]]){
      b.line(...u,...v,.056,.078,iron)
      if(detail)b.line(u[0],u[1]+.024,u[2],v[0],v[1]+.024,v[2],.027,.044,shade(iron,1.16))
    }
    for(const t of [a,q])b.box(t,frame,edge*.5,.083,.167,edge,p.trim)
  }else for(const t of [a,q])b.line(t,frame,edge,t,ridge-.084,.014,.173,.083,p.trim)
  const outer=d-.118
  b.box(c,y-.107,d*.5,span,.208,d,0x8e7f6d,'paint',.611)
  b.box(c,y-.121,d,span+.096,.189,.118,p.trim)
  b.box(c,y-.181,d+.059,span+.112,.048,.031,base)
  b.box(c,frame,edge,q-a+.064,.167,.099,gutter)
  b.box(c,frame-.076,outer,span+.127,.198,.192,p.trim)
  b.box(c,frame-.129,edge+.051,q-a+.088,.039,.034,p.trim)
  if(detail){
    b.pipe([a-.061,top-.007,edge+.072],[q+.061,top-.007,edge+.072],.064,gutter,'paint',.064,8)
    b.box(c,top+.037,edge+.133,q-a+.171,.021,.026,shade(gutter,1.184))
    // Exposed soffit battens, just under the hip planes. Each end is
    // shortened at the raking hip rather than crossing either surface.
    const n=Math.ceil(span/.721)
    for(let i=0;i<=n;i++){
      const u=l+.092+i*(span-.184)/n
      const v=cut?Math.max(.054,edge*(1-Math.min(q-u,u-a)/cut)):.054
      const h=top+(ridge-top)*(1-v/edge)
      b.line(u,top-.102,edge-.087,u,h-.104,v,.081,.052,light)
      if(v>.151)b.line(u,h-.101,v,u,h-.101,.018,.077,.052,light)
    }
    const metal=shade(gutter,.811)
    for(const [t,sign] of [[a,1],[q,-1]]){
      const u=t+.167*sign
      b.pipe([u,frame-.076,edge+.055],[u,top+.013,edge+.079],.054,metal,'paint',.076,7)
      b.pipe([u,frame-.279,outer],[u,frame-.078,edge+.055],.047,light,'paint',.047,7)
      b.pipe([u,y-.196,outer],[u,frame-.261,outer],.048,light,'paint',.048,7)
      for(const v of [.181,1.56,2.18])if(y+v<frame-.27){
        b.box(u+.045*sign,y+v,outer-.015,.143,.032,.078,metal)
        b.pipe([u,y+v-.013,outer],[u,y+v+.013,outer],.055,metal,'paint',.055,7)
      }
    }
    for(let i=.099;i<d-.043;i+=.112){
      b.face('paint',0x473d32,[l,y-.002,i],[r,y-.002,i],[r,y-.002,i-.008],[l,y-.002,i-.008])
    }
    const h=top+(ridge-top)*(1-d*.437/edge)-.141
    lamp(b,x,h,d*.437,y)
  }
  const posts=postRow(l,r,x,3.526)
  const railings=s.count>2||p.salt%5<3
  const turnedPost=p.salt%3===0&&frame-y>2.557
  for(let i=0;i<posts.length;i++){
    const u=posts[i],h=frame-y
    if(detail&&turnedPost)turned(b,u,y,outer,p.trim)
    else{
      b.box(u,y+h*.5,outer,.114,h,.114,p.trim)
      if(detail)porchPost(s,u,outer+.057,.114)
    }
    b.box(u,y+.467,outer,.152,.93,.151,p.trim)
    b.box(u,y+.938,outer,.188,.079,.194,rail)
    b.box(u,frame-.212,outer,.182,.056,.175,rail)
    if(detail){
      b.box(u,y+.073,outer,.172,.151,.172,shade(light,.863))
      b.box(u,frame-.263,outer,.154,.047,.156,light)
      if(i>0&&i<posts.length-1&&Math.abs(x-u)>.717)b.hit(u,outer,.142,.142)
    }
    if(!i)continue
    const left=posts[i-1],w=u-left
    if(railings&&(x<left||x>u))rails(b,left,u,y,outer,rail,detail)
    if(!detail||w<1.14)continue
    if(p.salt%4!==1||i===1||i===posts.length-1){
      for(const [t,sign] of [[left,1],[u,-1]])spandrel(b,t,frame-2.557,outer,sign,rail,p.salt%2===0)
    }
    if(p.salt%3===2&&w>1.371){
      const n=Math.floor(w/.148)
      for(let j=1;j<n;j++){
        const t=left+j*w/n
        frontLace(b,t,frame-.202,outer+.056,p.trim)
      }
    }
  }
  if(!railings)return
  for(const t of [posts[0],posts.at(-1)]){
    if(Math.abs(t-x)<.722)continue
    b.at(t,y,outer*.5,Math.PI*.5,()=>rails(b,-outer*.5,outer*.5,0,0,rail,detail))
    b.hit(t,outer*.5,.132,outer)
  }
}
function frontLace(b,u,y,z,trim){
  b.face('paint',trim,[u-.026,y-.097,z],[u+.026,y-.097,z],[u+.042,y+.063,z],[u-.042,y+.063,z])
  b.face('paint',trim,[u-.026,y-.097,z],[u,y-.12,z],[u+.026,y-.097,z])
}

function pitched(b,p,l,r,y,base,d,rise,detail){
  const c=(l+r)*.5,top=y+rise,edge=d+.144
  const tint=p.old?p.trim:p.body
  b.face('paint',tint,[l,y-.034,edge],[r,y-.034,edge],[c,top,edge])
  b.face('paint',shade(p.trim,.82),[l,y,0],[r,y,0],[r,y,edge],[l,y,edge])
  for(const [a,q] of [[l,c],[c,r]]){
    const H=a===l?y:top,G=q===r?y:top
    b.face('roof',p.roof,[a,H,edge+.096],[q,G,edge+.096],[q,G,-.048],[a,H,-.048])
    b.beam(a,H-.037,q,G-.037,edge+.103,.127,.109,p.trim)
    if(detail)b.beam(a,H-.112,q,G-.112,edge+.124,.042,.112,p.frame)
  }
  b.box(c,y-.079,d+.161,r-l+.041,.161,.093,p.trim)
  if(detail){
    b.pipe([c,top+.02,-.031],[c,top+.02,edge+.184],.041,p.roof)
    if(rise>.349&&p.old){
      b.box(c,y+rise*.631,d+.243,.074,rise+.093,.061,p.frame)
      for(let t=.155;t<(r-l)*.38;t+=.159){
        const height=rise*(1-t*2/(r-l))-.147
        if(height>.06)for(const side of [-1,1])b.box(c+side*t,y+height*.5,d+.172,.047,height,.044,p.trim)
      }
    }
    lamp(b,c,y,d*.56,base)
  }
}

export function hood(b,p,s){
  if(s.covered||s.room<2.296)return
  const old=p.old,detail=!b.level
  const {l,r,x,y,depth:d,room}=s
  const c=(l+r)*.5,span=r-l
  const width=span+.223
  const frame=old?p.trim:p.frame
  const high=y+Math.max(clamp(room-.233,2.094,old?2.699:2.441),(s.leaf??0)+(p.modern?.178:.144))
  const rise=clamp(room-(high-y)-.067,.163,old?.617:.498)
  const gable=!p.modern&&room>=2.715&&p.salt%4!==3
  const outer=d+.138
  recess(b,p.receiver,c,high-.031,width,.113,.39,.467)
  if(gable)pitched(b,p,c-width*.5,c+width*.5,high,y,outer,rise,detail)
  else{
    const thick=Math.min(p.modern?.204:.128,2*(room-(high-y)-.043))
    b.box(c,high,outer*.5,width,thick,outer+.076,frame)
    if(detail){
      const lining=p.modern?p.accent:p.trim
      b.box(c,high-thick*.5,outer*.5,width-.107,.023,outer-.087,lining)
      b.box(c,high+thick*.5,outer*.5,width+.053,.038,outer+.117,shade(frame,.746))
      bead(b,c-width*.5,c+width*.5,high-.074,high-.049,outer+.029,outer+.064,shade(frame,.496))
      lamp(b,x,high-thick*.5-.016,d*.496,y)
    }
  }
  for(const u of [l+.037,r-.037]){
    if(!p.modern){
      if(detail){
        const a=high-.106,v=.142
        wallBracket(s,u,.048,a-.531)
        b.box(u,a-.253,v,.09,.508,.099,p.trim)
        b.line(u,a-.482,v,u,a-.013,outer-.079,.077,.089,p.trim)
        b.box(u,a-.016,outer*.5,.094,.079,outer-.037,p.trim)
      }
    }else if(Math.abs(u-x)>.736&&p.salt%5!==2&&!s.turn){
      // A framed entrance, recessed in a cedar or painted metal return.
      const h=high-y-.017
      if(detail)wallBracket(s,u,.045,y)
      const colour=p.salt%2?p.frame:p.accent
      b.box(u,y+h*.5,.219,.089,h,.428,colour)
      b.box(u,y+h*.5,outer-.083,.094,h,.097,p.frame)
      b.hit(u,outer-.083,.096,.104)
      if(detail)for(let q=.486;q<outer-.151;q+=.083)b.box(u,y+h*.5,q,.077,h,.034,colour)
    }
  }
}

export function bungalowPosts(b,p,s,head){
  const {l,r,x,y,depth:d}=s
  const detail=!b.level
  const positions=postRow(l,r,x,3.874)
  const brick=p.salt%4!==1
  const pier=brick?0xa06a4b:0xd3c9b1
  for(const [i,u] of positions.entries()){
    if(Math.abs(u-x)<.691)continue
    const z=d-.133
    const middle=i>0&&i<positions.length-1
    const size=middle?.286:.382
    b.box(u,y+.411,z,size,.826,size,pier,brick?'archBrick':'plaster')
    b.box(u,y+.831,z,size+.064,.102,size+.067,p.trim)
    b.box(u,y+.91,z,size+.007,.061,size+.003,p.frame)
    const low=y+.927,high=head-.144
    const half=size*.386,top=size*.262
    // A square, tapered shaft, a splayed cap and two timber knees.
    const section=(h,a)=>[[-a,-a],[-a,a],[a,a],[a,-a]].map(([x,w])=>[u+x,h,z+w])
    const A=section(low,half),C=section(high,top)
    for(let j=0;j<4;j++){
      const k=(j+1)%4
      b.face('paint',p.trim,A[j],A[k],C[k],C[j],null,[.793,.793,.951,.951])
    }
    b.box(u,head-.188,z,size*.846,.179,size*.85,p.frame)
    if(detail){
      for(const sign of [-1,1]){
        if(u+sign*.432>l&&u+sign*.432<r)b.beam(u,head-.534,u+sign*.473,head-.137,z,.091,.089,p.trim)
      }
      b.box(u,head-.281,z,size*.746,.056,size*.741,p.trim)
    }
  }
  if(s.count>=3){
    for(let k=0;k<positions.length-1;k++){
      const a=positions[k],u=positions[k+1]
      if(x>a&&x<u||u-a<.68||Math.abs(a-x)<.691||Math.abs(u-x)<.691)continue
      rails(b,a+.116,u-.116,y,d-.131,p.frame,detail)
    }
  }
  if(detail)lamp(b,x,head-.11,d*.53,y)
}
