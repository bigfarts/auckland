// Auckland Council, Unitary Plan Schedule 15 `15.1.4.7–14. The measured
// falling roof frequently ends behind a level shop parapet. The upper
// facade is planned independently of the verandah below it. Stone and
// brick surrounds remain open to genuine recessed rooms at walking range.
import {clamp,hash} from './world.js'
import {shade} from '../mesh.js'
import {bead,lining} from './architecture-panelling.js'
import {recess} from './architecture-recess.js'
import {roomCoordinates} from './architecture-rooms.js'
import {elevation} from './architecture-elevation.js'
import {ledge,rib} from './architecture-trims.js'

const plaster=[0xddd9cc,0xdbd3c1,0xe0dfd9,0xe6ddc9,0xe8e3d6,0xd2bca1,0xb0bbb9,0xb6ab97]
const pale=[0xf1efe4,0xf1e8d6,0xe9e9e2,0xd2c8b6,0xc8b69a]
const brick=[0x91533f,0x934934,0x964c31,0x875044,0xa67358]
const framing=[0x3c4b47,0x403934,0x343737,0xeeeae0,0xe8e6df,0x425562]
const glazing=[0x394a4b,0x50646b,0x4e5c61,0x546a71,0x3b4f54,0x435356]
const amber=[0x9f7e45,0x497268,0x64785a,0x823731,0x425c7c,0xb7ab88]
const iron=0x555857

function palette(p){
  const {form,family,seed,salt}=p
  const style=salt%8
  const early=family===8||style===0||style>=4&&style<=6
  const clay=form===8
  const body=clay?brick[(seed>>>6)%5]:salt%3===2?plaster[(seed>>>8)%8]:p.body
  const trim=pale[(seed>>>12)%5]
  const ash=shade(trim,.693)
  const frame=framing[(seed>>>4)%6]
  return {style,early,clay,body,trim,ash,frame,seed,salt}
}

function field(b,q,l,r,a,c,z=.014){
  if(r-l<.0007||c-a<.0007)return
  const s=q.clay?1:2.614
  const left=l/s,right=r/s,y=a/s,t=c/s
  b.face(q.clay?'archBrick':'plaster',q.body,[l,a,z],[r,a,z],[r,c,z],[l,c,z],
    [left,y,right,y,right,t,left,t],[.865,.865,.986,.986])
}
function diamond(b,x,y,w,h,z,col){
  b.face('paint',col,[x-w,y,z],[x,y-h,z],[x+w,y,z],[x,y+h,z],null,[.882,.613,.938,1])
}

// Small leaded top lights and a deep tile kickplate were often retained
// when the business and its lettering changed. Leave the centre clear.
export function topLight(b,l,r,y,c,p,seed){
  const motif=p.salt%11
  if(c-y<.218||r-l<.721||motif<5&&!p.family||motif<4||motif===6)return
  const tone=amber[(seed>>>4)%6]
  const glass=0x77918c,metal=0x4c4c45
  const n=Math.max(2,Math.round((r-l)/.31))
  const h=c-y
  const rail=(l,r,a,c,z,col)=>b.face('paint',col,[l,a,z],[r,a,z],[r,c,z],[l,c,z])
  if(motif===8||motif===10){
    const lead=motif===10?0xbcbba3:0x686456
    rail(l,r,c-.051,c,.092,tone)
    rail(l,r,y+.037,y+.054,.111,lead)
    for(let i=1;i<n;i++){
      const x=l+(r-l)*i/n
      rail(x-.012,x+.012,y,c,.113,lead)
    }
    if(motif===8)rail(l,r,y+h*.527,y+h*.527+.017,.116,lead)
    return
  }
  rail(l,r,y,c,.092,glass)
  rail(l,r,y+.037,c-.037,.093,0x617478)
  for(const u of [c-.054,y+.053])rail(l,r,u-.011,u+.011,.104,metal)
  for(let j=0;j<n;j++){
    const x=l+(r-l)*j/n,v=x+(r-l)/n,z=(x+v)*.5
    rail(x-.011,x+.011,y,c,.105,metal)
    if(motif===9){
      const d=(v-x)*.166
      rail(x+.019,x+d,c-.098,y+h-.061,.113,tone)
      rail(x+.02,v-.02,y+.057,c-.057,.107,0x899995)
      diamond(b,z,y+h*.5,.075,h*.239,.111,tone)
    }else{
      diamond(b,z,y+h*.5,.121,h*.352,.109,metal)
      diamond(b,z,y+h*.5,.103,h*.292,.111,j%3===1?tone:0x9babad)
    }
  }
}
export function tileBase(b,l,r,base,sill,seed){
  const tone=[0x314845,0x334142,0x534c37,0x7e5a45,0x455355,0x373331][seed%6]
  const n=Math.round((r-l)/.118),h=Math.floor((sill-base+.101)/.121)
  if(h<1||n<2)return
  const y=sill-.026
  b.face('paint',tone,[l,y-.121*h,.184],[r,y-.121*h,.184],[r,y,.184],[l,y,.184])
  for(let j=0;j<n;j++){
    const x=l+j*(r-l)/n
    b.face('paint',0x747675,[x,y-.121*h,.187],[x+.004,y-.121*h,.187],[x+.004,y,.187],[x,y,.187])
  }
  for(let j=0;j<h;j++){
    const a=y-j*.121
    b.face('paint',0x747675,[l,a-.004,.188],[r,a-.004,.188],[r,a,.188],[l,a,.188])
    if(!j)b.face('paint',shade(tone,1.413),[l,a-.026,.189],[r,a-.026,.189],[r,a-.009,.189],[l,a-.009,.189])
  }
}

function arch(b,q,l,r,base,rise){
  const n=b.level?4:8,w=r-l
  const u=i=>l+w*i/n,y=i=>base+rise*4*i*(n-i)/(n*n)
  for(let i=0;i<n;i++){
    const x=u(i),v=u(i+1)
    const a=y(i),c=y(i+1)
    // Recessed arch soffit runs from the exterior moulding to the sash.
    b.face('paint',q.trim,[x,a,-.167],[v,c,-.167],[v,c,.104],[x,a,.104],null,[.363,.363,.692,.692])
    const s=q.clay?1:2.614,h=base+rise+.014
    b.face(q.clay?'archBrick':'plaster',q.body,[x,a,.017],[v,c,.017],[v,h,.017],[x,h,.017],
      [x/s,a/s,v/s,c/s,v/s,h/s,x/s,h/s],[.78,.78,.932,.932])
    const col=q.clay&&q.style===3?shade(q.body,.841):q.trim
    b.face('paint',col,[x,a,.117],[v,c,.117],[v,c+.137,.117],[x,a+.137,.117],null,[.694,.694,1,1])
    b.face('paint',col,[x,a+.137,.117],[v,c+.137,.117],[v,c+.137,.016],[x,a+.137,.016])
    if(b.level)continue
    const t=q.style===5?.066:.039
    b.face('paint',q.ash,[x,a+.008,.126],[v,c+.008,.126],[v,c+t,.126],[x,a+t,.126])
    const y0=base+.014
    if(i&&i%2===0)b.face('paint',q.frame,[x-.017,y0,-.119],[x+.017,y0,-.119],[x+.017,a,-.119],[x-.017,a,-.119])
  }
  const mid=(l+r)*.5,c=base+rise
  if(!b.level){
    b.face('paint',q.trim,[mid-.069,c-.051,.154],[mid+.069,c-.051,.154],[mid+.117,c+.206,.154],[mid-.117,c+.206,.154])
    bead(b,mid-.123,mid+.123,c+.156,c+.22,.027,.184,q.trim)
  }
}

function room(b,q,x,a,c,w,seed,mask){
  const {style,trim,frame}=q
  const l=x-w*.5,r=x+w*.5,h=c-a
  const rise=style===5?Math.min(w*.309,h*.196):style===4||style===3?Math.min(w*.146,h*.141):0
  const top=c-rise
  const back=b.level?-.078:-.196
  const colour=glazing[seed%6]
  lining(b,l,r,a,c,back-.021,.031,trim,'paint',q.ash)
  const from=b.batches.get('housePane')?.u.length||0
  b.face('housePane',colour,[l,a,back],[r,a,back],[r,c,back],[l,c,back],[0,0,1,0,1,1,0,1])
  roomCoordinates(b,from,{id:q.seed,period:q.early?'villa':'bevel'},{x,y:(a+c)*.5})
  if(rise)arch(b,q,l,r,top,rise)
  if(b.level){
    const y=a+(top-a)*.574
    b.face('paint',frame,[l,y-.04,-.026],[r,y-.04,-.026],[r,y+.04,-.026],[l,y+.04,-.026])
    ledge(b,l-.139,r+.139,a-.037,.115,.182,trim)
    return
  }
  const sash=back+.047
  const classic=q.early&&style!==4
  const rail=a+(top-a)*(classic?.514:.733)
  const columns=classic?w<1.425?1:2:w>1.527?3:2
  bead(b,l,r,rail-.036,rail+.039,back+.014,sash+.027,frame)
  for(let i=0;i<=columns;i++){
    const u=l+i*w/columns
    bead(b,u-.032,u+.032,a,top,back+.009,sash,frame)
    if(i<columns&&style!==7&&seed%3!==0){
      const x=u+w*.5/columns
      b.face('paint',frame,[x-.014,rail,sash],[x+.014,rail,sash],[x+.014,top,sash],[x-.014,top,sash])
    }
  }
  bead(b,l,r,a-.016,a+.058,back+.009,sash+.029,frame)
  bead(b,l,r,top-.037,top+.024,back+.009,sash+.016,frame)
  if(rise)bead(b,l,r,top-.012,top+.036,sash-.013,sash+.031,frame)
  for(const u of [l,r]){
    const t=u===l?u-.037:u+.037
    bead(b,t-.047,t+.047,a-.008,top+.093,.009,.121,trim)
    if(classic)bead(b,t-.014,t+.014,a,top,.118,.156,trim)
  }
  bead(b,l-.187,r+.187,a-.113,a+.033,-.016,.237,trim)
  if(q.early){
    bead(b,l-.156,r+.156,a-.161,a-.112,.009,.159,trim)
    for(const u of [l+.067,r-.067])bead(b,u-.071,u+.071,a-.233,a-.129,.036,.13,q.ash)
  }
  if(!rise){
    bead(b,l-.117,r+.117,c-.026,c+.102,.018,.123,trim)
    if(style!==2){
      bead(b,l-.154,r+.154,c+.096,c+.173,.006,.194,trim)
      bead(b,l-.078,r+.078,c+.045,c+.082,.12,.151,q.ash)
    }
  }
  recess(b,mask,x,a-.083,w+.24,.071,.269,.469)
  recess(b,mask,x,c+.111,w+.182,.051,.183,.293)
}

function pediment(b,q,l,r,h){
  const x=(l+r)*.5,w=r-l
  const {style,trim,ash}=q
  if(style===0||style===3||w<3.358)return
  const d=Math.min(w*.379,2.547)
  const level=h+.168
  const platform=d*.946
  if(style===5||style===6){
    // An open triangular or shallow segmental pediment, capped in zinc.
    const gable=style===6
    const n=gable?2:b.level?4:10
    const rise=clamp(w*.073,.237,.69)
    const t=i=>i/n*2-1
    const y=i=>level+rise*(1-(gable?Math.abs(t(i)):t(i)*t(i)))
    for(let j=0;j<n;j++){
      const a=x+t(j)*d,c=x+t(j+1)*d
      const u=y(j),v=y(j+1)
      const s=clamp(.177*rise,.067,.112)
      b.face('plaster',q.body,[a,level-.179,.039],[c,level-.179,.039],[c,v,.039],[a,u,.039])
      b.face('plaster',q.body,[c,level-.171,-.186],[a,level-.171,-.186],[a,u,-.186],[c,v,-.186])
      b.face('paint',iron,[a,u,.147],[c,v,.147],[c,v,-.206],[a,u,-.206])
      b.face('paint',trim,[a,u-s,.154],[c,v-s,.154],[c,v,.154],[a,u,.154])
      if(!b.level)b.face('paint',ash,[a,u-s-.054,.141],[c,v-s-.054,.141],[c,v-s,.141],[a,u-s,.141])
    }
    for(const sign of [-1,1])b.box(x+sign*d,level-.081,.004,.104,.21,.287,trim)
    if(!b.level&&rise>.354){
      const z=level+rise*.184
      b.pipe([x,z,.037],[x,z,.154],.186,trim,'paint',.186,14)
      b.pipe([x,z,.149],[x,z,.162],.126,ash,'paint',.126,14)
      b.pipe([x,z,.159],[x,z,.171],.088,trim,'paint',.088,12)
    }
  }else{
    const top=style===2?.663:style===4?.498:.329
    const shape=style===4?[.87,.68,.38]:style===2?[1,.67,.193]:[1,.837,.607]
    for(let i=0;i<shape.length;i++){
      const k=shape[i]*platform
      const bottom=h+i*top/3-.036,height=top/3+.082
      b.box(x,bottom+height*.5,-.04,2*k,height,.314,q.body)
      bead(b,x-k-.029,x+k+.029,bottom+height-.037,bottom+height+.014,-.203,.167,trim)
    }
    if(!b.level&&style===2){
      for(const dx of [-.186,0,.186]){
        const offset=dx===0?.098:0
        bead(b,x+dx-.071,x+dx+.071,h-.29,h+top+.116+offset,.048,.218,trim)
      }
    }
  }
}

function cap(b,q,l,r,h){
  const {body,trim,ash,style}=q
  const span=r-l
  const width=span/Math.max(1,Math.round(span/11.619))
  const dark=shade(body,.517)
  if(b.level>=2){
    ledge(b,l,r,h-.026,.207,.262,trim)
    return
  }
  const btm=h-.382
  ledge(b,l-.068,r+.068,h-.043,.167,.267,body)
  ledge(b,l-.082,r+.082,h+.061,.089,.349,trim)
  b.box(0,h+.12,-.021,span+.211,.045,.711,iron)
  ledge(b,l,r,btm,.143,.231,trim)
  if(!b.level){
    ledge(b,l,r,h-.143,.061,.297,ash)
    ledge(b,l,r,h-.239,.137,.174,dark)
    ledge(b,l,r,h-.306,.043,.267,trim)
    const n=Math.max(1,Math.round(span/.296))
    if(style===4||style===5||style===1)for(let j=0;j<n;j++){
      const u=l+span*(j+.5)/n
      bead(b,u-.068,u+.068,h-.266,h-.139,.125,.262,trim)
    }
  }
  const bays=Math.round(span/width)
  for(let j=0;j<bays;j++)pediment(b,q,l+j*width,l+(j+1)*width,h+.076)
  for(let j=0;j<=bays;j++){
    const u=clamp(l+j*width,l+.15,r-.15)
    const height=style===2?.343:style===4?.442:.237
    const w=style===2?.357:.309
    b.box(u,h-.026,.048,w,height+.465,.427,trim)
    b.box(u,h+height*.5+.169,.027,w+.117,.081,.515,trim)
    if(!b.level){
      b.box(u,h+height*.5+.216,.018,w+.048,.039,.508,iron)
      if(style===5||style===3)b.pipe([u,h+.266,.052],[u,h+.652,.052],.113,trim,'paint',.031,8)
    }
  }
}

// A back wall behind the crest conceals the saw-tooth roof edge at every
// viewing angle. The front wall remains open for the windows below it.
function parapetBack(b,q,l,r,h,foot){
  b.face('plaster',q.body,[r,foot,-.314],[l,foot,-.314],[l,h,-.314],[r,h,-.314],null,[.283,.283,.851,.851])
  for(const x of [l,r]){
    b.face('plaster',q.body,[x,foot,.013],[x,foot,-.314],[x,h,-.314],[x,h,.013])
  }
}

export function characterFacade(b,e,p,front,low,start,wall,skin=null){
  if(!p.characterRow||!front||!front.street&&!front.units.some(q=>q.label)||e.w<3.04||e.w>43.18||wall>16.84)return false
  const q=palette(p),w=e.w,r=w*.5,l=-r
  let roof=wall
  if(skin)for(let i=0;i<=8;i++){
    const x=e.x+(e.u-e.x)*i/8,z=e.z+(e.v-e.z)*i/8
    roof=Math.max(roof,skin(x,z)-low)
  }
  const remaining=roof-start
  const rows=remaining>2.085?clamp(Math.round(remaining/3.698),1,4):0
  const h=roof+(rows?.143:.489)
  const count=clamp(Math.round((w-.175)/(q.early?2.447:2.628)),1,17)
  const dx=(w-.293)/count
  const dy=(h-start-.298)/Math.max(1,rows)
  const bounds={left:l,right:r,base:start,head:h,z:.021}
  if(!rows||dy<1.639){
    field(b,q,l,r,start,h)
  }else if(b.level>1){
    elevation(b,l,start,r,h,.014,p.form,p.salt,p.body,rows,count)
  }else{
    for(let k=0;k<rows;k++){
      const base=start+k*dy,ceil=k+1===rows?h:base+dy
      const height=clamp(dy*(q.early?.601:.658),1.064,2.236)
      const open=base+(dy-height)*.502
      const top=open+height
      field(b,q,l,r,base,open)
      field(b,q,l,r,top,ceil)
      let prior=l
      const seed=hash(e.cx+k,e.cz,p.seed)
      for(let j=0;j<count;j++){
        const middle=j===(count-1)*.5
        const u=l+.1465+(j+.5)*dx
        const target=q.early?height*.673:height*.789
        const width=Math.max(.813,Math.min(target*(middle?1.174:1),dx-(q.early?.82:.649),dx*.736))
        const x=u-width*.5,z=u+width*.5
        field(b,q,prior,x,open,top)
        room(b,q,u,open,top,width,hash(j,k,seed),bounds)
        prior=z
      }
      field(b,q,prior,r,open,top)
      if(k)ledge(b,l,r,base,.127,.213,q.trim)
    }
  }
  parapetBack(b,q,l,r,h,wall-.093)
  cap(b,q,l,r,h)
  if(b.level>1)return true
  const rail=h-.431
  const sides=[l+.159,r-.159]
  for(let j=1;j<count;j++){
    if(q.style%3!==1&&j%2!==0||j===count-1&&count%2!==0)continue
    sides.push(l+.1465+j*dx)
  }
  for(const x of sides)if(rail>start+.043){
    const width=Math.abs(x)>r-.391?.296:.186
    rib(b,x,start,rail,width,.206,q.trim)
    if(!b.level){
      for(const sign of [-1,1]){
        const u=x+sign*width*.314
        rib(b,u,start,rail,.031,.226,q.ash)
      }
      const col=q.early?q.trim:q.ash
      bead(b,x-width*.661,x+width*.661,rail-.177,rail-.061,.036,.267,col)
      bead(b,x-width*.796,x+width*.796,rail-.064,rail+.014,.143,.296,q.trim)
      if(rail>start+.716)bead(b,x-.149,x+.149,start,start+.217,.021,.238,q.trim)
    }
  }
  if(rows&&h>start+.84)ledge(b,l,r,start+.029,.138,.196,q.trim)
  recess(b,bounds,0,h-.397,w,.174,.387,.491)
  return true
}
