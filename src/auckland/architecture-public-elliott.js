// Elliott Hotel and Elliott Stables. Match the two street fronts and
// the stepped tower to the 2024 surface survey. The footprint includes
// the lower return at 37 Elliott and the covered Wellesley pavement.
// https://www.elliottstables.co.nz/
// https://www.oneroof.co.nz/news/prime-spot-near-auckland-cbd-train-station-45620
// https://www.oneroof.co.nz/property/auckland/auckland-central/lobby-39-41-elliott-street/qhglt
import {shade} from '../mesh.js'
import {edges,roof} from './roofs.js'
import {elevation} from './architecture-elevation.js'
import {field,sill} from './architecture-public-foyer.js'
import {cornice,arched} from './architecture-public-vulcan.js'
import {elliott as g,lowerRing,upperRing,towerRing,rearRing} from './architecture-public-elliott-plan.js'
import {stables,elliottAnnexe} from './architecture-public-stables.js'
import {stationStrip} from './night-lamps-strips.js'

const pale=0xe0ddd4,stone=0xd1ccc1,white=0xe5e3da,plaster=0xdad6ca,grey=0x817e76
const dark=0x2b2d2d,iron=0x34383a,ink=0x191b1c,glass=0x657279,warm=0xffd593
const roofGrey=0x8a8e8a,charcoal=0x373c3f,basalt=0x585551

function emboss(b,w,h,tall){
  cornice(b,w,h-.186,stone,.171)
  if(b.level>1)return
  b.box(0,h-.773,.156,w,.679,.441,pale,'plaster')
  cornice(b,w,h-1.156,white,.218)
  if(b.level)return
  const n=Math.round(w/.494)
  for(let i=0;i<n;i++){
    b.box((i+.5-n*.5)*w/n,h-.454,.373,.147,.223,.216,white,'plaster')
  }
  if(tall)for(const s of [-1,1]){
    const x=s*(w*.5-.686)
    sill(b,x,h-.748,.926,.342,.057,stone,.439)
  }
}

function windowBay(b,x,base,head,span,arch,k){
  const l=x-span*.5,r=x+span*.5,y=arch?head-1.213:head-.704
  if(b.level>1){
    field(b,l,r,base,head,.027,glass)
    return
  }
  field(b,l-.076,r+.076,base-.067,head+.059,.013,iron)
  elevation(b,l,base,r,head,.031,16,k,glass,1,2,.546)
  const casing=arch?white:iron
  for(const sign of [-1,1]){
    const u=x+sign*span*.5
    sill(b,u,(head+base)*.5,.087,head-base,.137,casing,.081)
    const v=x+sign*span*.217
    sill(b,v,(head+base)*.5,.068,head-base,.113,iron,.062)
  }
  sill(b,x,y,span,.076,.127,iron,.069)
  sill(b,x,base-.047,span+.254,.117,.262,stone,.084)
  if(arch)arched(b,x,y,span+.039,head-y,.125,.159,pale,plaster,true)
  else sill(b,x,head+.033,span+.155,.103,.136,pale,.093)
}

function upper(b,w,n,tall,sign){
  const a=25.242,top=tall?g.crown:g.roof,dx=w/n
  field(b,-w*.5,w*.5,a,top,0,plaster,'plaster',[.795,.795,1,1])
  cornice(b,w,a+.109,white,.141)
  emboss(b,w,top,tall)
  const windows=[[26.295,29.972],[31.099,34.231],[35.198,38.418],[39.51,42.764],[43.801,47.088]]
  for(let i=0;i<n;i++){
    const x=(i+.5-n*.5)*dx
    for(let row=0;row<(tall?5:3);row++){
      const [base,h]=windows[row]
      windowBay(b,x,base,h,dx*(row===0?.542:.596),!row,i+row*7)
    }
  }
  if(b.level>1)return
  for(let i=0;i<=n;i++){
    const x=(i-n*.5)*dx,edge=i===0||i===n
    const col=tall&&edge?white:pale
    const width=edge?.352:.612
    const u=x+(edge?Math.sign(-x)*width*.5:0)
    sill(b,u,(a+top-1.22)*.5,width,top-a-1.22,.298,col,.104)
    sill(b,u,a+.457,width+.072,.292,.316,stone,.116)
    sill(b,u,top-1.791,width+.116,.293,.423,stone,.157)
    if(!b.level){
      for(const s of [-1,1])sill(b,u+s*(width*.5-.074),(a+top-1.136)*.5,.046,top-a-2.478,.084,white,.257)
      sill(b,u,top-1.485,width+.216,.134,.457,white,.181)
    }
    if(!tall&&i>0&&i<n){
      b.box(u,a+.287,.392,.238,.141,.211,charcoal)
      b.box(u,a+.365,.402,.189,.018,.172,warm,'archLantern')
    }
  }
  if(tall){
    const x=sign*(w*.5-.586)
    sill(b,x,36.752,1.096,21.817,.241,pale,.219)
    b.label('The Elliott Hotel',x,35.826,.356,17.794,1.042,ink,pale,'vertical')
    for(let i=0;i<3;i++)sill(b,0,47.719+i*.19,w,.062,.142,stone,.091)
    cornice(b,w,48.666,white,.134)
  }
}

// Recessed display bays around the corner. The suspended verandah rises
// with the actual footway to the west, almost four metres over its run.
function covered(b,w){
  const span=w/10,deck=x=>26.368-.0826*x
  const names=["Tony’s","","","Barrel & Burger","","","City Convenience","","","Coffee Corner"]
  const depth=3.036
  for(let i=0;i<10;i++){
    const l=i*span,r=l+span,x=(l+r)*.5
    const low=22.997-.086*x,a=low-.819,h=deck(x)
    const end=i===9,black=i===0?0x6d2c24:iron
    field(b,l,r,a,Math.max(h,g.ledge),0,white,'plaster')
    if(b.level>1){
      field(b,l+.226,r-.226,a,h-.289,.04,glass)
      continue
    }
    elevation(b,l+.229,a+.673,r-.229,h-.238,.053,16,37+i,glass,1,3,.533)
    for(const d of [l+.197,l+span*.33,l+span*.677,r-.197])
      sill(b,d,(a+h)*.5,.084,h-a,.169,iron,.077)
    sill(b,x,low+.129,span-.314,.287,.158,basalt,.104)
    sill(b,x,h-.684,span-.354,.077,.143,iron,.088)
    b.box(x,h-.366,.156,span-.341,.586,.143,black)
    if(names[i])b.label(names[i],x,h-.347,.237,span-.97,.389,white,black,'vinyl')
    const y=deck(l),v=deck(r)
    b.face('paint',dark,[l,y,depth],[r,v,depth],[r,v,.034],[l,y,.034])
    b.face('paint',0xbdbeb6,[l,y-.123,.021],[r,v-.123,.021],[r,v-.123,depth],[l,y-.123,depth])
    b.line(l,y-.051,depth,r,v-.051,depth,.213,.131,dark)
    b.line(l,y-.023,depth-.049,l,y-.023,.04,.222,.129,iron)
    if(end)b.line(r,v-.023,depth-.049,r,v-.023,.04,.222,.129,iron)
    const u=l+.258
    b.pipe([u,y+.016,depth-.219],[u,y+1.694,.087],.023,dark,'metal')
    b.box(u,y+1.694,.133,.127,.188,.157,dark)
    stationStrip(b,x,h-.153,depth*.5,.079,.044,1.856,0xffefd3,low)
    if(h<g.ledge-1.337){
      elevation(b,l+.67,h+.215,r-.67,g.ledge-.381,.068,16,14+i,glass,1,2,.683)
      for(const q of [-1,0,1])sill(b,x+1.608*q,(g.ledge+h)*.5,.079,g.ledge-h-.389,.13,iron,.092)
    }
  }
  // Leave a continuous low-detail ceiling above the covered footpath.
  if(b.level>1)b.face('paint',iron,[0,deck(0),depth],[w,deck(w),depth],[w,deck(w),0],[0,deck(0),0])
}

function corner(b){
  const w=g.corner-g.left,y=g.ledge
  field(b,0,w,17.23,y,0,pale,'plaster')
  if(b.level>1)return
  for(let i=0;i<2;i++){
    const x=(i+.5)*w*.5,a=18.748-i*.364,l=x-1.463,r=x+1.463
    field(b,l-.11,r+.11,a-.176,24.614,.026,charcoal)
    elevation(b,l,a-.132,r,24.497,.057,16,26+i,glass,1,3,.514)
    for(const u of [l,l+.617,r-.617,r])sill(b,u,(a+24.497)*.5,.082,24.639-a,.166,dark,.081)
    for(const h of [a+.042,a+2.474,a+3.316,24.547])sill(b,x,h,3.014,.099,.165,dark,.084)
    sill(b,x,a+2.891,3.408,.422,.283,iron,.15)
    if(i===0)b.label('THE ELLIOTT HOTEL',x,a+2.894,.305,2.723,.252,white,iron,'vinyl')
  }
  for(const x of [.46,w*.5,w-.46]){
    field(b,x-.433,x+.433,17.25,19.712,.074,basalt,'aggregate')
    for(let k=0;k<12;k++)sill(b,x,19.919+k*.451,.843,.431,.231,white,.097)
  }
}

function sides(b,ring,a,h,omit,colour){
  const lines=edges(ring)
  for(const [i,e] of lines.entries()){
    if(omit.includes(i))continue
    const w=e.w
    b.at(e.cx,0,e.cz,e.yaw,()=>{
      field(b,-w*.5,w*.5,a,h,0,colour,'plaster')
      if(b.level<2&&w>3.327&&h-a>4.378){
        const n=Math.max(1,Math.round((h-a)/4.317))
        elevation(b,-w*.5+.284,a+.479,w*.5-.284,h-.731,.036,4,i+3,glass,n,Math.max(1,Math.round(w/3.194)),.611)
        sill(b,0,h-.072,w,.153,.208,stone,.081)
      }
    })
  }
  roof(b,ring,[],lines,h,h,0,roofGrey,b.level<2,'archDeck')
}

function lantern(b){
  // DSM shows a stepped crown centred behind both street elevations,
  // with a smaller louvred square and hipped cap above the parapet.
  const w=5.402,r=w*.5
  b.at(-10.432,0,-4.476,0,()=>{
    b.box(0,51.654,0,7.731,1.119,7.949,stone,'plaster')
    b.box(0,52.204,0,7.813,.223,7.993,pale,'plaster')
    b.box(0,52.718,0,6.382,1.038,6.498,stone,'plaster')
    b.box(0,53.251,0,6.501,.164,6.584,white,'plaster')
    for(let i=0;i<4;i++)b.at(0,0,0,i*Math.PI*.5,()=>{
      b.at(0,0,r,0,()=>{
        field(b,-r,r,53.243,60.117,0,pale,'plaster')
        field(b,-1.778,1.778,54.389,58.947,.024,dark)
        if(b.level>1)return
        for(const s of [-1,1]){
          sill(b,s*2.171,56.823,.54,6.271,.26,white,.083)
          sill(b,s*1.757,56.684,.091,4.713,.153,iron,.09)
        }
        for(let k=0;k<21;k++)sill(b,0,54.444+k*.212,3.557,.108,.137,grey,.075)
        cornice(b,w,54.094,white)
        cornice(b,w,59.68,white)
      })
    })
    b.box(0,60.181,0,5.89,.284,5.89,pale,'plaster')
    const cap=[[-2.803,2.803],[2.803,2.803],[2.803,-2.803],[-2.803,-2.803]]
    roof(b,cap,[],edges(cap),60.283,g.cap,1,0x5b605e,b.level<2)
    if(b.level<2)b.pipe([0,g.cap,0],[0,67.194,0],.061,iron,'metal',.027,8)
  })
}

function skylight(b){
  b.at(-3.82,41.418,-26.321,0,()=>{
    b.box(0,.297,0,3.412,.754,32.618,iron,'metal')
    for(const s of [-1,1]){
      const x=s*1.689
      const l=s>0?0:x,r=s>0?x:0,y=s>0?1.311:.657,h=s>0?.657:1.311
      b.face('balustrade',glass,[l,y,16.301],[r,h,16.301],[r,h,-16.301],[l,y,-16.301])
      if(b.level<2)for(let i=-16;i<=16;i++)
        b.line(l,y+.025,i,r,h+.025,i,.062,.078,roofGrey)
    }
    b.box(0,1.333,0,.174,.104,32.652,grey,'metal')
  })
}

export function elliottHotel(b){
  const {left:l,corner:m,right:r,depth:d}=g
  b.at(g.x,0,g.z,-Math.atan2(g.s,g.c),()=>{
    sides(b,lowerRing,15.667,29.642,[0,9],stone)
    sides(b,upperRing,29.636,g.roof,[0,6],white)
    sides(b,towerRing,g.roof-.034,g.crown,[0,3],white)
    sides(b,rearRing,29.621,45.876,[],plaster)
    b.at(l,0,0,0,()=>corner(b))
    stables(b)
    elliottAnnexe(b)
    b.at((l+m)*.5,0,0,0,()=>upper(b,m-l,2,true,-1))
    b.at((m+r)*.5,0,0,0,()=>upper(b,r-m,4,false,0))
    b.at(l,0,-d,-Math.PI*.5,()=>{
      const w=d-9.727
      covered(b,d)
      b.at(w*.5,0,0,0,()=>upper(b,w,8,false,0))
      b.at(w+9.727*.5,0,0,0,()=>upper(b,9.727,2,true,1))
    })
    lantern(b)
    skylight(b)
  })
  return true
}
