// The two giant-order fronts opposite one another on O’Connell.
// https://www.heritage.org.nz/list-details/106/106
// https://commons.wikimedia.org/wiki/Category:General_Buildings,_Auckland
// https://www.barneslockhart.com/ah-restore
// https://www.boffamiskell.co.nz/projects/o-connell-street-upgrade
import {field,sill} from './architecture-public-foyer.js'
import {elevation} from './architecture-elevation.js'
import {cornice} from './architecture-public-vulcan.js'
import {pavement,archway,surround,glassBay,trim,wall} from './architecture-public-oconnell-fronts.js'
import {adminUplights,generalUplights,generalFace} from './architecture-public-oconnell-plan.js'

const stone=0xd6cbb5,light=0xe3d7c1,shade=0xbdb09c,cream=0xddd3be
const sand=0xd0bc9b,shell=0xe1d1af,bronze=0x927243,grey=0x696861
const black=0x272523,ink=0x32332f,dark=0x524139,clay=0x9c9180

function floorLights(b,spots){
  if(b.level>1)return
  for(const x of spots){
    const a=pavement(b,x,.427)
    if(!b.level)b.pipe([x,a-.046,.427],[x,a+.01,.427],.134,grey,'metal',.131,11)
    b.pipe([x,a+.011,.427],[x,a+.017,.427],.101,0x8d795f,'archBeacon',.101,b.level?6:11)
  }
}
function tallPane(b,x,w,a,h,salt,tint,subdivide){
  const l=x-w*.5,r=x+w*.5
  glassBay(b,l,r,a,h,-.199,salt,tint)
  if(b.level>1)return
  surround(b,l,r,a,h,-.203,tint)
  const n=subdivide?3:2
  for(let i=0;i<=n;i++){
    const x=l+w*i/n
    field(b,x-.033,x+.033,a,h,-.101,black)
  }
  for(const band of [a+.066,h-.069,h-(h-a)*.344])field(b,l,r,band-.047,band+.047,-.104,black)
  if(!b.level){
    if(subdivide){
      const y=a+(h-a)*.678
      for(const d of [-1,1])b.beam(x,y,x+d*w*.421,h-.061,-.107,.037,.037,ink)
    }
    b.box(x,a-.064,.012,w+.131,.116,.214,shade,'plaster',.673)
  }
}

function ionic(b,x){
  const a=9.677,h=16.487,n=b.level?9:22
  b.box(x,9.574,.178,.972,.492,.67,sand,'plaster',.696)
  b.pipe([x,a,.109],[x,h,.109],.381,cream,'plaster',.338,n,false)
  for(const y of [a+.142,a+.204,h-.073,h+.104]){
    const upper=y>h-.153
    b.pipe([x,y-.046,.109],[x,y+.05,.109],upper?.391:.434,shell,'plaster',upper?.391:.419,n,false)
  }
  if(b.level>1)return
  b.box(x,h+.326,.133,1.19,.147,.838,shell,'plaster',.688)
  b.box(x,h+.135,.187,.746,.254,.521,light,'plaster')
  for(const d of [-1,1]){
    const cx=x+d*.356
    b.pipe([cx,h+.111,.274],[cx,h+.111,.582],.187,shell,'plaster',.193,12)
    if(!b.level){
      b.pipe([cx,h+.111,.584],[cx,h+.111,.604],.101,shade,'plaster',.101,12)
      b.pipe([cx,h+.111,.605],[cx,h+.111,.616],.051,light,'plaster',.047,9)
    }
  }
  if(!b.level){
    for(let i=-5;i<=5;i++){
      const t=i*.242,c=Math.cos(t),s=Math.sin(t)
      const A=[x+s*.383,a+.289,.109+c*.383],B=[x+s*.338,h-.142,.109+c*.338]
      b.pipe(A,B,.014,light,'plaster',.012,5,false)
    }
  }
}
function medallion(b,x,y){
  // The two Alliance Assurance medallions are carved Oamaru stone.
  // Both depict a castle on a rock, now heavily weathered.
  // https://haydnrollett.co.nz/projects/administrator-house
  const n=b.level?8:20
  const relief=(z,r,col)=>b.at(x,y,z,0,()=>b.disc(0,0,0,r,col,'plaster',n),Math.PI*.5)
  b.pipe([x,y,.025],[x,y,.143],.551,clay,'plaster',.473,n,false)
  relief(.143,.473,0xaf8862)
  if(b.level)return
  relief(.148,.421,0x967252)
  relief(.154,.383,0xad8d69)
  for(const t of [-1,0,1]){
    const u=x+t*.166,h=y+(t?.12:.217)
    const foot=y-.154
    trim(b,u-.062,u+.062,foot,h,.203,0xc49869,.057)
    field(b,u-.027,u+.026,h-.141,h-.061,.206,0x876346)
    field(b,u-.089,u+.088,h-.032,h+.018,.209,0xcda478)
    for(const i of [-1,0,1]){
      const v=u+i*.069
      field(b,v-.019,v+.019,h+.013,h+.053,.209,0xc8a171)
    }
    const v=u*.98+x*.02
    b.face('plaster',clay,[v-.123,y-.247,.178],[v+.124,y-.236,.178],
      [v+.082,y-.096,.193],[v-.074,y-.116,.193])
  }
  field(b,x-.054,x+.054,y-.137,y-.047,.214,0x815a3c)
  field(b,x-.239,x+.239,y-.19,y-.118,.195,0xca9f74)
}
export function administrator(b,w){
  const l=-w*.5,r=-l
  wall(b,w,7.132,18.443,stone)
  field(b,l,r,7.132,18.461,-.274,shell)
  const base=9.673,middle=13.383
  for(const d of [-1,1]){
    const x=4.001*d,y=pavement(b,x)
    const a=x-.782,c=x+.782
    for(const [u,v] of [[x-1.249,a],[c,x+1.249]]){
      field(b,u,v,7.41,17.511,.025,stone)
    }
    field(b,a,c,7.41,y,.032,grey)
    tallPane(b,x,1.565,y,12.536,37+d,stone)
    tallPane(b,x,1.565,14.146,16.414,14+d,stone)
    field(b,a,c,12.538,14.144,.036,shell)
    field(b,a,c,16.417,17.62,.036,stone)
    field(b,d<0?l:x+1.241,d<0?x-1.241:r,7.32,17.73,.012,stone)
    field(b,x-.797,x+.797,y+.053,y+.181,-.081,black)
    b.box(x,y-.037,.018,1.714,.14,.329,shade,'kerb')
    if(b.level<2){
      trim(b,x-.944,x+.944,12.423,12.635,.191,light,.268)
      medallion(b,x,13.316)
      for(const s of [-1,1])sill(b,x+s*.104,y+.926,.043,.634,.061,bronze,-.058)
      b.box(x+d*1.037,y+1.463,.082,.362,.548,.107,bronze,'metal')
    }
  }
  for(let i=-1;i<=1;i++){
    const x=i*1.609
    for(const [a,h] of [[9.83,12.617],[14.022,16.448]]){
      tallPane(b,x,1.328,a,h,419+i*7+Math.round(a),sand)
      for(const d of [-1,1]){
        const u=x+d*.748
        field(b,u-.085,u+.085,a-.099,h+.047,0,light)
      }
    }
  }
  for(const [a,h] of [[7.28,base],[base,9.83],[12.617,14.022],[16.448,17.812]]){
    trim(b,-3.248,3.248,a,h,a<base?.214:.057,a<base?clay:shell,.223)
  }
  trim(b,-3.38,3.38,9.486,base,.432,stone,.454)
  trim(b,-3.19,3.19,middle+.326,middle+.466,.143,cream,.162)
  trim(b,-3.19,3.19,middle-.308,middle-.203,.146,cream,.16)
  for(const x of [-2.715,2.715])ionic(b,x)
  if(b.level<2){
    b.label('ADMINISTRATOR   HOUSE',0,13.407,.069,3.976,.353,ink,shell,'vinyl')
    for(let k=1;k<14;k++){
      const h=8.82+k*.609
      for(const d of [-1,1]){
        const x=d*5.251
        field(b,x-.342,x+.342,h-.009,h+.009,.037,0xb39e7d)
        if(!b.level){
          const dx=x+(k%2?.124:-.163)
          field(b,dx-.008,dx+.008,h-.609,h,.036,0xb39e7d)
          const band=d*3.017
          field(b,band-.168,band+.168,h-.009,h+.009,.039,shade)
        }
      }
    }
    if(!b.level)for(let k=0;k<38;k++){
      const x=w*((k+.5)/38-.5)
      b.box(x,17.612,.182,.142,.114,.201,light)
    }
  }
  field(b,l,r,17.448,18.462,0,shell)
  for(const [h,col] of [[16.946,light],[17.796,light],[18.227,shell]])cornice(b,w,h,col,h<17?.074:.136)
  b.box(0,18.518,0,5.178,.314,.339,stone,'plaster')
  floorLights(b,adminUplights)
}

function order(b,x,y,h,side){
  const w=side?.541:.631
  trim(b,x-w*.5,x+w*.5,y,h,.177,stone,.264)
  if(b.level>1)return
  trim(b,x-w*.618,x+w*.618,y-.123,y+.521,.237,cream,.271)
  for(const [top,s] of [[y+.568,.242],[h-.369,.244],[h-.213,.27],[h+.037,.314]]){
    trim(b,x-w*.648,x+w*.648,top-.041,top+.061,s,light,.177)
  }
  if(!b.level){
    for(let k=-2;k<=2;k++){
      const u=x+k*.082
      field(b,u-.019,u+.019,y+.686,h-.481,.181,shade)
    }
    for(let k=-2;k<=2;k++){
      const u=x+k*.121
      b.beam(u,h-.338,u+k*.044,h-.049,.221,.086,.139,light,'plaster')
    }
    for(const d of [-1,1])b.pipe([x+d*w*.507,h-.092,.189],[x+d*w*.507,h-.092,.311],.104,light,'plaster',.085,7)
  }
}
function basement(b,x,y,w){
  const l=x-w*.5,r=x+w*.5
  for(const d of [-1,1]){
    const u=x+d*.546
    glassBay(b,u-.407,u+.407,y+.372,y+1.043,-.119,42+d,stone)
    if(!b.level)for(let j=-3;j<=3;j++){
      const dx=u+j*.107
      field(b,dx-.017,dx+.017,y+.371,y+1.043,-.016,ink,'metal')
      field(b,dx-.017,dx-.011,y+.371,y+1.043,-.014,grey,'metal')
    }
    for(const a of [u-.393,u+.393])field(b,a-.024,a+.024,y+.352,y+1.051,-.014,ink)
  }
  for(const [a,c] of [[l,x-.932],[x-.154,x+.154],[x+.932,r]])field(b,a,c,y+.346,y+1.061,0,stone)
  field(b,l,r,6.172,y+.353,0,stone)
  field(b,l,r,y+1.055,10.546,0,stone)
}
function panelDoor(b,x,h,span){
  const y=pavement(b,x)
  const width=span*.828,d=width*.5
  field(b,x-d,x+d,y,h,-.128,black)
  field(b,x-.024,x+.024,y,h,-.113,ink)
  for(const s of [-1,1]){
    const l=x+s*d*.518
    for(let j=0;j<8;j++){
      const k=y+.221+(h-y-.363)*j/8
      field(b,l-d*.373,l+d*.373,k,k+.026,-.113,dark)
    }
    trim(b,x+s*d-.115,x+s*d+.115,y,h+.145,.168,shade,.361)
    if(!b.level){
      b.box(x+s*.122,y+1.08,.012,.037,.489,.049,0xbc9b5c,'metal')
      b.box(x+s*1.242,y+1.349,.105,.322,.497,.073,bronze,'metal')
    }
  }
  b.box(x,y-.047,.033,width+.416,.158,.383,shade,'kerb')
  if(b.level<2){
    trim(b,x-d-.293,x+d+.293,h-.003,h+.197,.364,stone,.458)
    trim(b,x-d-.342,x+d+.342,h+.192,h+.296,.428,light,.527)
    // A low carved scroll above the opening, interrupted by a keystone.
    trim(b,x-.165,x+.165,h+.273,h+.649,.31,cream,.28)
    for(const s of [-1,1]){
      const y=h+.283
      for(let i=0;i<4;i++){
        const a=(s<0?i+1:i)*.208,c=(s<0?i:i+1)*.208
        const z=.342-i*.009
        b.face('plaster',i%2?stone:light,
          [x+s*a,y,z],[x+s*c,y,z],
          [x+s*c,y+.255-c*.288,z-.02],[x+s*a,y+.255-a*.288,z-.02])
        if(!b.level){
          const p=x+s*(i*.208+.074)
          b.pipe([p,y+.116-i*.019,.291],[p,y+.116-i*.019,.379],
            .087-i*.012,cream,'plaster',.074-i*.011,6,false)
        }
      }
    }
  }
}

export function generalBuildings(b,w,side=false){
  const rim=42.371,l=-w*.5,r=-l
  const n=side?5:generalFace.count,pitch=(w-.934)/n
  const y=18.836
  wall(b,w,6.448,rim,stone)
  field(b,l,r,6.448,y,-.276,stone)
  for(const d of [-1,1])field(b,d<0?l:r-.525,d<0?l+.525:r,6.448,y,0,stone)
  for(let j=0;j<n;j++){
    const x=(j-(n-1)*.5)*pitch,a=x-pitch*.5,c=x+pitch*.5
    const u=x-1.079,v=x+1.079
    const door=side?j===1||j===3:j===4
    const base=pavement(b,x)
    const floor=side?base+.092:10.376
    const h=side?14.499:14.361
    if(!side&&!door)basement(b,x,8.137,pitch)
    else field(b,a,c,6.422,door?base:floor,.001,shade)
    for(const [L,R] of [[a,u],[v,c]])field(b,L,R,side?base-.149:door?base:10.272,17.711,0,stone)
    const sill=door?10.939:floor
    tallPane(b,x,v-u,sill,h,544+j,stone,true)
    archway(b,x,v-u,h-1.04,1.04,black,stone,.024,true)
    if(door)panelDoor(b,x,10.731,v-u)
    field(b,u,v,h,15.843,.002,stone)
    if(b.level<2){
      trim(b,u-.114,v+.114,15.547,15.658,.19,light,.267)
      trim(b,x-.162,x+.162,h-.143,h+.264,.174,cream,.281)
      if(!door&&!side)trim(b,u+.151,v-.151,9.917,10.178,.076,shade,.151)
    }
    tallPane(b,x,2.158,15.841,17.663,858+j,cream)
    field(b,a,c,17.666,y,0,stone)
  }
  for(let j=0;j<=n;j++)order(b,(j-n*.5)*pitch,10.248,17.69,side)
  cornice(b,w,y-.103,light,.313)
  cornice(b,w,17.832,stone,.184)
  if(b.level<2)b.label('G E N E R A L    B U I L D I N G S',side?w*.156:0,18.262,.025,6.117,.347,ink,stone,'vinyl')
  // The fluted base supports five repeated office levels and a
  // recessed attic band. Corner quoins continue through all five.
  const start=y+.064,top=37.574,count=side?5:9
  elevation(b,l,start,r,top,-.109,4,side?635:461,stone,5,count)
  elevation(b,l,top,r,41.483,-.17,4,side?721:349,cream,1,count*2)
  field(b,l,r,41.478,rim,-.002,stone)
  const dx=w/count
  for(let i=0;i<=count;i++){
    const x=l+i*dx,deep=i===0||i===count||side&&i===2
    trim(b,x-(deep?.471:.302),x+(deep?.471:.302),start,top,.089,deep?light:cream,.318)
    if(!b.level&&deep)for(let k=0;k<31;k++){
      const a=start+k*(top-start)/31
      field(b,x-.429,x+.429,a,a+.044,.092,shade)
    }
    if(!b.level&&i<count)for(let k=0;k<5;k++){
      const a=start+k*(top-start)/5
      const u=x+dx*.5
      field(b,u-.672,u+.672,a+.198,a+.588,-.079,shade)
      field(b,u-.635,u+.635,a+.229,a+.551,-.072,light)
    }
  }
  cornice(b,w,top+.107,light,.197)
  cornice(b,w,41.737,cream,.48)
  trim(b,l-.091,r+.091,42.136,42.399,.573,light,.83)
  if(!b.level){
    for(let k=0;k<count*4;k++)b.box(l+(k+.5)*dx*.25,41.294,.231,.229,.481,.676,stone,'plaster',.57)
    if(side){
      const p=[w*.087,26.948,.121]
      b.pipe(p,[p[0],29.213,1.686],.034,grey,'metal',.025,7)
    }
  }
  if(!side)floorLights(b,generalUplights)
}
