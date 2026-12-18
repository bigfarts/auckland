// Albert Street Bluestone Wall. Use the mapped centreline, stair head
// and lower entrance, with the original courses inferred from CRL's
// removal photography and Auckland Council's reconstruction account.
// https://www.cityraillink.co.nz/newsletter-november-2020/bluestone-wall-deconstruction-begins
// https://ourauckland.aucklandcouncil.govt.nz/news/2026/10/mystery-of-auckland-s-historic-bluestone-wall-finally-solved/
import {shade} from '../mesh.js'
import {clamp,hash,mix,noise} from './world.js'
import {nearAlbert,bx,bz,length,ux,uz,nx,nz,terrace,stairs} from './streetscape-albert-levels.js'

const yaw=Math.atan2(nx,ux)
const top=u=>terrace(u,0,true)+.132
const bottom=u=>terrace(u,0,false)+.132
const tones=[0x777d82,0x82878a,0x75777a,0x707784,0x696e72,0x7f817e,0x81868b,0x767a7c,0x74797e]
const lime=0xd3cfc4,iron=0x313337,stone=0x919799
const gate=41.925,radius=.843,entry=bottom(gate)+.027,spring=entry+2.018

const owns=(b,u,t=0)=>b.covers(bx+ux*u+nx*t,bz+uz*u+nz*t)
const opening=u=>spring+Math.sqrt(Math.max(0,radius*radius-(u-gate)**2))

// Each block has a recessed perimeter and an uneven, slightly convex
// face. Random UV origins keep adjacent split stones distinct.
function dressed(b,p,col,seed,depth=.064){
  const n=p.length
  let x=0,y=0
  for(const v of p){x+=v[0]/n;y+=v[1]/n}
  const outside=[],front=[]
  const u=noise(seed,7),v=noise(seed,13)
  const tilt=.046*(noise(seed,19)-.5)
  for(let i=0;i<n;i++){
    const [a,c]=p[i]
    const taper=.032+.121*noise(seed,i,307)
    outside.push([a,c,depth])
    const h=.014+.032*noise(seed,i,395)+tilt*(a-x)
    front.push([mix(a,x,taper),mix(c,y,taper),depth+h])
  }
  function face(a,c,d,e,ao){
    const uv=[]
    for(const q of [a,c,d,e])if(q)uv.push(u+(q[0]-x)*.493,v-(q[1]-y)*.493)
    b.face('aggregate',col,a,c,d,e,uv,ao)
  }
  for(let i=0;i<n;i++){
    const j=(i+1)%n
    face(outside[i],outside[j],front[j],front[i],[.56,.76,1,.981])
    if(i&&j)face(front[0],front[i],front[j])
  }
}

function masonry(b){
  // Continuous backing and coping cover both exposed edges of the split
  // terrain. The first courses end below the lower pavement on the slope.
  const stops=[0,gate-radius]
  for(let i=1;i<=22;i++)stops.push(gate-radius*Math.cos(Math.PI*i/22))
  stops.push(length)
  for(let i=1;i<stops.length;i++){
    const l=stops[i-1],r=stops[i],arched=i>1&&i<stops.length-1
    const n=Math.ceil((r-l)/1.255)
    for(let j=0;j<n;j++){
      const a=mix(l,r,j/n),c=mix(l,r,(j+1)/n),middle=(a+c)*.5
      if(!owns(b,middle))continue
      const low=u=>arched?opening(u)-.033:bottom(u)-.23
      const ao=arched?.68:.54
      const id=b.level?'rock':'aggregate'
      b.face(id,b.level?0x747471:lime,[a,low(a),.064],[c,low(c),.064],
        [c,top(c)+.026,.064],[a,top(a)+.026,.064],null,[ao,ao,.83,.83])
      b.face('kerb',stone,[a,top(a)-.072,-.144],[a,top(a)-.072,.064],
        [c,top(c)-.072,.064],[c,top(c)-.072,-.144])
    }
  }
  if(b.level)return
  let offset=-.016
  for(let row=0;row<19;row++){
    const h=.254+noise(row,927)*.054
    let a=0,i=0
    while(a<length-.003){
      const seed=hash(row,i++,543)
      const width=(row%2&&a===0?.268:.402)+.341*noise(seed,33)
      const c=a+width+.238>length?length:a+width
      const centre=(a+c)*.5
      if(owns(b,centre)&&bottom(centre)-.051<top(centre)-offset){
        const lo=a+.003+.004*noise(seed,93),hi=c-.003-.004*noise(seed,94)
        const lower=u=>top(u)-offset-h+.004+.004*noise(seed,u)
        const upper=u=>top(u)-offset-.003-.003*noise(seed,u,278)
        const y=upper(centre),gap=Math.abs(centre-gate)
        let start=lo,end=hi
        if(gap<radius+.41&&y<spring+radius+.02){
          const spread=Math.sqrt(Math.max(0,(radius+.023)**2-Math.max(0,lower(centre)-spring)**2))
          if(centre<gate)end=Math.min(end,gate-spread)
          else start=Math.max(start,gate+spread)
        }
        if(end-start>.078){
          const polygon=[[start,lower(start)],[end,lower(end)],[end,upper(end)],[start,upper(start)]]
          if(seed%4!==0){
            // A shallow chip missing from one exposed corner.
            const k=(seed>>6)&3,p=polygon[k],l=polygon[(k+3)%4],r=polygon[(k+1)%4]
            polygon.splice(k,1,[mix(p[0],l[0],.026+.061*noise(seed,92)),mix(p[1],l[1],.047+.083*noise(seed,921))],
              [mix(p[0],r[0],.018+.08*noise(seed,522)),mix(p[1],r[1],.024+.115*noise(seed,4))])
          }
          const damp=clamp((y-bottom(centre)+noise(seed,22)*.307)/.789,.626,1)
          const tone=shade(tones[seed%tones.length],damp*(.887+.198*noise(seed,7)))
          dressed(b,polygon,tone,seed)
        }
      }
      a=c
    }
    offset+=h
  }
}

// Auckland Stonemasons’ photographs of the reinstated wall show black
// spearheads between stone piers and the stepped coping at the upper walk.
// https://archipro.co.nz/article/rebuilding-a-landmark-behind-the-relocation-of-albert-streets-bluestone-wall-auckland-stonemasons
function coping(b){
  for(const [l,r] of [[0,stairs.top],[stairs.end,length]]){
    const n=Math.ceil((r-l)/.833)
    for(let i=0;i<n;i++){
      const a=mix(l,r,i/n),c=mix(l,r,(i+1)/n),m=(a+c)*.5
      if(!owns(b,m))continue
      const col=shade(0xb6afa2,.78+noise(a,532)*.251)
      b.beam(a,top(a)+.06,c,top(c)+.06,-.016,.154,.424,col,'rock')
      b.beam(a+.003,top(a)+.201,c-.003,top(c)+.201,-.033,.137,.269,col,'rock')
      if(!b.level){
        b.beam(a,top(a)+.097,c,top(c)+.097,.191,.078,.068,0x968e84,'aggregate')
        b.beam(a+.003,top(a)+.253,c-.003,top(c)+.253,-.033,.04,.306,0xb4ac9e,'kerb')
      }
    }
  }
}

const enamel=0x2c3030
function pier(b,x,t){
  const h=top(x)+.265
  b.box(x,h+.392,t,.588,.794,.274,0x756f65,'rock')
  if(b.level<2)for(let i=0;i<3;i++){
    const y=h+.131+i*.263
    const divide=i===1?-.081:.124
    for(const [a,c] of [[-.315,divide-.004],[divide+.004,.315]]){
      b.box(x+(a+c)*.5,y,t,c-a,.256,.314,0xa49d91,'rock')
    }
  }
  b.box(x,h+.827,t,.708,.122,.394,0xb3ac9f,'kerb')
  if(b.level)return
  const y=h+.888
  const p=[[-.354,-.197],[-.354,.197],[.354,.197],[.354,-.197]]
  for(let i=0;i<4;i++){
    const [a,c]=p[i],[u,v]=p[(i+1)%4]
    b.face('kerb',0xc6bead,[x+a,y,t+c],[x+u,y,t+v],[x+u*.57,y+.073,t],[x+a*.57,y+.073,t])
  }
}

function finial(b,u,y,t,h){
  b.box(u,y+h*.5,t,.061,h,.061,enamel,'metal')
  if(b.level)return
  b.box(u,y+.078,t,.101,.214,.101,0x3b3e3e,'metal')
  for(const lift of [.172,h-.141,h+.014])
    b.box(u,y+lift,t,.09,.036,.09,enamel,'metal')
  b.pipe([u,y+h+.028,t],[u,y+h+.071,t],.048,enamel,'metal',.036,8)
  b.pipe([u,y+h+.071,t],[u,y+h+.107,t],.036,enamel,'metal',.009,7)
}

function railing(b){
  const t=-.031,h=.694
  for(const [l,r] of [[.04,stairs.top-.02],[stairs.end+.02,length-.04]]){
    const n=Math.ceil((r-l)/8.52)
    for(let i=0;i<=n;i++){
      const x=mix(l+.331,r-.331,i/n)
      if(owns(b,x))pier(b,x,t)
      if(i===n)continue
      const a=x+.309,c=mix(l+.331,r-.331,(i+1)/n)-.309
      const base=u=>top(u)+.269
      const sections=Math.ceil((c-a)/1.73)
      for(let j=0;j<sections;j++){
        const l=mix(a,c,j/sections),r=mix(a,c,(j+1)/sections)
        if(!owns(b,(l+r)*.5))continue
        b.beam(l,base(l)+h,r,base(r)+h,t,.043,.058,enamel,'metal')
        const bars=b.level===2?1:b.level?7:Math.round((r-l)/.135)
        for(let k=0;k<bars;k++){
          const u=mix(l,r,(k+.5)/bars),y=base(u)
          b.box(u,y+h*.5,t,.018,h+.011,.018,enamel,'metal')
          if(b.level)continue
          b.box(u,y+h+.034,t,.039,.034,.039,0x242930,'metal')
          b.pipe([u,y+h+.047,t],[u,y+h+.096,t],.017,enamel,'metal',.037,4,false)
          b.pipe([u,y+h+.096,t],[u,y+h+.209,t],.037,enamel,'metal',.002,4,false)
        }
      }
    }
  }
}

// The cantilevered flight climbs northwards. Its upper landing turns
// west onto the wide road. Leave the old arched doorway open below.
function flight(b){
  const {start,end,top:head,left,right,count,run,low,high,rise}=stairs
  if(!owns(b,(start+end)*.5))return
  const centre=(left+right)*.5,width=right-left
  const elevation=u=>low+(u-start)*rise/run
  for(let i=0;i<count;i++){
    const u=start+i*run,y=low+(i+1)*rise
    b.box(u+run*.5,y-.119,centre,run+.004,.238,width,0xaba79e,'aggregate',.657)
    if(!b.level){
      b.box(u+run*.5-.009,y-.019,centre,run+.027,.039,width+.025,0xd4cfc2,'kerb')
      b.box(u+.029,y+.002,centre,.035,.006,width-.097,0x656561,'paint')
    }
  }
  b.beam(start,low-.123,head,high-.123,centre,.114,width-.04,0x8a857c,'kerb')
  b.box((head+end)*.5,high-.136,right*.5-.035,end-head+.006,.272,right+.07,0xc8c3b3,'kerb')
  for(const t of [left+.038,right-.038]){
    for(const d of [.176,1.049])b.beam(start-.023,elevation(start-.023)+d,
      head,elevation(head)+d,t,d>1?.054:.036,.051,enamel,'metal')
    for(let i=0;i<=count;i++){
      const u=start+(i+.071)*run
      if(i%9===0)finial(b,u,elevation(u)+.021,t,1.038)
      else b.box(u,elevation(u)+.542,t,.028,1.018,.031,enamel,'metal')
      if(i<count&&!b.level)b.box(u+.5*run,elevation(u+.5*run)+.548,t,.023,.984,.026,enamel,'metal')
    }
  }
  const a=right-.038,c=end-.044
  finial(b,c,high,a,1.056)
  for(const d of [.117,1.051]){
    b.box((head+c)*.5,high+d,a,c-head,.047,.054,enamel,'metal')
    b.box(c,high+d,a*.5,.054,.047,a,enamel,'metal')
  }
  for(let j=1;j<11;j++){
    b.box(mix(head,c,j/11),high+.584,a,.023,.94,.024,enamel,'metal')
    b.box(c,high+.584,a*j/11,.024,.94,.024,enamel,'metal')
  }
  if(b.level)return
  // Dark cast brackets and the wrought iron scroll below the stair.
  for(const u of [37.3,39.76,44.054]){
    const y=Math.min(high,elevation(u))-.207
    b.box(u,y-.041,centre,.145,.092,width,iron,'metal')
    b.box(u,y-.471,.139,.128,.938,.114,iron,'metal')
    b.line(u,y-.898,.127,u,y-.057,1.445,.066,.075,iron,'metal')
  }
}

function portal(b){
  if(!owns(b,gate))return
  const n=17,outer=radius+.21,depth=.166
  const curve=(a,r,z)=>[gate+r*Math.cos(a),spring+r*Math.sin(a),z]
  const black=0x26272a,concrete=0xd2ccbc
  // Recess behind the arch, used for maintenance access after the CRL
  // works. A closed gate and inner door occupy the former entrance.
  b.box(gate,entry+1.506,-.498,radius*2+.14,3.092,.09,black,'metal')
  b.box(gate,entry-.034,-.088,2*radius+.06,.08,.729,concrete,'kerb')
  for(const side of [-1,1]){
    const u=gate+side*radius
    b.box(u+side*.039,entry+1.017,-.121,.079,2.052,.557,concrete,'kerb')
    for(let j=0;j<7;j++){
      const h=(spring-entry)/7
      b.box(u+side*.104,entry+(j+.5)*h,.107,.207,h-.006,.121,stone,'aggregate')
    }
    b.box(u+side*.104,spring-.041,.097,.265,.082,.231,concrete,'kerb')
    b.box(u-side*.056,entry+1.006,-.161,.083,2.035,.063,iron,'metal')
  }
  for(let i=0;i<n;i++){
    const l=Math.PI*i/n,r=Math.PI*(i+1)/n
    const stoneCol=tones[(i*17+5)%tones.length]
    const key=i===Math.floor(n/2)
    const d=key?depth+.042:depth,R=key?outer+.059:outer
    b.face('aggregate',stoneCol,curve(l+.004,radius,d),curve(l+.004,R,d),
      curve(r-.004,R,d),curve(r-.004,radius,d))
    b.face('kerb',concrete,curve(l,radius,-.452),curve(l,radius,d),
      curve(r,radius,d),curve(r,radius,-.452))
    b.face('aggregate',stoneCol,curve(l,R,d),curve(l,R,.052),curve(r,R,.052),curve(r,R,d))
    b.face('metal',black,[gate,spring,-.15],curve(l,radius,-.15),curve(r,radius,-.15))
    if(!b.level&&i%2)b.pipe([gate,spring,-.102],curve(l,radius-.02,-.102),.013,iron,'metal',.013,5,false)
  }
  b.box(gate,spring-.023,-.121,radius*2,.085,.113,iron,'metal')
  b.box(gate,entry+1,-.384,radius*1.945,2.013,.088,0x444647,'metal')
  if(b.level)return
  for(let i=-7;i<=7;i++){
    const x=gate+i*.098
    b.box(x,entry+.938,-.146,i?.019:.051,1.851,.026,0x26272a,'metal')
  }
  for(const y of [.097,1.79])b.box(gate,entry+y,-.138,radius*1.893,.052,.045,iron,'metal')
  for(let i=-8;i<=8;i++)for(const sign of [-1,1]){
    const x=gate+i*.086
    b.beam(x-.081*sign,entry+1.806,x+.081*sign,spring-.043,-.083,.018,.023,0x4a4844,'metal')
  }
  b.box(gate+.123,entry+1.016,-.105,.146,.067,.056,0x75746e,'metal')
}

// Staggered slabs on the reinstated upper walk and lower apron. The
// narrow joint next to the kerb is a recessed linear drain.
function walkway(b){
  if(b.level)return
  const pt=(u,t,y)=>[u,terrace(u,t)+y,t]
  function strip(a,c,l,r,col,y=.145){
    const points=[pt(a,l,y),pt(a,r,y),pt(c,r,y),pt(c,l,y)]
    b.face('kerb',col,...points,[a/2.8,l/2.8,a/2.8,r/2.8,c/2.8,r/2.8,c/2.8,l/2.8])
  }
  const rows=[[-1.315,-1.093,.269],[-1.093,-.612,.799],[-.612,-.121,.799],
    [.137,.578,.835],[.578,1.019,.835],[1.019,1.46,.835],[1.46,1.901,.835],[1.901,2.342,.835]]
  for(let i=0;i<rows.length;i++){
    const [l,r,pitch]=rows[i]
    for(let a=1.38+pitch*(i%2)*.5;a<100;a+=pitch){
      const c=a+pitch,u=(a+c)*.5
      if(!owns(b,u,(l+r)*.5))continue
      if(l>0){
        if(u<3||u>98)continue
        // Keep the apron beside the stair clear of the dropped crossings.
        const width=u<40?2.13+.0096*u:u<48?2.38:u<79?2.55-.013*(u-48):2.14-.062*Math.min(13,u-79)
        if(r>width-.246||Math.abs(u-42)<2.97&&r>1.29)continue
      }
      const tint=.87+.112*noise(i,a,23)
      const col=shade(i===0?0xc4b9aa:0xd5cbbd,tint)
      strip(a+.004,c-.004,l+.003,r-.003,col)
      // Bevel shadow and one brighter lip on the sawn stone.
      strip(a-.003,a+.004,l+.002,r-.002,0x7b756e,.144)
      strip(a,c,r-.003,r+.003,0x85827c,.144)
    }
  }
  for(let i=0;i<126;i++){
    const a=1.38+.789*i,c=a+.785
    if(!owns(b,(a+c)*.5,-1.35))continue
    strip(a,c,-1.383,-1.317,0x4c4238)
    strip(a,c,-1.357,-1.338,0x262627,.148)
    strip(a,a+.036,-1.382,-1.317,0x71665a,.151)
  }
}

export function bluestone(b){
  if(!nearAlbert(b.cx,b.cz,b.size*.5))return
  b.at(bx,0,bz,yaw,()=>{
    masonry(b)
    coping(b)
    railing(b)
    portal(b)
    flight(b)
    walkway(b)
  })
}
