import {herbert} from './architecture-herbert.js'
import {methodistChurch} from './architecture-sanctuary.js'
import {albans} from './architecture-albans.js'
import {montLeGrand} from './architecture-mont-le-grand.js'
import {shade} from '../mesh.js'
import {roof,corners,edges} from './roofs.js'
import {customers,display} from './architecture-arcades.js'
import {elevation} from './architecture-elevation.js'
import {retailWalk} from './architecture-walk.js'
import {
  ivory,white,concrete,ash,black,slate,cream,blue,red,coal,
  bottom,field,line,cap,pane,joinery,panel,courtyard,retail,flat,strut
} from './architecture-shop-parts.js'

// Mt Eden, between St Albans Ave and the Balmoral shops. The survey supplies
// footprints and elevations. The references resolve construction details,
// colours and the difference between a main wall and a pavement canopy.
// KartaView sequences 1339635 and 1344029. No photographs are embedded.
// St Albans: 359426853, 359426857, 359426863, 363639443 and 363639447.
function balcony(b,x,y,w,h,slide,screen){
  const half=w*.5
  field(b,x-half,x+half,y,y+h,.039,0x242728)
  line(b,x,y+h*.52,.058,w*.832,h*.924,black)
  pane(b,x,y+h*.52,.082,w*.823,h*.917,0x456472)
  b.box(x+w*.081,y+h*.51,.093,.081,h,.086,black)
  b.box(x,y+.023,.304,w,.104,.727,0x86867e)
  b.box(x,y+h-.059,.302,w,.12,.749,slate)
  for(const s of [-1,1])b.box(x+s*(half-.028),y+h*.5,.354,.065,h,.741,slate)
  b.face('balustrade',0xaccad5,[x-half,y+.103,.628],[x+half,y+.103,.628],
    [x+half,y+1.184,.628],[x-half,y+1.184,.628],null,[.571,.571,.979,.979])
  b.box(x,y+.12,.628,w,.066,.069,black)
  b.box(x,y+1.2,.628,w,.042,.051,0xa8b3b6)
  if(b.level===2)return
  const n=Math.ceil(w/1.276)
  for(let k=1;k<n;k++)b.box(x-half+k*w/n,y+.68,.621,.028,1.121,.039,0x89989d)
  if(screen){
    const a=x+slide*(half-.28)
    b.box(a,y+h*.51,.596,.544,h,.054,0x373a3b)
    for(let j=1;j<h/.101;j++)line(b,a,y+j*.101,.629,.542,.032,0x757873)
  }
}
function ribbonFloor(b,e,y,h,l,r,upper,whiteSide){
  const n=whiteSide?6:4
  const width=(r-l)/n
  for(let j=0;j<n;j++){
    const x=l+width*(j+.5)
    const side=(j+(upper?1:0))%2?1:-1
    const recessed=whiteSide?(upper?j===2||j===5:j===0||j===3):j===1||j===3
    const col=whiteSide?ivory:0x3d4042
    if(recessed){
      const u=width*(whiteSide?.728:.68)
      balcony(b,x-width*.064,y,u,h,side,!whiteSide)
      const a=x-width*.5,c=x+width*.5
      const left=x-width*.064-u*.5,right=x-width*.064+u*.5
      b.box((a+left)*.5,y+h*.5,.356,left-a,h,.653,whiteSide?col:slate)
      b.box((right+c)*.5,y+h*.5,.356,c-right,h,.653,whiteSide?col:slate)
    }else if(!whiteSide&&j===0){
      b.box(x,y+h*.5,.343,width,h,.686,slate,'plaster')
      if(upper){
        b.pipe([x-width*.341,y+h-.81,.698],[x-width*.341,y+h-.81,.741],.599,0x4887a3,'paint',.599,24)
        b.label('st albans',x+.463,y+h-.789,.718,2.617,.558,white,slate,'shop')
      }
    }else{
      b.box(x,y+h*.5,.221,width,h,.412,slate,'plaster',.849)
      const w=width*(whiteSide?.504:.719),u=x+width*.113*side
      line(b,u,y+h*.5,.444,w+.155,h,black)
      pane(b,u,y+h*.5,.462,w,h-.061,0x637c91)
      const a=u+side*w*.196
      b.box(a,y+h*.5,.482,.064,h,.093,black)
      b.box(u+side*w*.342,y+h*.349,.475,w*.311,.071,.089,black)
      if(whiteSide)b.box(x-side*(width*.5-.213),y+h*.5,.464,.464,h,.404,ivory)
    }
  }
}
function stAlbans(b,m,outline,lines,base){
  const wall=base+m.r[3]*.1,crest=base+m.r[10][0][0]*.1
  const mass=corners(m.r[10][0][1],m.s)
  // Extend the smooth street wall to the low survey's end wall. The two
  // returns on the north half of the footprint belong to the shop canopy.
  mass.splice(-1,1,outline[7],outline[8])
  const upper=edges(mass),e=upper.at(-1)
  roof(b,outline,[],lines,wall,wall,0,0x858880,b.level<2)
  roof(b,mass,[],upper,crest,crest,0,0x727978,b.level<2)
  for(let i=0;i<lines.length;i++){
    const edge=lines[i]
    if(i>=8&&i<=10)continue
    b.at(edge.cx,0,edge.cz,edge.yaw,()=>{
      panel(b,edge,i===7?ivory:0xb6b7ae,wall,.001)
      if(i===2||i===6){
        const n=Math.max(1,Math.round(edge.w/4.077))
        elevation(b,-edge.w*.5,base-.627,edge.w*.5,wall-.251,.037,9,m.id&1023,0x8d9290,2,n)
      }
      if(i===7){
        for(let j=1;j<4;j++)line(b,(j*.25-.5)*edge.w,wall-3.7,.023,.029,7.4,0x908f88)
      }
    })
  }
  for(let i=0;i<upper.length-1;i++){
    const side=upper[i],end=i===upper.length-2
    b.at(side.cx,0,side.cz,side.yaw,()=>{
      const l=-side.w*.5
      field(b,l,-l,wall-.121,crest,0,ivory,'plaster')
      cap(b,side,crest,slate,.104)
      if(end){
        for(let j=1;j<4;j++)line(b,(j*.25-.5)*side.w,wall+3.57,.024,.029,7.134,0xa4a19a)
        line(b,0,wall,.025,side.w,.041,0x969995)
        b.box(-.5*side.w+.156,wall+3.5,.028,.118,7.286,.154,0x939994)
      }else if(side.w>3.93&&i>0&&i<upper.length-3){
        elevation(b,l+.086,wall+.184,-l-.086,crest-.42,.043,6,137,0xdad9d0,2)
      }
    })
  }
  b.at(e.cx,0,e.cz,e.yaw,()=>{
    const left=-e.w*.5,right=e.w*.5
    const divide=left+e.w*.58
    const low=crest-6.938,cell=(6.938-.89-.427)*.5
    panel(b,e,slate,crest,0)
    for(let k=0;k<2;k++){
      const y=low+k*(cell+.427)
      ribbonFloor(b,e,y,cell,left+.49,divide-1.043,k,true)
      ribbonFloor(b,e,y,cell,divide+1.141,right-.276,k,false)
    }
    for(const [y,h] of [[low-.245,.49],[low+cell+.213,.428],[crest-.448,.901]]){
      b.box((left+divide)*.5,y,.41,divide-left,h,.616,ivory)
      b.box((right+divide)*.5,y,.404,right-divide,h,.634,slate)
    }
    b.box(left+.247,(crest+low)*.5,.373,.532,crest-low,.728,ivory)
    b.box(right-.141,(crest+low)*.5,.377,.302,crest-low,.736,slate)
    line(b,divide,low+3.459,.728,2.262,6.831,black)
    pane(b,divide,low+3.486,.747,2.116,6.566,0x6697b8)
    b.box(divide,low+3.48,.764,.077,6.651,.09,black)
    for(const s of [-1,1])b.box(divide+s*1.18,low+3.469,.746,.126,6.936,.201,ivory)
    b.box(0,crest+.017,.338,e.w+.15,.114,.855,slate)
    retail(b,m,e,low-.637,.647,3.67,black,0xc8c9c6,[
      [9,/PharmVille/i,[0x254f42,white]],[6,/Amazing Hair/i,[black,white]],
      [5,/Golden Time/i,[0x436859,white],null,5],[4,/Mandarin/i,[0x543737,ivory],null,3],
      [4,/Mando travel/i,[0x294e84,white]],[7,/Raos/i,[black,ivory],null,2],
      [8,null,[0x383b39,ivory],null,0],[10,/Maya Hotpot/i,[0xede9d9,0x59251d]]
    ])
  })
}
export function dominion(b,m,outline,lines,base){
  if(m.id===4023815&&m.r[10]?.length)stAlbans(b,m,outline,lines,base)
  else if(m.id===3967778)showroom(b,m,lines,base)
  else if(m.id===3968092||m.id===3968089||m.id===3968086)terraces(b,m,outline,lines,base)
  else return albans(b,m,lines,base)||montLeGrand(b,m,outline,lines,base)||
    methodistChurch(b,m,outline,lines,base)||herbert(b,m,outline,lines,base)
  return true
}

// Mt Pleasant Road shops. References 363639465, 363639467, 363639469,
// 363639473, 363639475, 359426835, 359426841, and 359426845. One measured
// solid includes the church, commercial print shop and three tenancies.
function cross(b,x,y,z,f,col){
  b.box(x,y,z,.104*f,1.48*f,.127*f,col)
  b.box(x,y+.447*f,z,.497*f,.071*f,.142*f,col)
  b.box(x,y+.184*f,z,.839*f,.101*f,.143*f,col)
  b.beam(x-.245*f,y-.295*f,x+.243*f,y-.492*f,z,.082*f,.147*f,col)
}
function terraces(b,m,outline,lines,base){
  const strip=m.id===3968089,stone=m.id===3968086
  const walls=retailWalk(m,b.region).lines||lines
  const top=base+m.r[4]*.1
  const grey=0x595856,old=0xd7c8b0
  let plain=stone?0xadafa9:strip?0xe3d6bc:0xccc3b3
  if(strip){
    // The taller parapet stops at the party wall. The printworks' low
    // pitched monitor and its clerestory are directly behind the canopy.
    const wing=[...walls.slice(0,2),...walls.slice(4)]
    flat(b,wing,top-3.039)
    flat(b,walls.slice(1,5),top-.144)
    const party=edges(walls.slice(1,5).map(e=>[e.x,e.z])).at(-1)
    b.at(party.cx,0,party.cz,party.yaw,()=>{
      field(b,-party.w*.5,party.w*.5,top-3.194,top-.113,0,plain,'plaster')
      cap(b,party,top-.116,concrete)
    })
  }else flat(b,walls,top-.376)
  for(let i=0;i<walls.length;i++){
    const e=walls[i]
    const shop=!stone&&!strip&&i===0
    const cafe=strip&&i===3,print=strip&&i===5
    const office=stone&&i===10,historic=stone&&i===8
    const frontage=shop||cafe||print||office||historic
    const church=strip&&(i>=6||i===0)
    const y=church||print?top-3.039:top
    const wall=shop?0xa69d91:print?coal:office?0x6a6c6c:historic?0x575b5c:plain
    b.at(e.cx,0,e.cz,e.yaw,()=>{
      const u=e.w*.5
      panel(b,e,wall,y,0)
      cap(b,e,y,shade(wall,1.02),.081)
      if(!frontage){
        if(e.w>8&&i!==2){
          const k=bottom(b,e)
          if(strip&&(i===8||i===0||i===9)){
            for(let j=0;j<Math.round(e.w/3.2);j++){
              const x=e.w*((j+.5)/Math.round(e.w/3.2)-.5)
              joinery(b,x,y-1.79,.021,1.036,2.063,ivory)
            }
            if(i===8)cross(b,u-1.732,y+.716,-.215,1.312,0x716452)
            if(i===9&&k<y-7.338)elevation(b,-u,k+.785,u,y-3.585,.021,8,401,plain,2)
          }else if(!strip&&!stone&&i===3){
            joinery(b,-2.268,y-3.692,.024,1.315,.892,ash)
            const fg=0x696253
            b.box(u-1.352,y-5.253,.048,2.168,.886,.075,ivory)
            b.label('Russian Orthodox',u-1.19,y-5.14,.093,1.71,.238,fg,ivory,'shop')
            b.label('Church',u-1.19,y-5.426,.093,1.311,.23,fg,ivory,'shop')
            cross(b,u-2.196,y-5.25,.098,.419,fg)
          }else if(i!==7&&i!==11&&!strip){
            elevation(b,-u+.105,k+.247,u-.105,y-1.084,.012,stone?8:7,489,wall,2)
          }
          courtyard(b,e)
        }
        return
      }
      if(shop){
        const head=y-4.498
        const d=2.795
        retail(b,m,e,head,.336,d,0xababaa,concrete,[
          [1,/Rolls & Brew/i,[blue,white]],[1,/Majestic/i,[black,white]]
        ])
        b.box(0,y-1.52,.041,e.w,.151,.267,wall)
        for(let j=0;j<6;j++){
          const x=e.w*((j+.5)/6-.5)
          joinery(b,x,y-2.514,.021,1.39,1.552,0x756f68,3,.295)
        }
        for(let j=0;j<6;j++){
          const x=e.w*((j+.34)/5.69-.5)
          strut(b,x,y-1.352,head+.182,d-.209)
        }
        for(const x of [-u+.294,1.693,u-.287]){
          const grade=b.ground(e.cx+e.nz*x,e.cz-e.nx*x)
          b.pipe([x,grade-.288,d-.171],[x,head,d-.171],.086,concrete,'paint',.086,7,false)
          b.hit(x,d-.171,.178,.178)
        }
        for(const x of [-u+1.05,u-1.143]){
          line(b,x,y-2.856,.022,.022,5.41,0x82776c)
        }
      }
      if(print){
        const head=y-1.466
        retail(b,m,e,head,.648,2.972,black,coal,[
          [1,null,[coal,0xc4c4bd],{name:'presentations digital print',detail:'copyshop'},0]
        ])
        b.face('plaster',coal,[-u,y-.015,.042],[u,y-.015,.042],[0,y+1.814,.042])
        for(const s of [-1,1]){
          const h=y+1.814
          b.beam(0,h,s*u,y,.054,.087,.183,grey)
          b.face('roof',0x858887,[0,h,.035],[0,h,-8.07],[s*u,y,-8.07],[s*u,y,.035])
          joinery(b,s*6.636,y+.019,.063,.963,1.03,black,1,null)
          strut(b,s*5.919,y+.139,head+.111,2.907)
        }
        line(b,0,y+.122,.051,10.116,1.188,black)
        pane(b,0,y+.12,.067,9.989,1.079)
        for(let j=-4;j<=4;j++)b.box(j*.984,y+.12,.086,.051,1.116,.068,black)
      }
      if(cafe){
        const head=y-4.738
        const d=2.331
        retail(b,m,e,head,.702,d,0x363933,null,[
          [1,null,[0xf4f4e8,0x376337],{name:'467 Dairy',detail:'convenience'}],
          [1,/The Stall/i,[0x6b2721,0xffdf9f],null,2],[1,/Panda Noodle/i,[red,white],null,3]
        ])
        for(let j=0;j<6;j++){
          const x=e.w*((j+.5)/6-.5)
          const centre=j===2||j===3
          joinery(b,x,y-(centre?2.87:2.608),.022,centre?1.274:.926,centre?2.479:1.795,ivory,2,.224)
          if(centre){
            b.box(x,y-4.02,.227,1.706,.093,.599,old)
            b.box(x,y-3.374,.509,1.729,.039,.048,grey)
            if(b.level<2)for(let t=-5;t<=5;t++)b.box(x+.151*t,y-3.716,.51,.025,.682,.021,grey)
          }
          strut(b,x-.678,y-1.092,head+.215,d-.272)
        }
        for(const x of [-u+.191,-3.094,3.094,u-.191])line(b,x,y-2.23,.031,.023,4.465,shade(old,.741))
        b.box(0,y-1.193,.053,e.w,.097,.182,old)
        b.box(0,y-.125,.087,e.w,.105,.242,cream)
      }
      if(office){
        const head=y-5.842
        retail(b,m,e,head,.259,4.127,0x696c6b,0xaeab9e,[
          [1,null,[0x3c4651,white],{name:'Fix n Go',detail:'electronics'}],[1,null,[0xd2cec8,0x243354]]
        ])
        for(let j=0;j<9;j++){
          const x=e.w*((j+.5)/9-.5)
          for(let k=0;k<2;k++){
            const centre=y-1.461-k*2.584
            joinery(b,x,centre,.033,1.069,1.869,0x393b3b,1,.137)
            if(j===3&&k===0||j===7||j===5&&k===1){
              b.at(x,centre+.881,.093,0,()=>{
                pane(b,0,-.323,.027,1.01,.591,0x7895a1)
                b.box(0,-.653,0,1.035,.047,.082,ivory)
                for(const side of [-1,1])b.box(side*.525,-.322,0,.049,.663,.07,ash)
              },-.488)
            }
          }
          if(j>0)line(b,x-e.w/18,y-2.648,.025,.017,5.233,0x404344)
        }
        line(b,0,y-2.836,.027,e.w,.047,0x4e5453)
      }
      if(historic){
        const head=y-5.08,d=2.657
        retail(b,m,e,head,.755,d,slate,black,[
          [1,null,[0x3d4a55,white],{name:'Move Space     473',detail:'office'}],[1,null,[0x401d1b,ivory],{name:'471',detail:'restaurant',k:1}]
        ])
        for(let j=0;j<4;j++){
          const x=e.w*((j+.5)/4-.5)
          joinery(b,x,y-2.837,.073,1.841,1.876,0x2c3032,3,.156)
          b.box(x,y-1.65,.094,2.917,.16,.227,slate)
          strut(b,x-.961,y-2.096,head+.117,d-.159,ash)
        }
        b.box(0,y-.534,.107,e.w+.101,.173,.336,0x424949)
        b.box(0,y-.39,.133,e.w+.13,.096,.393,0x6f7170)
        for(const x of [-u+.194,0,u-.194]){
          b.box(x,y-1.82,.125,.362,4.654,.387,wall)
          b.box(x,y+.529,.121,.455,.141,.445,ash)
        }
        b.face('plaster',wall,[-5.148,y-.064,0],[5.148,y-.064,0],[0,y+.461,0])
        for(const s of [-1,1]){
          b.beam(s*5.148,y,0,y+.484,.053,.134,.161,slate)
        }
      }
    })
  }
}

// 443 Dominion Road. 363639453, 363639457 and 359426853 establish the
// raised parapet, pair of cantilevers, blue end wall and braced directory
// mast. Use the survey's current Musicworks tenancy for the shop and mast.
const enamel=0x1b5992
function directory(b,e,x,z,name){
  const grade=b.ground(e.cx+e.nz*x+e.nx*z,e.cz-e.nx*x+e.nz*z)
  b.at(x,grade,z,Math.PI*.5,()=>{
    const top=7.564
    b.box(0,top*.5-.272,0,.188,top+.582,.181,concrete,'paint',.604)
    b.box(0,.093,0,.312,.167,.308,ash)
    b.line(0,-.176,1.024,0,3.898,0,.139,.171,concrete)
    b.hit(0,.54,.246,1.238)
    b.box(-1.162,top-2.13,0,2.202,4.325,.187,black)
    for(const side of [-1,1])b.at(-1.162,top,0,side<0?Math.PI:0,()=>{
      b.label(name.toUpperCase(),0,-.415,.106,2.018,.417,0x4cabdc,black,'shop')
      const labels=['GUITARS','PIANOS','DRUMS','KEYBOARDS','AUDIO']
      for(let i=0;i<labels.length;i++){
        if(b.level===2)break
        const y=-1.155-i*.644
        b.label(labels[i],0,y,.108,1.536,.239,white,black,'shop')
        line(b,0,y-.315,.105,2.071,.022,0x7a8281)
      }
      line(b,0,-.809,.108,2.163,.041,0x91989a)
    })
    b.box(-1.159,top-2.152,0,2.203,.061,.218,ash)
    b.box(-1.154,top+.053,0,2.27,.082,.237,slate)
  })
}
function showroom(b,m,lines,base){
  const capY=base+m.r[4]*.1,roofY=base+m.r[3]*.1+.558
  const col=0x323437,chrome=0x949b9d
  const name=customers(b,m)[0]?.name||'Musicworks'
  flat(b,lines,roofY,0x9ba4a7)
  for(const [i,e] of lines.entries()){
    b.at(e.cx,0,e.cz,e.yaw,()=>{
      const a=e.w*.5
      const low=bottom(b,e)
      if(i!==2){
        const finish=i===3?enamel:i===1?0x63686a:0xbcb9b0
        panel(b,e,finish,roofY,.001,'batten')
        cap(b,e,roofY,chrome,.093)
        if(i===0){
          elevation(b,-a+.351,low+.653,a-.351,roofY-.596,.042,7,17,finish,2)
          return
        }
        const front=i===1?1:-1
        for(let j=0;j<8;j++){
          const x=front*e.w*((j+.518)/8-.5)
          b.box(x,roofY-4.711,.03,.105,9.418,.139,shade(finish,.835))
          if(j<6)joinery(b,x+front*.233,roofY-1.21,.065,2.662,.818,chrome,3,null)
        }
        if(i===3){
          const x=-a+3.184
          b.box(x,roofY-1.323,.073,4.825,1.382,.111,0x195186)
          b.label(name,x,roofY-1.316,.148,4.37,.693,white,0x195186,'shop')
          for(const s of [-1,1])line(b,x,roofY-1.31+s*.546,.146,4.542,.039,white)
        }
        if(!b.level){
          const x=front*(a-.281)
          b.pipe([x,low,.137],[x,roofY,.137],.072,chrome,'paint',.072,7,false)
        }
        return
      }
      panel(b,e,enamel,roofY,0,'batten')
      const y=capY-1.867
      const w=21.156
      // Front and return strips have their own roof lips. The wide glass
      // opening under the charcoal sign is recessed behind the metal portal.
      b.box(0,capY-.494,.334,w,1.018,.709,col,'plaster')
      b.box(0,capY+.016,.341,w+.043,.066,.771,slate)
      const clear=w*.5-1.039
      b.label(name.toUpperCase(),0,capY-.413,.706,4.882,.614,white,col,'shop')
      b.box(0,y+.405,.26,w,.877,.53,0x20252a)
      const frame={frame:0x3d4549,head:y,depth:0,retail:true,units:[1]}
      const p={body:col,podium:2,trim:black,seed:m.id,salt:137}
      const unit={t:0,w:clear*2,x:e.cx,z:e.cz,grade:55.387,stock:6}
      display(b,unit,y+.389,0,p,frame,0)
      for(const s of [-1,1]){
        const t=clear+.507,x=(a+t+.479)*.5*s,span=a-t-.479
        b.box(s*t,y-1.184,.331,1.085,4.157,.675,col,'plaster',.512)
        elevation(b,x-span*.5,54.953,x+span*.5,y-.066,.065,22,19,black,1,4)
        for(let j=0;j<5;j++)b.box(x+span*(j*.25-.5),y-1.673,.104,.082,3.428,.122,blue)
        b.box(x,55.006,.115,span,.986,.287,blue)
        for(let j=0;j<2;j++)line(b,x,y-.111-j*1.572,.174,span,.092,blue)
        const u=(a+6.378)*.5*s
        b.box(u,y-.38,1.76,a-6.352,.179,3.557,slate,'paint',.79)
        b.box(u,y-.304,3.508,a-6.297,.231,.163,chrome)
        b.box((a-.168)*s,y-.497,1.732,.148,.245,3.368,coal)
        b.box(s*(a-1.441),y-.525,2.166,1.387,.071,.158,0xfff9ef)
      }
      b.box(0,y+.066,1.459,w+.731,.232,2.918,col,'paint',.599)
      b.box(0,y+.181,2.916,w+.798,.298,.144,chrome)
      b.box(0,y+.129,2.985,w+.801,.121,.052,slate)
      for(let j=-3;j<=3;j++){
        const t=3.073*j
        b.box(t,y-.103,1.483,.116,.122,2.786,black)
        if(b.level)continue
        b.box(t,y-.179,1.265,.674,.048,.148,0xeee5bc)
        if(Math.abs(j)<3)b.box(t,56.654,.185,2.724,.057,.013,0xaeb0af)
      }
      courtyard(b,e)
      directory(b,e,15.239,9.14,name)
    })
  }
}
