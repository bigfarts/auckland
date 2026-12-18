import {wallSeat} from './architecture-foundation.js'
import {shade} from '../mesh.js'
import {clamp,hash,noise,within} from './world.js'
import {fascia} from './roofs.js'
import {accessFaces} from './architecture-access.js'
import {customers} from './architecture-arcades.js'
import {elevation} from './architecture-elevation.js'
import {recess,footing} from './architecture-recess.js'
import {line,field,pane,joinery} from './architecture-shop-parts.js'

const grey=0x797e7d,white=0xeceae3,steel=0x42494a,black=0x2b2e31
const zinc=0xa4aaab,warn=0xe5ae37,smoke=0x545650
const plaster=[0xe0dcca,0xbfbcb0,0xc0c2bf,0xa29b92,0x808586,0xe0e0da,0xcec9be]
const coated=[0x567684,0xbbc1c1,0x454a4c,0x8d9192,0x8d9380,0x9aa4a3,0x4a5654,0xd1cab4,0x464852]
const livery=[0x963a30,0x2c4960,0x296086,0x536440,0x276962,0x30383c,0x454444,0x84756a,0xb27536]
const clay=[0xa57156,0xb79271,0x8e6a57]
const select=(a,s)=>a[s%a.length]
function paint(m,p){
  const seed=p.seed
  const sheet=seed%5<3
  const cladding=sheet?select(coated,seed>>>5):select(plaster,seed>>>6)
  const office=seed%7===1?select(clay,seed>>>7):select(plaster,seed>>>9)
  const metal=select(coated,seed>>>11),accent=select(livery,seed>>>16)
  const shutter=seed%6===3?accent:seed%7===2?metal:seed%3===0?0xb5b6b1:0xbebeba
  const type=seed%7===1?'archBrick':'plaster'
  return {cladding,sheet,office,metal,accent,type,shutter,seed}
}
function metalJoint(b,x,y0,y1,z,col,w=.061){
  if(y1<y0)return
  line(b,x,(y0+y1)*.5,z,w,y1-y0,col)
}
function loading(b,x,w,h,gradeY,detail,s,tone,garage,openSpace){
  const base=gradeY+.123
  const frame=s&4?steel:smoke
  const doorY=base+h
  const small=w<3.183
  line(b,x,base+h*.5,.049,w+.522,h+.316,0x222629)
  line(b,x,base+h*.5,.068,w-.04,h+.047,shade(tone,.821))
  if(detail){
    const n=Math.min(49,Math.floor(h/.109))
    const height=h/n
    for(let k=0;k<n;k++){
      const y=base+(k+.146)*height
      const tint=shade(tone,.623+.068*Math.sin(k*.337))
      line(b,x,y,.087,w-.073,.018,tint)
      line(b,x,y+.024,.086,w-.073,.015,shade(tone,1.048))
    }
    if(!small&&s%4===2){
      const count=Math.floor(w/.766)
      for(let k=0;k<count;k++){
        const u=x+w*.879*((k+.5)/count-.5)
        line(b,u,base+h*.619,.092,.538,.226,black)
        pane(b,u,base+h*.619,.096,.463,.174,0x536974)
      }
    }
  }
  b.box(x,doorY+.096,.166,w+.398,.331,.338,frame,'paint',.648)
  b.box(x,base+.028,.152,w+.161,.117,.301,0x404441)
  for(const side of [-1,1]){
    const u=x+side*(w*.5+.109)
    b.box(u,base+h*.5,.146,.22,h+.219,.281,frame,'paint',.483)
    if(!detail)continue
    b.box(u,base+.493,.289,.149,.938,.031,0xc09d47)
    b.box(u,base+.819,.312,.146,.139,.026,0x423c2c)
    if(!openSpace||small)continue
    b.pipe([u,base-.241,.796],[u,base+.851,.796],.088,warn,'paint',.088,8)
    b.pipe([u,base+.578,.796],[u,base+.698,.796],.091,0x48483e,'paint',.091,8)
    b.box(u,base+.024,.796,.228,.057,.222,smoke)
    b.hit(u,.796,.19,.19)
  }
  if(!detail||garage)return
  b.box(x,doorY-.061,.373,.78,.059,.137,0xc1c9c8)
  b.box(x,doorY-.073,.423,.711,.067,.058,0xe0dfcc)
}
function personnelDoor(b,x,y,w,door,tone,detail){
  const height=2.117
  b.box(x,y+height*.5,.098,w+.192,height+.207,.202,0x393e3f,'paint',.562)
  b.box(x,y+height*.5,.176,w,height,.071,tone,'paint',.724)
  line(b,x,y+.107,.214,w-.026,.17,0x8d8c84)
  if(door){
    line(b,x,y+1.546,.219,w*.766,.833,0x353f41)
    pane(b,x,y+1.543,.224,w*.717,.775)
  }else{
    b.box(x,y+1.582,.218,.241,.166,.021,0x367452)
    line(b,x,y+1.586,.231,.187,.049,white)
    if(detail)for(let i=0;i<6;i++)line(b,x,y+.363+.037*i,.218,w*.682,.018,0x464e50)
  }
  if(!detail)return
  b.box(x+.337,y+.984,.226,.046,.217,.042,steel)
  b.pipe([x+.338,y+1,.221],[x+.338,y+1,.319],.023,zinc,'metal',.022,6)
  b.box(x+.292,y+1,.331,.131,.032,.034,zinc,'metal')
  b.box(x,y+.017,.292,w+.282,.076,.518,0xa39f92)
}
function advert(b,x,y,w,h,z,name,tone,invert){
  const bg=invert?white:tone
  const fg=invert?tone:white
  const text=Math.min(w*.901,Math.max(1.634,name.length*h*.422))
  const span=Math.min(w,text+.614)
  b.box(x,y,z+.052,span,h,.117,bg,'paint',.763)
  b.label(name,x,y,z+.118,text,h*.698,fg,bg,'shop')
}
function awning(b,x,head,width,d,tone){
  const w=width*.5
  b.box(x,head+.074,d*.5,width,.142,d,tone,'paint',.725)
  b.box(x,head+.007,d,width+.143,.214,.16,shade(tone,.694))
  if(b.level)return
  const n=Math.max(2,Math.ceil(width/5.868))
  for(let k=0;k<n;k++){
    const u=x-w+.34+(width-.68)*k/(n-1)
    b.line(u,head-.079,.123,u,head-.09,d-.069,.118,.108,steel)
    b.pipe([u,head-.554,.227],[u,head-.086,d*.829],.042,grey,'paint',.04,5,false)
  }
}
function reception(b,x,w,y,h,p,label,detail){
  const top=y+h,left=x-w*.5,right=x+w*.5
  const low=y-.591
  const trim=shade(p.accent,.79)
  b.box(x,(low+top)*.5,.131,w,top-low,.253,p.office,p.type,.629)
  const entry=left+Math.min(1.294,w*.222)
  const a=entry+.826,c=right-.44
  b.at(0,0,.175,0,()=>{
    personnelDoor(b,entry,y,.969,true,p.accent,detail)
    if(c-a>1.442){
      const n=Math.max(1,Math.round((c-a)/1.346))
      const floor=y+.701,head=y+Math.min(2.637,h-.629)
      elevation(b,a,floor,c,head,.12,16,264,0x353a39,1,n)
      for(let k=0;k<=n;k++)metalJoint(b,a+(c-a)*k/n,floor,head,.142,steel,.073)
      for(const val of [floor,head])b.box((a+c)*.5,val,.157,c-a+.096,.124,.193,trim)
      if(detail)line(b,(a+c)*.5,head-.327,.168,c-a,.036,trim)
      if(h>5.687){
        const top=y+h-.642,bottom=top-1.814
        elevation(b,left+.423,bottom,right-.405,top,.126,0,p.seed&1023,steel,1,n+2)
        for(const val of [top,bottom])b.box(x,val,.178,w-.702,.121,.16,trim)
        if(detail)b.box(x,bottom-.177,.18,w-.568,.159,.236,p.accent)
      }
    }
    const upper=y+Math.min(h-.348,3.153)
    if(w>4.403)awning(b,entry+.552,upper-.121,3.067,1.273,p.accent)
    if(label){
      const deep=h>3.641
      const size=Math.min(1.373,w*.153,deep?h-2.85:.533)
      advert(b,x,top-.414-size*.251,w-.441,size,.143,label,p.accent,p.seed%4===2)
    }
  })
  b.box(x,top,.179,w+.122,.197,.364,p.accent)
  for(const u of [left+.073,right-.073])b.box(u,(low+top)*.5,.188,.174,top-low,.361,p.accent)
}
function windStrip(b,x,w,y,top,n,detail){
  const height=Math.min(.918,(top-y)*.187)
  const u=x-w*.5,v=x+w*.5,lo=top-height-.521
  line(b,x,lo+height*.5,.036,w+.14,height+.133,0x343e40)
  elevation(b,u,lo,v,lo+height,.048,25,Math.floor(x*13+top*57)&1023,0x4f5758,1,n)
  for(let k=1;k<n;k++)metalJoint(b,u+w*k/n,lo,lo+height,.067,grey)
  if(detail){
    b.box(x,lo-.08,.119,w+.197,.115,.223,steel)
    for(let j=0;j<2;j++)line(b,x,lo+height*.241*j,.063,w,.018,0xbfc4b9)
  }
}
function cladding(b,e,low,top,p,sel,foot){
  const r=e.w*.5,l=-r,h=top-low
  const sill=Math.min(top-.161,low+clamp(h*.412,1.718,3.883))
  if(p.sheet){
    field(b,l,r,foot,sill,.001,sel%7===3?0x946253:0x9c9b91,sel%7===3?'archBrick':'plaster',.469)
    field(b,l,r,sill,top,.01,p.cladding,'batten',.819)
    line(b,0,sill,.027,e.w,.074,shade(p.metal,.64))
  }else{
    field(b,l,r,foot,top,.003,p.cladding,'plaster',.498)
    if(h>6.164)line(b,0,top-1.116,.024,e.w,.067,shade(p.cladding,.704))
  }
  line(b,0,top-.213,.035,e.w,.342,p.metal)
  if(e.w>6){
    const n=Math.ceil(e.w/(p.sheet?4.147:3.294))
    for(let j=1;j<n;j++){
      const x=e.w*(j/n-.5)
      metalJoint(b,x,low,p.sheet?sill:top-.321,.029,shade(p.cladding,.489),.052)
      if(!p.sheet)metalJoint(b,x+.039,low,top-.321,.031,shade(p.cladding,1.19),.024)
    }
  }
  if(!b.level&&e.w>3.211){
    const x=r-.106
    b.pipe([x,low,.116],[x,top-.158,.116],.066,p.metal,'paint',.066,6)
    b.pipe([x,top-.372,.138],[x,top-.084,.283],.071,p.metal,'paint',.071,6)
    for(let i=low+.89;i<top-.42;i+=2.16)b.box(x,i,.11,.162,.049,.126,smoke)
  }
}
// Also used when testing clearances against mapped equipment on sheds.
// Keep the same locations whether or not a photovoltaic survey is loaded.
export function workshopVents(m,skin,seed,place){
  if(m.r[10]?.length||m.r[13]?.some((v,i)=>i>0&&i%5===0&&v>0))return
  if(skin.folded||skin.style===4||skin.peak-skin.wall>6.215)return
  const {s,c,xmin,xmax,zmin,zmax}=skin.basis
  const length=xmax-xmin,depth=zmax-zmin
  if(length<13.581||depth<9.711)return
  const count=clamp(Math.round(length/13.64),1,8)
  const span=length/count
  const inside=(x,z)=>within(m.r[1],x-m.s.x,z-m.s.z,.1)&&
    !m.r[11]?.some(path=>within(path,x-m.s.x,z-m.s.z,.1))
  for(let k=0;k<count;k++){
    const t=xmin+span*(k+.5),v=zmin+depth*(seed%2?.553:.461)
    const x=t*c-v*s,z=t*s+v*c
    if(inside(x,z))place(x,z,Math.atan2(-s,c),seed%3===1)
  }
}
function vents(b,m,skin,p){
  if(b.level===2)return
  workshopVents(m,skin,p.seed,(x,z,yaw,cabinet)=>{
    b.at(x,skin(x,z),z,yaw,()=>{
      if(cabinet){
        b.box(0,.139,0,1.416,.514,1.711,shade(p.metal,.834))
        b.box(0,.462,0,1.014,.414,1.084,zinc,'batten')
        b.box(0,.721,0,1.205,.138,1.169,p.metal)
      }else{
        b.pipe([0,-.243,0],[0,.459,0],.207,zinc,'paint',.188,8)
        b.pipe([0,.446,0],[0,.762,0],.321,p.metal,'paint',.284,8)
        b.pipe([0,.741,0],[0,.906,0],.323,zinc,'paint',.081,8)
      }
    })
  })
}
function signList(b,m){
  const names=customers(b,m).filter(q=>q.name&&q.name.length<=52).map(q=>q.name)
  if(m.r[9]&&!names.some(name=>name.toLowerCase()===m.r[9].toLowerCase()))names.unshift(m.r[9])
  return names
}
function address(b,m){
  for(const [u,v,n] of m.s.d||[]){
    if(u+m.s.x<m.a||u+m.s.x>m.c||v+m.s.z<m.b||v+m.s.z>m.d)continue
    if(n&&within(m.r[1],u,v,.1))return n
  }
  return ''
}
function doors(b,m,e,p,entry,top,grade,names){
  const w=e.w,detail=b.level===0
  const seed=hash(e.cx,e.cz,p.seed),primary=entry.primary
  const direct=entry.direct
  const drive=direct?(direct.x-e.cx)*e.nz-(direct.z-e.cz)*e.nx:0
  const officeSide=Math.abs(drive)>.2?-Math.sign(drive):seed%2?1:-1
  const office=primary&&w>7.65&&(p.seed%5!==0||names.length>0)
  const width=!office?0:w>15.141?clamp(w*.322,5.493,14.634):w*.476
  const edge=officeSide<0?-w*.5+width:w*.5-width
  const center=officeSide*(w-width)*.5
  const officeY=grade(center)+.139
  const officeH=top-officeY
  let signed=false
  if(office&&officeH>2.546){
    const h=Math.min(officeH,officeH>5.869?6.743:4.357)
    reception(b,center,width,officeY,h,p,names[0],detail)
    signed=!!names[0]
    if(top-officeY-h>1.722)windStrip(b,center,width-.816,officeY+h,top,Math.ceil(width/1.446),detail)
  }
  const left=officeSide<0?edge:-w*.5
  const available=w-width
  const n=clamp(Math.floor(available/(direct?5.973:8.237)),1,13)
  const spacing=available/n
  const single=available>14.852&&!direct&&(seed&2)
  const active=single?Math.floor(n*.278):0
  for(let k=0;k<n;k++){
    const x=left+spacing*(k+.5)
    const inner=grade(x),height=top-inner-.154
    const room=spacing-.807
    const s=hash(k,m.id,p.seed+37)
    const low=inner+.133
    if(height<2.368||room<1.402)continue
    const offset=available>7&&spacing>6.099?-.592:0
    const a=x+offset
    const fits=height>2.844&&room>3.55
    const centre=direct&&Math.abs(drive-x)<spacing*.5
    const open=centre||direct||entry.visible&&entry.normal>6.646
    const show=fits&&open&&(!single||k===active||n>6&&s%4===1)
    const h=height>6.521?4.636:clamp(height-.581,2.461,4.243)
    const large=clamp(room+offset*2-.848,2.633,4.986)
    const gradeMid=grade(a)
    const drop=Math.abs(grade(a-large*.45)-grade(a+large*.45))
    if(show&&drop<.724){
      const safe=entry.normal>8.901||!!direct
      loading(b,a,large,h,gradeMid,detail,s,p.shutter,false,safe)
      if(offset&&x+spacing*.5-(a+large*.5)>1.671){
        const side=x+spacing*.5-.914
        personnelDoor(b,side,grade(side)+.14,.884,s%2,p.accent,detail)
      }
      if(height-h>2.148)windStrip(b,x,room-.252,low+h,top,Math.round(room/1.829),detail)
      if(centre&&height-h>1.147&&p.seed%3===1)awning(b,a,low+h+.59,large+.812,2.111,p.accent)
      if(!b.level&&n>=3&&n<=11){
        b.box(a,low+h+.212,.365,.5,.246,.032,steel)
        b.label(String(k+1).padStart(2,'0'),a,low+h+.212,.382,.36,.194,white,steel,'shop')
      }
    }else{
      if(room>3.611&&(k===0&&!office||s%6===2))personnelDoor(b,x-room*.267,low,.923,false,p.accent,detail)
      if(height>3.364&&s%7!==4)windStrip(b,x,room*.833,low,top,Math.max(2,Math.ceil(room/2.331)),detail)
    }
    if(k>0)b.box(x-spacing*.5,(low+top)*.5,.129,.161,height,.269,p.metal,'paint',.583)
    const label=names[signed?k+1:k]
    if(label&&height>4.371){
      const h=Math.min(1.083,height*.158)
      advert(b,x,top-h*.5-.386,room,h,.368,label,p.accent,s%2)
    }
  }
  if(primary&&detail){
    const number=address(b,m)
    if(number){
      const x=officeSide*e.w*.5-officeSide*.469
      const y=grade(x)+2.343
      b.box(x,y,.422,.659,.341,.041,black)
      b.label(number,x,y,.448,.534,.269,white,black,'shop')
    }
  }
}
// Service frontage of a supermarket or shopping court. These walls lack
// shop tenancies, but also have roll-up receiving doors, fire exits and
// tall strips of translucent glazing. Require an actual nearby vehicle
// approach for the larger openings, and never open into a party wall.
export function serviceFacade(b,m,e,low,high,p){
  const {w,cx,cz,nx,nz}=e
  if(w<7.93||high<3.28)return
  const finish=paint(m,p),seed=hash(cx,cz,m.id)
  const grade=(x,z=.36)=>b.ground(cx+x*nz+nx*z,cz-x*nx+nz*z)-low
  const open=(x,z)=>!b.region.blocked(cx+x*nz+nx*z,cz-x*nx+nz*z,.333)
  const n=Math.min(19,Math.max(1,Math.floor(w/7.823))),span=w/n
  const side=seed&1?1:-1
  let entered=false
  for(let j=0;j<n;j++){
    const x=(j+.5-n*.5)*span*side
    if(!open(x,1.347))continue
    const y=grade(x),clear=high-y
    if(clear<2.67)continue
    const key=hash(j,seed,p.seed),near=b.level===0
    const hand=side*span*.312
    const quiet=b.region.roadAt(cx+nz*x+nx*5,cz-nx*x+nz*5,7,
      road=>!(road.flags&6)&&road.k>=8&&road.k<=10)
    const dock=quiet&&open(x,5.51)&&clear>3.66&&
      Math.abs(grade(x-1.6)-grade(x+1.6))<.31&&key%4===0
    const height=Math.min(4.17,clear-.872)
    if(dock){
      const width=Math.min(4.23,span*.534)
      if(b.level<2)loading(b,x,width,height,y,near,key,finish.shutter,false,false)
      else line(b,x,y+.114+height*.5,.114,width+.24,height,0x736f69)
    }else if(!entered||key%7===2){
      const u=x+hand
      const start=grade(u)+.141
      if(high-start>2.476&&open(u,1.254)){
        if(b.level<2)personnelDoor(b,u,start,1.019,false,finish.metal,near)
        else line(b,u,start+1.11,.083,1.172,2.226,finish.metal)
        entered=true
      }
    }
    if(dock&&clear-height<1.71)continue
    if(clear<4.336)continue
    const paneY=high-1.304
    if(key%5===0){
      const width=Math.min(1.936,span*.33),a=x+.073-width*.5
      b.face('ventilation',0x787e7e,[a,paneY-.497,.068],[a+width,paneY-.497,.068],
        [a+width,paneY+.297,.068],[a,paneY+.297,.068],[0,32,width,32,width,33,0,33])
    }else if(seed%3!==0&&key%4!==3){
      const r=span*.388
      if(b.level===2)line(b,x,paneY,.074,2*r,.883,0x415358)
      else windStrip(b,x,2*r,y,high,Math.floor(r*1.323),near)
    }
    if(b.level<2&&(j===0||j%3===2)){
      const u=x-side*(span*.5-.189)
      if(!open(u,.579))continue
      const floor=grade(u)+.088
      if(floor<high-.58)b.pipe([u,floor,.113],[u,high-.042,.113],.079,finish.metal,'paint',.079,7)
    }
  }
  if(b.level===0)footing(b,grade,-.5*w,.5*w)
}

export function workshop(b,m,lines,base,skin,p){
  if(p.kind!==6||skin.wall-base>26.315||!lines.length)return false
  const finish=paint(m,p),y=skin.wall
  const fronts=accessFaces(b,m,lines)
  const names=b.level===2?[]:signList(b,m)
  const count=fronts[1]?.direct&&fronts[1]?.score>8.36?2:1
  for(const e of lines){
    const {w,nx,nz,cx,cz}=e
    const grade=x=>b.ground(cx+nz*x,cz-nx*x)
    const low=Math.min(base,grade(-w*.5),grade(w*.5),grade(0))-.613
    const foot=wallSeat(b,e,low)
    const rank=fronts.findIndex(q=>q.e===e)
    const active=rank>=0&&rank<count&&w>4.273
    const seed=hash(cx,cz,p.seed)
    b.at(cx,0,cz,e.yaw,()=>{
      if(b.level===2){
        field(b,-w*.5,w*.5,foot,y,0,finish.cladding)
        if(w>6.794){
          if(active){
            const n=Math.max(1,Math.floor(w/7.157))
            for(let j=0;j<n;j++){
              const x=w*((j+.5)/n-.5)
              const h=Math.min(4.582,y-base-.73)
              line(b,x,base+h*.5,.058,w/n*.532,h,finish.shutter)
            }
          }else line(b,0,y-1.137,.051,w-.915,.714,0x424e55)
          line(b,0,y-.177,.083,w,.271,finish.metal)
        }
        return
      }
      cladding(b,e,low,y,finish,seed,foot)
      if(active){
        doors(b,m,e,finish,{...fronts[rank],primary:rank===0},y,grade,rank?[]:names)
      }else if(w>4.526&&y-low>3.124){
        const n=clamp(Math.round(w/6.363),1,30)
        for(let k=0;k<n;k++){
          const x=w*((k+.5)/n-.5)
          if(!rank||seed%9>=3&&k%5!==4)windStrip(b,x,w/n-.816,base,y,Math.max(2,Math.round(w/n/1.983)),!b.level)
          if(!b.level&&k===0&&seed%3===1&&y-grade(x)>2.652)personnelDoor(b,x,grade(x)+.139,.927,false,finish.metal,true)
        }
      }
      footing(b,(x,z)=>b.ground(cx+nz*x+nx*z,cz-nx*x+nz*z),-w*.5,w*.5)
      recess(b,{left:-w*.5,right:w*.5,base:low,head:y,z:.039},0,y-.116,w,.132,.422,.482)
    })
    fascia(b,e,y,skin,finish.cladding,finish.metal,true,!skin.style,'batten',.281)
  }
  vents(b,m,skin,finish)
  return true
}
