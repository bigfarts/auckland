// Aluminium superstructure, passenger saloon, weather deck and wheelhouse.
// Cabin walls are built around openings. The centre passage runs all the
// way between the aft landing and foredeck.
import {plate} from './quay-ferry-signs.js'
import {promenadeDeck} from './quay-ferry-prom.js'
import {aroundFlight,houseSizes} from './ferry-passenger-access.js'
import {aftStair,edgeAt} from './quay-ferries.js'

const white=0xe5e7e3,trim=0xd0d6d5,frame=0x23292d,glazing=0x24353f,steel=0x8e969b
const safety=0xd1a33a,door=0x343f45,rim=0x6c777c
const at=(x,d,y)=>[x,y,-d]

function partition(b,f,d,s){
  const {aisle,w,h}=f
  const x=w-.177,enclosure=2.057
  const panel=(l,r,a,c,col,id='marine',off=0)=>{
    const z=-d-s*off
    b.face(id,col,[l,a,z],[r,a,z],[r,c,z],[l,c,z])
  }
  const pane=(l,r)=>panel(l,r,.851,h-.26,glazing,'ferryGlass')
  panel(-aisle,aisle,enclosure,h,white)
  b.box(0,.019,-d,aisle*2,.029,.173,steel)
  for(const q of [-1,1]){
    const l=aisle*q,a=x*q
    panel(l,a,0,.851,trim)
    panel(l,a,h-.26,h,white)
    pane(l,a)
    b.box(l,enclosure*.5,-d,.081,enclosure,.102,door)
    b.box(a,h*.48,-d,.112,h*.96,.109,white,'marine')
    if(!b.level){
      const u=l+q*.063,v=l+q*.87
      panel(u,v,.236,1.966,0xabb7b9,'paint',.065)
      panel(u+q*.072,v-q*.061,.941,1.845,glazing,'marine',.071)
      b.pipe(at(u+q*.094,d+s*.117,.932),at(u+q*.094,d+s*.117,1.46),.021,steel,'marine',.021,5)
      for(let k=0;k<3;k++){
        const u=l+(a-l)*(k+1)/4
        b.box(u,h*.575,-d,.036,h*.695,.052,frame)
      }
    }
  }
  if(!b.level){
    b.box(0,enclosure-.041,-d,aisle*2,.078,.114,door)
    b.box(0,enclosure+.066,-d,.487,.121,.157,0x21724c)
    b.box(0,.042,-d-s*.114,aisle*2-.067,.011,.052,safety)
    b.box(0,.058,-d-s*.068,.616,.082,.043,frame)
    for(const t of [-1,1]){
      const z=-d-t*.084
      plate(b,2,.214*t,z,-.214*t,z,enclosure+.004,.122)
      const u=(f.aisle+.461)*s
      plate(b,3,u+t*.228,z,u-t*.228,z,.61,.117)
    }
    plate(b,5,.287*s,-d-s*.093,-.287*s,-d-s*.093,.024,.067)
  }
}
function portlights(b,f,s){
  const {w,h,aft,fore,big}=f
  const n=Math.round((fore-aft)/(big?1.36:1.187))
  const point=(d,y,off=0)=>at((w-.107-.07*y/h+off)*s,d,y)
  const sill=t=>.718+.113*Math.cos(t*4.81)+.303*t**4
  const crown=t=>h-.236-.463*t**5-.183*(1-t)**7
  const p=(k,r=0)=>{
    const t=k/n,d=aft+(fore-aft)*t
    return [point(d,0,r),point(d,sill(t),r),point(d,crown(t),r),point(d,h,r)]
  }
  for(let j=0;j<n;j++){
    const a=p(j),c=p(j+1)
    if(b.level){
      b.face('marine',white,a[0],c[0],c[1],a[1],null,[.816,.839,1,1])
      b.face('ferryGlass',glazing,a[1],c[1],c[2],a[2])
      b.face('marine',white,a[2],c[2],c[3],a[3],null,[1,1,.693,.693])
      const u=p(j,.018),v=p(j+1,.018)
      const frameEdge=([x,y,z],off)=>[x,y+off,z]
      b.face('paint',frame,u[1],v[1],frameEdge(v[1],.044),frameEdge(u[1],.044))
      b.face('paint',frame,u[2],v[2],frameEdge(v[2],-.047),frameEdge(u[2],-.047))
      b.line(...u[1],...u[2],j===0?.12:.042,.066,frame)
    }else{
      const u=p(j,-.035),v=p(j+1,-.035)
      b.line(...u[1],...v[1],.053,.136,rim)
      b.line(...u[2],...v[2],.046,.097,trim)
      if(j>0)b.line(...u[1],...u[2],.052,.071,door)
      if(j%3===2){
        const y=sill(j/n)
        const d=aft+(fore-aft)*j/n
        b.box((w-.101)*s,y-.188,-d,.083,.072,.42,steel)
        b.box((w-.177)*s,y-.211,-d,.059,.048,.35,0xe8e9d3,'archLantern')
      }
    }
  }
}

function hullLetters(b,f){
  const mid=f.big?f.l*.642:f.aft+(f.fore-f.aft)*.46
  const width=f.big?1.867:1.322
  for(const s of [-1,1]){
    const x=(f.w-.091)*s,a=-mid+s*.5*width,v=-mid-s*.5*width
    plate(b,0,x,a,x,v,.107,f.big?.413:.311)
    const u=(f.w-.093)*s
    const c=v-s*.147
    plate(b,1,u,c,u,c-s*1.436,.174,.124)
  }
  plate(b,1,-1.187,-.608,1.187,-.608,.145,.193)
  // The lifering faces the saloon, opposite to the exterior port name.
  const ring=f.side*(f.w-1.036)
  plate(b,7,ring+.219,-.773,ring-.219,-.773,.278,.103)
}

function bench(b,x,d,y,n,col,interior=false){
  const l=x-n*.243,r=x+n*.243,main=y<.45||interior
  const p=(u,a,h)=>at(u,d+a,y+h)
  b.face('paint',col,p(l,-.184,.442),p(r,-.184,.442),p(r,.254,.442),p(l,.254,.442))
  b.face('paint',0x323c42,p(l,.254,.441),p(r,.254,.441),p(r,.251,.297),p(l,.251,.297))
  const handle=main&&(interior||Math.abs(x)<2.019)
  for(let j=0;j<n;j++){
    const a=l+j*.486+.022,c=a+.442
    const q=(u,h,t=0)=>p(u,-.232-h*.087+t,h)
    const outer=[q(a,.386),q(c,.386),q(c,1.012),q(a,1.012)]
    const left=q(a+.046,1.067),right=q(c-.046,1.067)
    b.face('paint',main?0x415361:0x626d73,...outer,null,[.53,.55,.939,.971])
    b.face('paint',main?rim:trim,outer[3],outer[2],right,left)
    b.face('paint',col,p(a,-.151,.441),p(c,-.151,.441),p(c,-.286,1.015),p(a,-.286,1.015),
      null,[.563,.557,.981,1])
    b.face('paint',trim,p(a,-.285,1.013),p(c,-.285,1.013),right,left)
    b.face('paint',rim,outer[0],p(a,-.147,.435),p(a,-.283,1.015),outer[3])
    b.face('paint',rim,outer[1],p(c,-.147,.435),p(c,-.283,1.015),outer[2])
    if(!main)continue
    b.face('paint',col,q(a+.031,.623,-.006),q(c-.031,.623,-.006),q(c-.031,.961,-.006),q(a+.031,.961,-.006))
    b.face('paint',rim,q(a+.035,.659,-.011),q(c-.035,.659,-.011),q(c-.035,.683,-.011),q(a+.035,.683,-.011))
    if(handle&&j===(x>0?0:n-1)){
      for(const u of [a+.095,c-.095])
        b.face('marine',trim,q(u-.012,1.029),q(u+.012,1.029),q(u+.012,1.163),q(u-.012,1.163))
      b.face('marine',trim,q(a+.079,1.131),q(c-.079,1.131),q(c-.079,1.163),q(a+.079,1.163))
    }
  }
  for(const u of [l,r]){
    b.face('paint',steel,p(u,-.274,.035),p(u,-.136,.035),p(u,-.185,.683),p(u,-.282,.683))
    b.face('paint',rim,p(u,-.18,.637),p(u,.224,.637),p(u,.212,.681),p(u,-.19,.681))
    if(main)b.face('paint',door,p(u,-.18,.683),p(u,.224,.683),p(u,.211,.709),p(u,-.19,.709))
  }
}
function seating(b,f){
  const {w,h,aisle,aft,fore}=f
  const n=Math.floor((fore-aft-1.15)/.956),rows=Math.min(6,Math.floor((w-aisle-.264)/.502))
  const pitch=(fore-aft-1.15)/n
  for(const s of [-1,1]){
    b.box(s*(aisle+.197),h-.078,-(aft+fore)*.5,.396,.076,fore-aft-.112,0x8c9a9e)
    for(let j=0;j<n;j++){
      const d=aft+.724+(j+.5)*pitch
      if(rows<5)bench(b,s*(aisle+rows*.243),d,0,rows,j%4===2?0x3f6178:0x29506a)
      else{
        bench(b,s*(aisle+.729),d,0,3,0x265277)
        bench(b,s*(w-.255-(rows-3)*.243),d,0,rows-3,0x3f6082)
      }
      if(j%2===0){
        b.box(s*(aisle+.201),h-.119,-d,.133,.021,1.18,0xb4bab7,'archLantern')
        const x=s*(aisle-.036),v=d-.274
        b.pipe(at(x,v,.01),at(x,v,h-.104),.021,steel,'marine',.021,5,false)
        b.pipe(at(x,v,h-.147),at(x,v,h-.08),.048,rim,'marine',.039,6)
        b.pipe(at(x,v,.006),at(x,v,.093),.044,frame,'marine',.036,6)
        b.box(s*(aisle+.201),h-.112,-d,.171,.011,1.286,steel)
      }
    }
    b.box(s*(aisle-.054),.011,-(aft+fore)*.5,.031,.013,fore-aft-.17,0x687c84)
    b.box(s*(aisle+.13),.004,-(aft+fore)*.5,.273,.008,fore-aft-.113,0x394247)
  }
  // Overhead equipment panels and cross seams between ceiling trays.
  for(let j=0;j<=n;j+=2){
    const d=aft+.414+j*pitch
    b.box(0,h-.03,-d,2*w-.438,.021,.032,0x98a4a5)
    if(j%6!==0)continue
    b.box(0,h-.042,-d,.42,.054,.329,trim)
    b.pipe(at(0,d,h-.09),at(0,d,h-.043),.089,0xd4dbd7,'paint',.119,9)
    b.pipe(at(0,d,h-.092),at(0,d,h-.087),.066,0x849496,'paint',.067,9)
  }
}
export function passengerCabin(b,f){
  const {h,fore,w}=f
  if(b.level){
    const from=1.131,to=fore+.337
    const stairs=aftStair(f),edge=w-.08
    if(f.dynamic){
      b.box(0,h+.136,-1.168,.372,.219,.207,rim)
      b.box(0,h+.135,-1.112,.204,.145,.171,0xe8e3cf)
    }
    const plank=(l,r,d,e)=>b.box((l+r)*.5,h+.061,-(d+e)*.5,r-l,.162,e-d,white,'marine')
    if(f.decks)aroundFlight(f.decks.stairs[0],-edge,edge,from,to,plank)
    else if(stairs){
      const {x,half,from:a,to:c}=stairs
      plank(-edge,edge,c,to)
      plank(-edge,edge,from,a)
      plank(-edge,x-half,a,c)
      plank(x+half,edge,a,c)
    }else plank(-edge,edge,from,to)
    for(const s of [-1,1]){
      b.box((w-.146)*s,h-.024,-(from+to)*.5,.147,.144,to-from,trim,'marine')
      // A pair of columns under the aft soffit leave room at the plate.
      b.box((w-.253)*s,h*.5,-1.353,.093,h,.115,0xadb6b8)
    }
  }else{
    hullLetters(b,f)
    seating(b,f)
  }
  partition(b,f,f.aft,-1)
  partition(b,f,f.fore,1)
  for(const s of [-1,1])portlights(b,f,s)
}

function bridge(b,f,y,d,a,w,h){
  // The bridge has a continuous curved eyebrow. Rake the front glass
  // outwards at the top, and taper the dark band aft to a narrow return.
  const big=f.big,id=f.id
  const roof=id==='pier4e'?0x184173:white
  const side=[0,.042,.127,.28,.477,.686,.843,.925,1]
  const sections=[]
  function panel(s,t,angle=0){
    const flare=big?.872:.653
    const bend=Math.max(0,(t-.716)/.284)
    const x=s*(w-.086*t-flare*(1-Math.cos(angle)))
    const q=d+(a-d-flare)*t+flare*Math.sin(angle)
    const start=big?.787+.537*(1-t)**4:.709+.184*(1-t)**2
    const end=h-.409-.365*(1-t)**4+.106*bend
    const crown=h-.138+.167*Math.sin(t*Math.PI)-.237*(1-t)**5
    const atHeight=(z,off=0)=>[x*(1-.048*z/h)+s*off,y+z,
      -q-(t*.277+.061)*z/h-Math.sin(angle)*off]
    return [atHeight(0),atHeight(start),atHeight(end),atHeight(crown),
      atHeight(crown-.047,.139),atHeight(end+.039,.036)]
  }
  for(const s of [-1,1]){
    const span=side.map(t=>panel(s,t))
    for(const theta of [.432,.923,Math.PI*.5])span.push(panel(s,1,theta))
    sections.push(...(s<0?span:span.reverse()))
  }
  const ridge=at(0,d+(a-d)*.447,y+h+.183)
  const extend=(p,delta)=>[p[0],p[1]+delta,p[2]]
  for(let i=1;i<sections.length;i++){
    const u=sections[i-1],v=sections[i]
    const fore=u[0][0]*v[0][0]<0
    if(b.level){
      b.face('marine',white,u[0],v[0],v[1],u[1],null,[.779,.779,1,1])
      b.face('ferryGlass',glazing,u[1],v[1],v[2],u[2])
      b.face('marine',roof,u[2],v[2],v[3],u[3])
      b.face('marine',roof,u[3],v[3],v[4],u[4])
      b.face('marine',roof,u[4],v[4],v[5],u[5],null,[1,1,.833,.833])
      b.face('marine',roof,u[3],v[3],ridge)
      b.face('paint',frame,u[1],v[1],extend(v[1],.049),extend(u[1],.049))
      b.face('paint',frame,u[2],v[2],extend(v[2],-.072),extend(u[2],-.072))
      if(i%2===0||fore)b.line(...u[1],...u[2],.057,.068,frame,'marine')
    }else{
      b.line(...u[5],...v[5],.042,.075,steel,'marine')
      if(!fore)continue
      const n=Math.round((v[0][0]-u[0][0])/1.074)
      const blend=(j,k)=>u[j].map((x,i)=>x+(v[j][i]-x)*k/n)
      for(let j=1;j<=n;j++){
        const [x,l,z]=blend(1,j)
        b.line(x,l,z,...blend(2,j),.083,.102,frame)
        b.line(x-.588,l+.022,z-.067,x-.329,l+.66,z-.141,.024,.027,frame)
        b.line(x-.329,l+.66,z-.141,x-.461,l+.201,z-.117,.034,.021,frame)
      }
    }
  }
  if(b.level){
    b.face('marine',white,sections[0][0],sections.at(-1)[0],sections.at(-1)[3],sections[0][3])
    b.face('marine',roof,sections[0][3],sections.at(-1)[3],ridge)
    b.box(0,y+.437,-a+.791,w*1.429,.835,1.024,0x333a3e)
    b.box(0,y+.908,-a+.894,w*1.477,.106,1.213,0x252c32)
    b.box(0,y+h-.25,-d-(a-d)*.4,w*1.873,.129,a-d-.796,0x40484b)
  }else{
    for(const s of [-1,0,1]){
      b.box(s*1.036,y+1.054,-a+1.28,.533,.341,.08,door)
      b.box(s*1.036,y+.567,-a+1.884,.473,.926,.234,0x42454a)
    }
    for(const s of [-1,1]){
      b.pipe(at(s*(w-.742),a-.243,y+h-.074),at(s*(w-.742),a-.214,y+h+.061),.099,
        s>0?0x19a571:0xca3836,f.dynamic?'paint':'archLantern',.099,7)
    }
  }
}

function radar(b,f,d,y){
  if(b.level){
    b.pipe(at(0,d,y-.106),at(0,d-1.063,y+2.98),.203,white,'marine',.096,7)
    b.box(0,y+2.258,-d+.561,1.268,.078,.636,white,'marine')
    b.pipe(at(0,d-.573,y+2.278),at(0,d-.573,y+2.617),.153,trim,'marine',.223,7)
    b.box(0,y+2.644,-d+.573,1.949,.121,.163,white,'marine')
    b.pipe(at(0,d-1.063,y+2.88),at(0,d-1.063,y+3.973),.053,steel,'marine',.032,5)
  }else{
    b.box(0,y+1.293,-d+.443,1.587,.061,.095,white,'marine')
    for(const s of [-1,1]){
      b.pipe(at(.684*s,d-.439,y+1.306),at(.697*s,d-.465,y+3.867),.015,steel,'paint',.007,5)
      b.pipe(at(.679*s,d-.417,y+1.312),at(.679*s,d-.417,y+1.436),.061,s>0?0x1a9d6d:0xcb4837,f.dynamic?'paint':'archLantern',.062,6)
      b.pipe(at(.334*s,d-.446,y+1.43),at(.334*s,d+.055,y+1.419),.046,steel,'marine',.145,8)
    }
    b.pipe(at(0,d-1.064,y+3.137),at(0,d-1.064,y+3.289),.081,0xeae4c6,f.dynamic?'paint':'archLantern',.078,7)
  }
}

function leisure(b,f,y,a,d,w){
  const {h,big,id}=f
  const roof=h-.174,m=d-a
  const n=Math.max(3,Math.round(m/1.041))
  for(const s of [-1,1]){
    const at=(t,y1,o=0)=>{
      const u=s*(w+o-.129*y1/roof)
      const q=a+t*m+y1*(.237-.157*t)
      return [u,y+y1,-q]
    }
    const row=t=>{
      const low=.536+.136*t*t+.087*(1-t)**3
      const high=roof-.199-.254*t**5
      return [at(t,0),at(t,low),at(t,high),at(t,roof)]
    }
    for(let k=0;k<n;k++){
      const a=row(k/n),c=row((k+1)/n)
      if(b.level){
        b.face('marine',white,a[0],c[0],c[1],a[1])
        b.face('ferryGlass',glazing,a[1],c[1],c[2],a[2])
        b.face('marine',white,a[2],c[2],c[3],a[3])
        b.line(...a[1],...a[2],.063,.064,id==='pier4e'?0x1a3b53:frame)
      }else{
        b.line(...a[2],...c[2],.036,.046,steel)
        b.line(...a[1],...c[1],.037,.061,steel)
        b.line(...a[1],...a[2],.033,.072,trim)
      }
    }
    const last=row(1)
    if(b.level){
      b.line(...last[0],...last[3],.437,.243,white,'marine')
      b.line(...row(0)[0],...row(0)[3],.131,.149,white,'marine')
      if(!f.decks)b.box(s*(w-.47),y+.569,-(a+d)*.5,.461,.673,m-.277,0x454f59)
    }else if(!f.decks){
      const count=Math.round(m/.964)
      for(let j=0;j<count;j++){
        b.box(s*(w-.746),y+.897,-a-m*(j+.48)/count,1.102,.469,.114,0x2a4562)
      }
    }
  }
  if(b.level){
    const height=f.decks&&big?f.decks.top-.106:y+roof-.008
    b.box(0,height,-(a+d)*.5-.053,w*2,.181,m+.253,white,'marine')
    if(!f.decks)b.box(0,y+roof-.116,-(a+d)*.5-.084,w*1.903,.082,m+.119,rim)
    if(!f.decks)b.box(0,y+roof*.5,-a-.067,w*1.969,roof,.094,0x4d585e)
  }
  if(f.decks||!big)return
  if(!b.level)for(const s of [-1,1]){
    b.box(s*(w-.902),y+1.102,-a+.013,.961,1.818,.109,trim)
    b.box(s*(w-.902),y+1.359,-a+.082,.836,.941,.037,glazing,'marine')
    b.box(s*(w-1.263),y+.964,-a+.117,.023,.219,.067,frame)
  }
}

function funnel(b,f,s,y,d,height){
  const w=f.w-.095,big=f.big
  const at=(a,u,t)=>[(w-a)*s,y+height*t,-d-u]
  const z=big?2.011:1.26
  // Return across the top and both vertical sides of the fairing.
  const ring=a=>[at(a,0,0),at(a,z,0),at(a,z+1.483,1),at(a,1.837,1)]
  const outside=ring(.011),inside=ring(.436)
  if(b.level){
    b.face('marine',white,...outside)
    b.face('marine',trim,...inside)
    for(let i=1;i<4;i++)b.face('marine',white,outside[i],outside[(i+1)%4],inside[(i+1)%4],inside[i])
    if(big){
      b.pipe(at(.209,z+.507,.96),at(.209,z+.147,1.144),.174,steel,'marine',.141,7)
      b.pipe(at(.209,z+.166,1.13),at(.209,z+.048,1.18),.14,frame,'marine',.15,7)
    }
  }else{
    for(let i=0;i<8;i++){
      const a=z+1.04-i*.068
      b.face('paint',door,at(-.007,a,.704),at(-.007,a-.038,.704),
        at(-.007,a+.209,.926),at(-.007,a+.247,.926))
    }
    if(!big)return
    b.face('marine',0x196a95,at(-.012,.476,.166),at(-.012,1.916,.166),
      at(-.012,2.412,.48),at(-.012,1.822,.427))
    b.face('marine',0xcb533d,at(-.014,.765,.121),at(-.014,2.066,.121),
      at(-.014,2.512,.322),at(-.014,1.706,.194))
  }
}


// The fast ferries have a curved shoulder sweeping from the foredeck to
// the upper cabin. Keep the bow open between the two bulwarks.
function shoulder(b,f,s){
  const {l,h,w,fore}=f
  const from=fore-1.885,to=l-.137
  const lip=t=>{
    const d=from+t*(to-from)
    const low=.587+.337*t**1.6
    const high=h+.143-(h-.93)*t**1.68
    const u=edgeAt(f,d)*s
    const p=(x,y)=>[u-x*s,y,-d]
    return [p(.003,0),p(.006,low),p(.12,high),p(.213,high),p(.183,low),p(.094,0)]
  }
  const count=12
  for(let j=0;j<count;j++){
    const a=lip(j/count),c=lip((j+1)/count)
    if(b.level){
      b.face('marine',white,a[0],c[0],c[1],a[1],null,[.864,.863,1,1])
      b.face('marine',white,a[2],c[2],c[3],a[3])
      b.face('marine',trim,a[4],c[4],c[5],a[5])
      if(j>=4){
        b.face('marine',trim,a[3],c[3],c[4],a[4],null,[.967,.969,.818,.834])
        b.face('marine',white,a[1],c[1],c[2],a[2])
      }else{
        b.face('ferryGlass',glazing,a[1],c[1],c[2],a[2])
      }
      if(j===count-1){
        b.face('marine',white,c[1],c[2],c[3],c[4])
        b.face('marine',white,c[0],c[1],c[4],c[5])
      }
    }else{
      b.line(...a[2],...c[2],.058,.087,trim,'marine')
      if(j<4)b.line(...a[1],...a[2],.049,.061,frame,'marine')
    }
  }
}
function upperRail(b,x,z,u,d,y){
  const l=Math.hypot(x-u,z-d)
  const p=(t,h)=>at(x+(u-x)*t,z+(d-z)*t,y+h)
  if(b.level)b.line(...p(0,1.044),...p(1,1.044),.056,.05,steel,'marine')
  else{
    for(let i=0;i<=Math.ceil(l/1.32);i++){
      const t=i/Math.ceil(l/1.32)
      b.line(...p(t,0),...p(t,1.044),.041,.037,steel,'marine')
    }
    for(const h of [.318,.614,.908])
      b.face('marine',steel,p(0,h),p(1,h),p(1,h+.029),p(0,h+.029))
  }
}
export function upperDeck(b,f){
  const {w,fore,big,id}=f
  const {roof,span,high,nose,tail,deck}=houseSizes(f)
  const y=roof+high
  if(tail-deck>1.74)leisure(b,f,roof,deck,tail,span)
  const inset=id==='queensS'?.566:id==='queensN'?.442:.079
  bridge(b,f,roof,tail,nose,span-inset,high)
  radar(b,f,nose-(big?3.844:2.62),y)
  if(f.decks)promenadeDeck(b,f,bench,upperRail)
  else if(b.level){
    const stairs=aftStair(f)
    const u=stairs?stairs.x+f.side*stairs.half:span
    const v=stairs?span*f.side:-span
    b.box((u+v)*.5,roof+.008,-(1.213+deck)*.5,Math.abs(u-v),.016,deck-1.213,0x848c90)
    if(big)b.box(0,y-.073,-(1.518+deck+.766)*.5,w*2-.151,.156,deck+.766-1.518,white,'marine')
  }
  if(b.level){
    if(!big)b.box(0,roof+.204,-fore,w*2-.201,.336,.115,white,'marine')
    else{
      const p=(s,t,y)=>[s*(w-.183-t*.566),roof+y,-fore-.329-t*.936]
      b.face('marine',white,p(-1,0,0),p(1,0,0),p(1,1,-.437),p(-1,1,-.437))
      b.face('marine',trim,p(-1,1,-.437),p(1,1,-.437),p(1,1,-.552),p(-1,1,-.552))
      for(const s of [-1,1])b.face('marine',white,p(s,0,0),p(s,1,-.437),p(s,1,-.552),p(s,0,-.237))
    }
  }
  for(const s of [-1,1]){
    funnel(b,f,s,roof,deck-.477,big?high+1.993:high+.34)
    upperRail(b,span*s,1.293,span*s,deck,roof)
    if(big)shoulder(b,f,s)
    else upperRail(b,span*s,nose-.108,span*s,fore,roof)
    if(big){
      upperRail(b,span*s,1.663,span*s,tail-.316,y+.019)
      if(b.level)b.box(span*s,roof+high*.5,-1.697,.089,high,.089,white)
      if(!b.level&&!f.decks){
        for(let j=0;j<=5;j++)
          bench(b,s*2.267,2.343+j*.872,y+.021,5,0x979d9e)
        for(let j=0;j<4;j++)bench(b,s*1.177,2.444+j*.944,roof+.021,4,0x305674)
      }
    }else if(!b.level&&!f.decks&&id!=='queensN'){
      for(let j=0;j<2;j++)bench(b,s*1.066,2.086+j*.955,roof+.013,3,0x29527a)
    }
  }
  upperRail(b,-span,1.293,span,1.293,roof)
  if(!big)upperRail(b,-span,fore,span,fore,roof)
  if(big)upperRail(b,-span,1.663,span,1.663,y+.019)
}
