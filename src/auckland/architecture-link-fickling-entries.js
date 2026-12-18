import {plate,room,shelves,sill,field} from './architecture-public-foyer.js'
import {porticoLight} from './night-lamps-portico.js'
import {ficklingAxes,ficklingPoint,centre,halfWalk,gate,hall,hallFloor,upperFloor} from './architecture-link-fickling-plan.js'

const cedar=0x80513a,redwood=0x673620,oak=0xa87857,camphor=0xaa8059,ink=0x272829
const steel=0xb6b6ad,grey=0x8e908f,white=0xe3dfd5,ash=0xc5bfb3,concrete=0xa89f96
const green=0x96ae31,lead=0x303236,soil=0x443731
const theta=ficklingAxes[2]
function place(b,u,v,angle,fn){
  const [x,z]=ficklingPoint(u,v)
  b.at(x,0,z,angle-theta,fn)
}

function lamp(b,x,y,z,floor,yaw,power){
  b.pipe([x,y,z],[x,y+.026,z],.109,grey,'metal',.111,12)
  b.pipe([x,y-.006,z],[x,y,z],.092,0xffe4b9,'archLantern',.094,12)
  const lens=b.worldPoint(x,y-.024,z)
  // Across the entrance the cedar baffles narrow the light. Use the
  // full height above this part of the sloping passage, softening the
  // first row at the open end where less of it bounces off the walls.
  porticoLight(b,lens.x,lens.y,lens.z,floor,yaw+Math.PI/2,power)
}

function warmRoom(b,l,r,floor,top,depth,key,books,yaw,power){
  room(b,l,r,floor,top,depth,key,books)
  // room() centres its fixtures at 63% of the interior depth.
  // A second fixture in the meeting room lights the reading table.
  if(b.level>1||b.level===1&&!books)return
  const n=Math.max(1,Math.round((r-l)/2.311))
  for(let i=0;i<n;i++){
    const c=b.worldPoint(l+(r-l)*(i+.5)/n,top-.054,-.63*depth)
    porticoLight(b,c.x,c.y,c.z,floor,yaw,power)
  }
}

// Two layers of glazing and a real room at the end of each approach.
// Display furniture also gives light through the glass after dusk.
function desk(b,w,y,h,library){
  const accent=library?green:cedar
  const key={use:library?'library':'hall',material:'batten',seed:4021634,accent}
  const d=3.015
  warmRoom(b,-w,w,y,h,d,key,library,library?-theta:-Math.PI/2-theta,1.082)
  if(!b.level){
    if(library)shelves(b,-w+.088,.284,y,h,d,key)
    for(let i=0;i<3;i++){
      const x=library?.545+i*.245:-.329+i*.329
      b.box(x,y+1.547,.034-d,.204,.294,.019,0xd4cbb9)
      b.box(x,y+1.602,.047-d,.192,.106,.009,accent)
      for(let j=0;j<3;j++)b.box(x,y+1.508-j*.033,.047-d,.162,.012,.013,grey)
    }
    b.box(.481,y+.449,-1.978,1.398,.892,.448,camphor)
    b.box(.481,y+.926,-1.943,1.446,.062,.519,white)
    b.box(.389,y+1.152,-1.93,.345,.241,.036,ink)
    b.box(.389,y+1.009,-1.93,.054,.19,.055,ink)
    b.box(-.147,y+.011,-.634,1.597,.019,.928,lead)
  }
  plate(b,-w,w,y+.018,h-.041,.003,0x75898c)
  for(const x of [-w,-.893,0,.893,w])sill(b,x,.5*(y+h),.049,h-y,.093,lead)
  for(const c of [y+.053,y+2.279,h-.046])sill(b,0,c,2*w,.087,.14,lead)
  if(!b.level){
    // Frosted safety band, with a second, staggered row at the civic
    // entry where the published photographs show gold leaf motifs.
    for(let i=-8;i<=8;i++){
      const x=i*.141
      if(library)field(b,x-.031,x+.031,y+.98,y+1.039,.025,0xcfccc2)
      else{
        for(let j=0;j<2;j++){
          const u=x+(j-.5)*.046,h=y+.894+.146*j,s=(i+2*j)%3===0?-1:1
          b.face('paint',j?0xb69343:0xc0b488,[u-.04*s,h-.052,.026],[u+.027*s,h-.017,.026],
            [u+.049*s,h+.067,.026],[u-.019*s,h+.039,.026])
        }
      }
    }
    b.box(0,y+2.273,.09,1.936,.141,.169,ink)
    b.box(0,y+2.287,.204,.227,.074,.059,lead)
    b.label(library?'MT ROSKILL LIBRARY':'FICKLING CONVENTION CENTRE',0,y+2.525,.052,
      library?1.82:2.262,.132,white,0,'vinyl')
  }
}

function upper(b,f){
  const u=centre,l=u-halfWalk,r=u+halfWalk
  const a=-6.623,d=1.174
  const H=v=>82.707+.042*(v+5.855)
  const C=v=>H(v)-.298
  const y=upperFloor
  for(const [v,z] of [[a,0],[0,gate]]){
    const edge=(x,t,h=0)=>[x,y(x,t)+h,t]
    const L=l-.256,R=r+.256
    f.face(ash,edge(L,v),edge(L,z),edge(R,z),edge(R,v),22)
    f.face(lead,edge(L,v,-.379),edge(R,v,-.379),edge(R,z,-.379),edge(L,z,-.379))
    for(const h of [L,R])f.face(white,edge(h,v),edge(h,v,-.38),edge(h,z,-.38),edge(h,z),22)
  }
  // The deep fascia continues along both white concrete upstands.
  const l1=l-.443,r1=r+.443
  f.face(white,[l1,H(a),a],[l1,H(d),d],[r1,H(d),d],[r1,H(a),a],27)
  f.face(ash,[l1,C(a),a],[r1,C(a),a],[r1,C(d),d],[l1,C(d),d])
  for(const x of [l1,r1])f.face(white,[x,H(a),a],[x,H(d),d],[x,C(d),d],[x,C(a),a])
  f.face(ink,[l1,C(d),d],[r1,C(d),d],[r1,H(d),d],[l1,H(d),d])
  for(const side of [-1,1]){
    const e=u+side*(halfWalk+.048)
    const p=(v,h)=>[e,y(e,v)+h,v]
    f.face(white,p(a,-.334),p(d,-.334),p(d,.898),p(a,.898),22)
    f.line(p(a,.886),p(d,.886),.079,white,.236)
    if(f.far)continue
    for(let i=0;i<=23;i++){
      const v=a+.048+(d-a-.123)*i/23
      const base=y(e,v)
      const shade=i%3===1?redwood:cedar
      f.box(e+side*.128,base+.153,v,.16,C(v)-base-.15,.086,shade)
      if(b.level===0)f.box(e-side*.019,base+.923,v,.132,C(v)-base-.92,.084,shade)
    }
    f.line(p(a,.084),p(d,.084),.125,white,.13)
    f.line(p(a,.77),p(d,.77),.036,steel,.055)
    for(let i=0;i<3;i++){
      const v=d+(gate-d)*i/2
      f.line(p(v,-.04),p(v,.964),.048,lead)
    }
    for(const h of [.092,.938])f.line(p(d,h),p(gate,h),.042,lead)
    if(b.level<2)for(let i=1;i<17;i++){
      const v=d+(gate-d)*i/17
      f.line(p(v,.09),p(v,.939),.018,lead)
    }
  }
  if(f.far){
    f.glass(lead,0,3,1,[l,79.414,a],[r,79.414,a],[r,82.417,a],[l,82.417,a])
    return
  }
  place(b,u,a,0,()=>{
    desk(b,halfWalk,upperFloor(u,a),82.433,true)
    if(b.level>1)return
    for(let i=0;i<3;i++){
      const v=-5.574+i*2.769
      lamp(b,0,C(v)-.046,v-a,upperFloor(u,v),-theta,i===2?1.008:1.181)
    }
    for(let i=0;i<21;i++){
      const v=a+.362+.454*i
      b.box(0,y(u,v)+.001,v-a,2*halfWalk,.005,.008,0x877f73)
    }
    for(let i=-2;i<3;i++){
      const x=.5*i
      b.line(x,y(u+x,a)+.003,0,x,y(u+x,gate)+.003,gate-a,.006,.008,0x968e82)
    }
    b.label('MT ROSKILL LIBRARY',0,C(d)+.131,d-a+.012,2.054,.156,white,0,'vinyl')
  })
}

function lower(b,f){
  const a=-16.797,d=-9.048,w=1.64,h=hall
  const y=t=>79.336-.022*(t-d)
  const roof=(q,t,o=0)=>[q,y(q)+o,h+t]
  const edge=(q,t,o=0)=>[q,hallFloor(q)+o,h+t]
  const g=-17.751
  f.face(concrete,edge(g,-1.54),edge(g,1.54),edge(d,1.54),edge(d,-1.54),22)
  for(const side of [-1,1]){
    const v=h+side*w
    f.face(ash,edge(g,side*1.54),edge(g,side*1.54,-.311),edge(d,side*1.54,-.311),edge(d,side*1.54))
    f.line(roof(a,side*w,-.098),roof(d,side*w,-.098),.241,ink,.214)
    if(f.far)continue
    for(let i=0;i<24;i++){
      const x=a+(d-a-.218)*i/23
      f.box(x,hallFloor(x),v,.083,y(x)-hallFloor(x)-.119,.231,i%4?redwood:cedar)
    }
  }
  f.face(lead,roof(a,-w),roof(a,w),roof(d,w),roof(d,-w),27)
  f.face(oak,roof(a,-w,-.205),roof(d,-w,-.205),roof(d,w,-.205),roof(a,w,-.205))
  f.line(roof(a,-w,-.1),roof(a,w,-.1),.218,ink,.172)
  // Shallow raised garden runs along the southerly edge of the lobby.
  f.box(-14.734,75.349,-11.098,3.955,.477,2.585,soil)
  for(const z of [-12.425,-9.767])f.box(-14.734,75.413,z,4.053,.458,.077,lead,grey)
  for(const x of [-16.752,-12.719])f.box(x,75.413,-11.097,.089,.458,2.677,lead,grey)
  if(f.far){
    f.glass(lead,0,3,1,[d,75.826,h-w],[d,75.826,h+w],[d,79.137,h+w],[d,79.137,h-w])
    return
  }
  place(b,d,h,-Math.PI/2,()=>{
    desk(b,1.53,hallFloor(d),79.114,false)
    if(b.level>1)return
    for(let i=0;i<3;i++){
      const x=a+1.414+1.944*i
      for(const k of [-1,1])lamp(b,k*.707,y(x)-.249,d-x,hallFloor(x),-Math.PI/2-theta,i===0?.592:.844)
    }
    for(let i=0;i<16;i++){
      const x=g+.481+i*.527
      b.box(0,hallFloor(x)+.002,d-x,3.051,.004,.008,0x837e77)
    }
    b.label('FICKLING CONVENTION CENTRE',0,y(a)-.114,d-a+.095,2.68,.121,white,0,'vinyl')
  })
}


// A low display case and reading table are visible from the picnic
// terrace, at the bottom of the bright orange slot. Keep the room
// behind the full-height mullions clear of the external stairwell.
export function courtRoom(b){
  place(b,0,-38.318,Math.PI,()=>{
    const l=6.174,r=11.192,y=75.829,h=78.523,d=3.132
    const key={use:'library',material:'batten',seed:4021634}
    warmRoom(b,l,r,y,h,d,key,true,Math.PI-theta,.911)
    plate(b,l,r,y,h,.008,0x708088)
    for(let i=0;i<5;i++)sill(b,l+(r-l)*i/4,.5*(y+h),.063,h-y,.12,lead,.049)
    sill(b,(l+r)/2,y+.05,r-l,.103,.141,lead)
    sill(b,(l+r)/2,h-.05,r-l,.103,.141,lead)
    b.box(l+1.151,y+.43,-.577,2.097,.846,.42,oak)
    field(b,l+.14,l+2.11,y+.084,y+.793,-.351,0x352c25)
    for(let i=0;i<2;i++){
      const a=y+.091+i*.349
      b.box(l+1.13,a,-.341,1.976,.027,.073,camphor)
      for(let j=0;j<27;j++){
        const x=l+.168+j*.0717
        const tint=[0x91543a,0x5f847f,0x9f9a8c,0xbdb5a1,0x345661,0x544e37][(29*j+31*i)%6]
        const head=a+.223+.013*((i+3*j)%7)
        field(b,x,x+.064,a+.016,head,-.318,tint)
        if(!b.level)field(b,x,x+.063,head-.041,head-.027,-.314,white)
      }
    }
    const x=r-1.292
    b.box(x,y+.718,-1.427,1.86,.059,.713,camphor)
    for(const sign of [-1,1]){
      b.box(x+sign*.736,y+.341,-1.427,.053,.689,.63,steel)
      const u=x+sign*.443
      b.box(u,y+.418,-2.082,.483,.071,.495,grey)
      b.box(u,y+.653,-2.29,.471,.414,.071,steel)
      for(const leg of [-1,1])b.box(u+.174*leg,y+.203,-2.016,.042,.421,.045,steel)
    }
  })
}

export function ficklingEntries(b,f){
  upper(b,f)
  lower(b,f)
}
