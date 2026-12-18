// Elliott Street shopfronts. The through views stop at the inner doors.
// Shop displays and loose furniture beyond them are illustrative.
// https://www.elliottstables.co.nz/
// https://heartofthecity.co.nz/dining/cheap-eats-auckland/elliott-stables
import {shade} from '../mesh.js'
import {field,sill,plate,room} from './architecture-public-foyer.js'
import {arched,cornice,pier} from './architecture-public-vulcan.js'
import {elliott as e,bays,entries,elliottGrade,lip} from './architecture-public-elliott-plan.js'
import {stationStrip} from './night-lamps-strips.js'
import {elevation} from './architecture-elevation.js'

const chalk=0xe5e1d7,white=0xebe9dc,iron=0x212421,graphite=0x292a26
const stone=0xaba08e,basalt=0x585551,dark=0x443b36,oak=0x724124
const grey=0x575347,red=0xba352e,brass=0xb8a064,gold=0xffda84
const glass=0x667379,ivory=0xe2dacc,gleam=0xffe3ba

function floor(b,p){
  const {back:d,half:w,centre}=p
  const at=(u,v,y)=>[u,elliottGrade(p,centre+u,v)+y,v]
  const fill=(l,r,a,h,y,c,id)=>b.face(id,c,at(l,h,y),at(r,h,y),at(r,a,y),at(l,a,y))
  fill(-w,w,d,lip,-.004,graphite,'aggregate')
  b.face('aggregate',basalt,at(-w,lip,-.148),at(w,lip,-.148),at(w,lip,-.004),at(-w,lip,-.004))
  const n=5,m=5
  for(let i=0;i<n;i++)for(let k=0;k<m;k++){
    const x=(2*i/n-1)*w,z=d+(lip-d)*k/m
    const colour=shade(k===m-1?stone:basalt,.92+.093*Math.sin(37*i+13*k))
    fill(x+.003,x+2*w/n-.003,z+.003,z+(lip-d)/m-.003,0,colour,'plaster')
  }
  fill(-w+.14,w-.14,d+.162,d+1.238,.007,iron,'aggregate')
  if(!b.level)for(let i=0;i<21;i++){
    const z=d+.19+i*.05
    fill(-w+.146,w-.146,z,z+.007,.01,grey,'metal')
  }
  for(const z of [-.033,.206])fill(-w,w,z,z+.023,.003,brass,'metal')
}

function shelves(b,w,a,h,z,sign){
  const walnut=shade(0x6d3d21,.133)
  field(b,-w,w,a,h,z,walnut,'archLantern')
  const r=w*.794
  field(b,-r,r,a+.243,h-.267,z+.041,shade(0x312015,.057),'archLantern')
  const n=b.level?2:3,delta=(h-a-1.427)/n
  for(let j=0;j<n;j++){
    const y=a+.907+j*delta
    field(b,-r,r,y,y+delta-.015,z+.057,shade(0xffb456,.109),'archLantern',[.58,.58,.161,.161])
    b.box(0,y,z+.193,2*r+.092,.052,.284,dark)
    if(b.level)continue
    for(let i=0;i<11;i++){
      const phase=Math.sin(i*2.627+j*1.645)
      if(phase<-.861)continue
      const x=r*((i+.5)*2/11-1),top=y+.179+phase*.086
      const tint=shade([0x4a5d36,0xb3813c,0x744438,0xb49a70][(i+j)%4],.112)
      field(b,x-.042,x+.042,y+.019,top,z+.225,tint,'archLantern')
      field(b,x-.019,x+.019,top-.002,top+.051,z+.225,tint,'archLantern')
      if(phase>.05)field(b,x-.04,x+.04,y+.068,y+.128,z+.231,shade(white,.181),'archLantern')
    }
  }
  field(b,-r,r,h-.494,h-.246,z+.153,iron)
  b.label(sign,0,h-.371,z+.189,r*1.541,.157,gleam,iron,'backlit')
  b.box(0,a+.552,z+.532,2*r,.592,.627,walnut,'archLantern')
  b.box(0,a+.897,z+.539,2*r+.103,.091,.714,stone,'metal')
  field(b,-r,r,a+.798,a+.842,z+.861,shade(gold,.358),'archLantern')
}

// Continue the hall floor up the slope behind each inner door, clear
// of the ground mesh. Shallow displays remain behind the glazing.
function hall(b,p){
  const {half:w,head:h,back:d,level:a}=p
  const depth=5.661,rise=z=>a+.069-z*.12
  shelves(b,w,rise(d-depth),h,d-depth,p===entries[0]?'ELLIOTT STABLES':'EATERIES')
  for(const side of [-1,1]){
    const x=side*w
    const first=side<0?0:d-depth,last=side<0?d-depth:0
    b.face('archBrick',0x7e4933,[x,a-.14,first],[x,a-.14,last],[x,h,last],[x,h,first],
      [first,0,last,0,last,h-a,first,h-a],[.461,.318,.362,.528])
    for(let i=0;i<3;i++){
      const z=d-.681-i*1.749,y=rise(z)
      b.box(x-side*.064,(y+h)*.5,z,.129,h-y,.146,0x452b1d)
      b.box(x-side*.135,h-.654,z,.088,.305,.253,dark)
      b.box(x-side*.19,h-.654,z,.029,.268,.176,shade(gleam,.252),'archLantern')
      b.box(x-side*.232,y+.689,z,.313,.629,.94,shade(oak,.071),'archLantern')
      b.box(x-side*.238,y+1.015,z,.431,.056,.988,shade(stone,.232),'archLantern')
      if(!b.level)for(const dir of [-1,1])
        b.pipe([x-side*.322,y+1.043,z+dir*.175],[x-side*.322,y+1.138,z+dir*.175],
          .038,shade(white,.442),'archLantern',.047,7)
    }
    const edge=side*(w-.065)
    for(const z of [-.071,d+.054]){
      b.box(edge,(a+h)*.5,z,.092,h-a+.019,.121,dark)
    }
    for(const y of [.326,.964,1.267,h-a-.137])b.box(edge,a+y,d*.5,.083,.056,-d,0x513529)
  }
  b.face('aggregate',dark,[-w,rise(d),d],[w,rise(d),d],[w,rise(d-depth),d-depth],[-w,rise(d-depth),d-depth])
  if(!b.level)for(let i=0;i<15;i++){
    const z=d-.158-i*.358,y=rise(z)
    b.line(-w,y,z,w,y,z,.009,.008,iron)
  }
  b.face('paint',dark,[-w,h,d-depth],[w,h,d-depth],[w,h,.093],[-w,h,.093])
  const n=b.level?3:6
  for(let j=0;j<n;j++){
    const z=-.893-j*(depth-d-.973)/n
    b.box(0,h-.041,z,w*2,.135,.096,dark)
    const y=h-.332-.129*Math.cos(2.388*j),u=j===0?0:(j%2?-.393:.31)
    b.pipe([u,y,z],[u,h,z],.019,iron,'metal',.019,6)
    b.pipe([u,y-.068,z],[u,y+.097,z],.17,brass,'metal',.073,9)
    b.pipe([u,y-.14,z],[u,y-.066,z],.078,gold,'archLantern',.127,9)
  }
  plate(b,-w,w,a+.041,h,d,glass)
  for(const x of [-w+.048,0,w-.048])sill(b,x,(h+a)*.5,.046,h-a,.091,brass,d+.027)
  for(const side of [-1,1]){
    const x=side*.132
    b.pipe([x,a+1.065,d+.098],[x,a+1.656,d+.098],.023,brass,'metal')
    for(const y of [a+1.109,a+1.601])b.pipe([x,y,d],[x,y,d+.098],.018,brass,'metal')
  }
  stationStrip(b,0,h-.061,-.187,w*1.42,.022,.037,gleam,a,true)
}

function directory(b,x,a,w,names){
  const y=a+2.032
  for(let i=0;i<names.length;i++){
    const h=y-.276*i
    b.box(x,h,.169,w,.248,.043,iron)
    b.label(names[i],x,h,.199,w*.909,.137,white,iron,'vinyl')
  }
  b.box(x,y+.209,.157,w+.043,.075,.122,iron)
  if(!b.level)for(const side of [-1,1]){
    const u=x+side*w*.311
    b.pipe([u,y+.198,.197],[u,y+.333,.362],.017,iron,'metal')
    b.pipe([u,y+.221,.362],[u,y+.343,.362],.074,iron,'metal',.047,7)
    b.pipe([u,y+.201,.362],[u,y+.231,.362],.054,gleam,'archLantern')
  }
}

function portal(b,p,primary){
  const {half:w,head:h,level:a}=p
  floor(b,p)
  hall(b,p)
  for(const s of [-1,1]){
    const x=s*(w+.071)
    pier(b,x,a-.173,h+.137,.176,primary?ivory:stone,.073)
    b.box(x,a+.05,.071,.277,.543,.273,basalt,'aggregate')
  }
  if(primary){
    const y=h+.577,span=3.044
    arched(b,0,y,span,.873,.322,.443,chalk,chalk)
    field(b,-w,w,h+.094,y+.001,.135,chalk)
    b.box(0,h+.064,.113,w*2+.232,.181,.294,dark)
    for(const sign of [-1,1]){
      const x=sign*span*.5
      b.box(x,y-.068,.353,.413,.166,.644,white,'plaster')
      b.box(x,y-.182,.291,.314,.086,.542,stone,'plaster')
      b.box(x,y-.296,.196,.226,.203,.327,white,'plaster')
    }
    b.label('ELLIOTT',0,y+.104,.198,1.493,.272,dark,chalk,'vinyl')
    b.label('S T A B L E S',0,y-.137,.194,1.497,.227,dark,chalk,'vinyl')
    b.label('E P I C U R E A N   V I L L A G E',0,y-.342,.194,1.412,.087,dark,chalk,'vinyl')
    const words='ELLIOTT STABLES'
    for(let i=0;i<words.length;i++){
      if(words[i]===' ')continue
      const t=(i-7)*.159,x=1.577*Math.sin(t)
      b.label(words[i],x,y+.112+1.063*Math.cos(t),.558,.241,.337,gold,basalt,'backlit')
    }
    directory(b,-1.729,a,.87,['KOIYA','JUNGLE 8','SAIGON SOCIAL','LEPAK'])
    directory(b,1.731,a,.842,['TACO AMAIZ','ZETA','LOWBROW','COCO LANE'])
  }else{
    b.box(0,h+.282,.136,2*w+.167,.594,.317,stone,'plaster')
    b.label('EATERIES',0,h+.303,.318,w*1.95,.448,0xffe581,stone,'backlit')
    sill(b,0,h+.699,3.43,.108,.351,ivory,.113)
    b.label('S T A B L E S',0,h+1.067,.096,2.241,.453,basalt,chalk,'vinyl')
    directory(b,1.738,a,.819,['DE NIRO','BAO BABY BAO','ELLIOTT STABLES'])
  }
}

function cafe(b,a,w,y,lowbrow){
  const frame=lowbrow?oak:iron,awning=lowbrow?red:graphite
  const l=-w*.5,r=-l
  room(b,l,r,a,y,2.762,{old:true},false)
  shelves(b,w*.486,a+.209,y,-2.613,lowbrow?'LOWBROW':'KITCHEN')
  b.box(0,a+1.021,-1.183,w-.137,.675,.588,oak)
  b.box(0,a+1.367,-1.173,w-.063,.062,.683,brass,'metal')
  for(const side of [-1,1]){
    const x=side*.817
    b.box(x,a+1.578,-1.107,.297,.359,.167,iron)
    field(b,x-.118,x+.118,a+1.461,a+1.664,-1.016,0x6d6656)
    for(let i=0;i<6;i++)field(b,x-.098,x+.072,a+1.474+i*.031,a+1.486+i*.031,-1.01,white)
  }
  for(const x of [-.588,.588]){
    b.pipe([x,y-.578,-.965],[x,y,-.965],.013,iron,'metal')
    b.pipe([x,y-.631,-.965],[x,y-.477,-.965],.197,shade(oak,.667),'metal',.069,9)
    b.pipe([x,y-.677,-.965],[x,y-.625,-.965],.084,gleam,'archLantern')
  }
  plate(b,l,r,a+.989,y,.015,glass)
  for(const x of [l,l*.83,0,r*.83,r])sill(b,x,(a+.993+y)*.5,.066,y-a-.993,.096,frame,.049)
  field(b,l,r,a-.515,a+1.015,.009,basalt,'aggregate')
  sill(b,0,a+1.027,w+.207,.122,.184,stone,.112)
  const depth=1.351
  const n=lowbrow&&!b.level?14:1
  for(let j=0;j<n;j++){
    const x=l+j*w/n,u=x+w/n
    const c=j%2?white:awning
    b.face('paint',c,[x,y,depth],[u,y,depth],[u,y+.442,.034],[x,y+.442,.034])
    b.face('paint',shade(c,.676),[x,y+.442,.034],[u,y+.442,.034],[u,y,depth],[x,y,depth])
    field(b,x,u,y-.201,y,depth,c)
    if(lowbrow&&n>1)field(b,x,u,a+1.083,a+1.279,.099,j%2?red:white)
  }
  b.box(0,y-.089,depth,w*.723,.258,.085,lowbrow?white:iron)
  if(lowbrow)b.label('LOWBROW',0,y-.083,depth+.059,w*.518,.219,iron,white,'vinyl')
  for(const side of [-1,1]){
    const x=side*w*.495
    b.pipe([x,y,depth],[x,y-.499,.092],.018,graphite,'metal')
    b.pipe([x,y,depth],[x,y+.427,.073],.017,graphite,'metal')
  }
}

export function stables(b){
  const ledge=e.ledge
  for(let j=0;j<4;j++){
    const centre=e.corner+(j+.5)*bays
    const p=j===1?entries[0]:j===3?entries[1]:null
    const a=p?.level??(j===0?17.983:17.367),h=p?.head??a+2.969
    const w=p?.half??1.358,r=bays*.5
    b.at(centre,0,0,0,()=>{
      if(b.level>1){
        field(b,-r,r,a-.64,ledge,0,ivory,'plaster')
        field(b,-w,w,a+1.042,h,.021,glass)
        return
      }
      for(const s of [-1,1]){
        const l=s>0?w:-r,k=s>0?r:-w
        field(b,l,k,a-.706,a+1.213,.027,basalt,'aggregate')
        field(b,l,k,a+1.213,h,0,chalk,'plaster')
        sill(b,(l+k)*.5,a+1.177,k-l,.089,.098,grey,.067)
        for(let y=a+.154;y<h;y+=.481)if(y<a+1.09||y>a+1.267)
          field(b,l,k,y,y+.009,.031,shade(y<a+1.09?basalt:chalk,.624))
      }
      field(b,-r,r,h,ledge,0,chalk,'plaster')
      const a1=22.443,h1=24.823
      elevation(b,-1.292,a1,1.292,h1,.049,16,377,glass,1,2,.491)
      for(const x of [-1.301,-.788,0,.788,1.301])
        sill(b,x,(a1+h1)*.5,.086,h1-a1,.143,white,.073)
      for(const y of [a1,h1-.608,h1])sill(b,0,y,2.611,.082,.167,white,.087)
      for(const sign of [-1,1]){
        const x=sign*(r-.249)
        for(let y=18.784;y<ledge-.509;y+=.458)
          sill(b,x,y+.214,.497,.431,.159,chalk,.093)
      }
      if(p)portal(b,p,j===1)
      else cafe(b,a,w*2,h,j===2)
    })
  }
}

// The adjoining low frontage is on the same survey ring as the hotel.
export function elliottAnnexe(b){
  const w=e.annexe-e.right,span=w/2
  b.at(e.right+w*.5,0,0,0,()=>{
    field(b,-w*.5,w*.5,15.66,29.914,0,0xc7ae8d,'archBrick')
    const pair=[-span*.5,span*.5]
    for(const x of pair){
      const l=x-1.351,r=x+1.351
      for(const [a,h] of [[16.911,20.571],[22.638,25.315],[26.088,28.805]]){
        elevation(b,l,a,r,h,.038,11,7,glass,1,2,.49)
        for(const u of [l,r])sill(b,u,(a+h-.472)*.5,.101,h-a-.472,.133,dark,.071)
        sill(b,x,a+.027,r-l+.274,.13,.297,stone,.111)
        if(b.level>1)continue
        const rise=a<18?.994:.418
        arched(b,x,h-rise,r-l+.126,rise,.114,.211,a<18?0x92a395:ivory,0xcab592,true)
        sill(b,x,h-rise,2.719,.057,.094,dark,.055)
      }
      if(!b.level){
        for(const s of [-1,1])b.beam(x+s*1.523,20.906,x,21.447,.162,.093,.252,grey)
        b.box(x,20.918,.158,3.049,.093,.256,grey)
      }
    }
    for(const y of [21.742,25.643,29.553])cornice(b,w,y,ivory)
  })
}
