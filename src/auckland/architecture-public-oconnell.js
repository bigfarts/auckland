// O’Connell Street from Freyberg Place to Shortland Street. The main
// silhouettes and bay counts follow the public survey. Secondary details
// such as shutters, shop fit-outs, brasswork and tenancy signs are a
// period-informed reconstruction, not a live inventory of occupants.
// https://www.heritage.org.nz/list-details/7264/Listing
// https://www.hotcity.co.nz/latest-updates/%C2%A0shiny-new-reflection-heritage-oconnell-street
import {edges,roof} from './roofs.js'
import {field,sill} from './architecture-public-foyer.js'
import {elevation} from './architecture-elevation.js'
import {cornice} from './architecture-public-vulcan.js'
import {ocSections,ocFrame,discCentre} from './architecture-public-oconnell-plan.js'
import {ocStreet} from './night-lamps-oconnell.js'
import {stationStrip} from './night-lamps-strips.js'
import {generalBuildings,administrator} from './architecture-public-oconnell-order.js'
import {chamberRoof,chanceryFace} from './architecture-public-oconnell-chambers.js'
import {british,norfolk,tenancy,pavement,casement,trim,wall,glassBay} from './architecture-public-oconnell-fronts.js'

const sand=0xd8c9b3,grey=0xc9c8c0,cream=0xdfdcd0,white=0xe4e3db
const lead=0x75766e,brass=0xb88749,black=0x2c2b2b,ink=0x393633
const red=0x873631,iron=0x575652,pebble=0x898880
function mirrors(b){
  // The mirror and brass skin share one probe and a single draw call.
  const [x,y,v]=discCentre
  const n=b.level>1?12:b.level?24:44
  const centre=b.local(x,y,v),g=b.batch('streetMirror'),first=g.p.length/3
  b.at(x,y,v,-1.404,()=>{
    b.pipe([0,0,-.052],[0,0,.039],1.2,brass,'streetMirror',1.2,n,false)
    // A flat disc has a single optical normal. The interpolated radial
    // normals of a pipe cap turn the reflected skyline into a pinwheel.
    b.at(0,0,.039,0,()=>b.disc(0,0,0,1.2,white,'streetMirror',n),Math.PI*.5)
    b.at(0,0,-.052,0,()=>b.disc(0,0,0,1.2,brass,'streetMirror',n),-Math.PI*.5)
  },-.083)
  for(let j=first;j<g.p.length/3;j++){
    g.u[j*2]=g.p[j*3]-centre.x
    g.u[j*2+1]=g.p[j*3+2]-centre.z
  }
  b.pipe([x,y+1.147,v-.085],[x,17.278,v],.027,pebble,'metal',.022,7)
  for(const [u,h,z] of [[54.321,17.816,-5.322],[55.74,18.424,4.388]]){
    b.pipe([x,17.236,v],[u,h,z],.012,iron,'metal',.012,5,false)
    b.pipe([x,17.236,v],[x+(u-x)*.084,17.236+(h-17.236)*.084,v+(z-v)*.084],
      .033,pebble,'metal',.021,6,false)
  }
}

// The dark stone benches have a stainless insert with the historic dates
// facing the lane. They sit just outside the clear central carriageway.
function benches(b){
  if(b.level>1)return
  const sites=[[8.772,3.271],[17.061,3.382],[25.394,3.548],[68.662,3.097],
    [74.719,3.041],[86.664,2.95],[91.887,2.912]]
  for(const [u,v] of sites){
    b.at(u,pavement(b,u,v),v,Math.PI,()=>{
      b.box(0,.184,0,1.931,.459,.659,0x545655,'aggregate',.652)
      b.box(0,.414,0,1.957,.063,.673,0x565653,'metal')
      if(!b.level){
        for(const x of [-.573,.414]){
          for(const d of [-1,1])b.box(x,.557,d*.261,.056,.243,.054,0xb3b5b3,'metal')
          b.box(x,.698,0,.062,.049,.573,0xcbc9bf,'metal')
        }
        if(u===17.061)b.at(-.967,.282,.0,-Math.PI*.5,()=>{
          b.label('1840   –   1920',0,0,.007,.541,.101,0xe3e2da,0x4d5253,'vinyl')
        })
      }
      b.hit(0,0,1.949,.676)
    })
  }
}

function shopWall(b,w,h,n,name,depth=1.91,colour=ink){
  for(let i=0;i<n;i++)tenancy(b,(i/n-.5)*w,((i+1)/n-.5)*w,h,
    Math.round(w*3)+i,name?.[i],depth,colour,i%3===0?1:i%3===1?0:-1)
  if(b.level<2)trim(b,-w*.5,w*.5,h-.14,h+.091,.247,cream,.344)
}
function entrance(b,w,h){
  const a=pavement(b,0),d=2.063,soffit=a+3.351
  for(const k of [-1,1]){
    const x=k*(w*.25+.929),l=x-(w*.25-.945),r=x+(w*.25-.945)
    const n=k<0?5:4,span=(r-l)/n,base=a+.221,transom=soffit-.827
    const frame=k<0?0x333432:0x867556
    field(b,l,r,a-.519,h,-.226,k<0?grey:cream)
    elevation(b,l,base,r,transom,-.114,k<0?41:33,631+3*k,0x927c5d,1,n)
    for(let j=0;j<n;j++){
      const left=l+span*j,right=left+span
      glassBay(b,left,right,transom,soffit,-.122,642+j)
      if(k<0)trim(b,left-.069,left+.337,a,soffit,.033,grey,.218)
      else sill(b,left,(base+soffit)*.5,.074,soffit-base,.152,frame,-.066)
      if(!b.level)stationStrip(b,left+span*.5,soffit-.013,1.357,.142,.045,.142,0xffe7ba,a)
    }
    for(const p of [l,r])b.box(p,.5*(a+h),0,.179,h-a,.278,0x646b62,'plaster')
    for(const y of [base,transom,soffit])sill(b,x,y,r-l,.077,.17,frame,-.047)
    field(b,l,r,a-.519,base,-.049,grey)
    trim(b,l,r,soffit-.027,h,.083,cream,.194)
    field(b,k<0?r:1.08,k<0?-1.08:l,a-.239,soffit,-.148,0x4f3832)
    trim(b,k*1.744-.122,k*1.744+.122,a-.131,soffit,.138,0x393731,.371)
  }
  field(b,-1.441,1.441,a-.359,h,-.223,red)
  elevation(b,-.815,a+.293,.815,a+2.374,-.178,33,147,0x644236,1,2)
  for(const d of [-1,1]){
    const x=d*.453
    sill(b,d*.028,a+1.313,.054,2.116,.098,0x784638,-.114)
    trim(b,d*.861-.054,d*.861+.054,a,a+2.421,.057,0x714433,.251)
    sill(b,x,a+.183,.823,.256,.106,0x754936,-.111)
    if(!b.level){
      b.box(d*.154,a+1.038,-.029,.037,.413,.048,brass,'metal')
      for(const y of [a+.861,a+1.216])b.box(d*.154,y,-.102,.031,.03,.154,brass,'metal')
    }
  }
  b.box(0,a-.044,.046,1.911,.12,.399,lead,'kerb')
  trim(b,-1.961,1.961,soffit,h,.083,cream,.194)
  trim(b,-1.681,1.681,a+2.465,soffit,-.018,0x732e26,.261)
  b.box(0,soffit+.071,.5*d,w,.131,d,ink,'metal')
  b.box(0,soffit+.145,d-.062,w,.271,.163,black,'metal')
  stationStrip(b,0,soffit-.029,.99,.747,.063,.211,0xffdead,a)
  if(b.level<2)b.label('HOTEL  D E B R E T T',0,a+2.723,-.012,2.803,.251,0xe1c49a,0x6c2c2b,'vinyl')
}

function hotel(b,p,w,i){
  // The north and east faces descend to Shortland Street. Higher
  // transoms over that end leave room for the projecting metal lining.
  const high=p.name==='corner'&&i===4,oconnell=p.name==='hotel'&&i===0
  const h=high?11.263:11.487,rim=p.rim,l=-w*.5,r=-l
  const n=Math.max(1,Math.round(w/2.701)),pitch=w/n
  wall(b,w,5.082,rim,grey)
  if(high)entrance(b,w,h)
  else shopWall(b,w,h,Math.max(1,Math.round(w/4.89)),oconnell?
    ['hotel DeBrett','VIVACE','NO 8','KAJIKEN',null,null,null]:null,
    i===1||i===2?2.892:1.432,oconnell?0x53514c:black)
  field(b,l,r,h,rim,-.224,grey)
  const top=rim-.744
  for(let k=0;k<n;k++){
    const x=(k-(n-1)*.5)*pitch
    const width=Math.min(1.576,pitch*.711)
    const a=x-width*.5,c=x+width*.5
    for(const [u,v] of [[x-pitch*.5,a],[c,x+pitch*.5]])field(b,u,v,h,top,.002,cream)
    for(let j=0;j<2;j++){
      const base=h+(top-h)*j*.5,head=base+.5*(top-h)
      const lower=base+.641
      field(b,a,c,base,lower,.001,cream)
      casement(b,x,width,lower,head-.426,grey,728+22*j+k,grey,0,2)
      field(b,a,c,head-.426,head,.001,cream)
      if(!b.level){
        field(b,a,c,base+.138,base+.592,.038,0xb8b5aa)
        field(b,a+.106,c-.106,base+.184,base+.521,.046,grey)
      }
    }
    if(k%3===0)trim(b,x-pitch*.5-.16,x-pitch*.5+.161,h,rim,.091,grey,.179)
  }
  field(b,l,r,top,rim,.003,cream)
  cornice(b,w,top+.139,cream,.113)
  trim(b,l,r,rim-.13,rim+.071,.122,cream,.232)
}

function shopReturn(b,p,w,i){
  const royal=p.name==='royal',west=p.name==='oconnell'
  const rim=p.rim,y=royal?12.571:west?13.061:13.788
  const n=royal?3:west?2:Math.max(1,Math.round(w/4.813))
  const tint=royal?0x6f6c5f:west?0x929a9b:0xbcbab0
  const label=royal?[null,'CAHN’S',null]:p.name==='vulcan'?['SUMTHIN DUMPLIN',null]:null
  wall(b,w,6.248,rim,tint)
  shopWall(b,w,y,n,label,royal?1.018:west?.82:1.153)
  const h=rim-.726,rows=royal?3:4
  if(royal){
    elevation(b,-w*.5,y,w*.5,h,-.047,1,852,tint,rows,7)
    for(const k of [-1,-.31,.31,1]){
      const x=k*w*.459
      trim(b,x-.267,x+.267,y,h,.214,cream,.448)
      if(!b.level)for(const d of [-1,1])field(b,x+d*.154-.022,x+d*.154+.022,y,h,.222,grey)
    }
  }else{
    const n=Math.max(2,Math.round(w/(west?2.488:2.053)))
    elevation(b,-w*.5,y,w*.5,h,-.084,4,372+i*43,tint,rows,n)
    for(let k=0;k<=n;k++){
      const x=w*(k/n-.5)
      trim(b,x-.127,x+.127,y,h,.118,west?cream:white,.224)
    }
  }
  field(b,-w*.5,w*.5,h,rim,.004,cream)
  cornice(b,w,h+.317,cream,.14)
  trim(b,-w*.5,w*.5,rim-.123,rim+.053,.144,cream,.346)
}

function side(b,p,w,index,tint){
  const y=pavement(b,0)-1.956
  const high=p.wall+.032
  if(high<=y)return
  const lane=p.name==='norfolk'&&index===1||p.name==='oconnell'&&index===3||p.name==='upperLane'&&index===5
  if(lane){
    const h=pavement(b,0)+3.822
    wall(b,w,y,p.wall,tint)
    shopWall(b,w,h,Math.ceil(w/5.193),null,.91)
    elevation(b,-w*.5,h,w*.5,high,0,4,732,tint,Math.max(2,Math.round((high-h)/3.467)))
    cornice(b,w,high-.116,cream)
  }else{
    const party=p.name==='hotel'||p.name==='court'||p.name==='high'||p.name==='corner'
    if(party||w<2.739)field(b,-w*.5,w*.5,y,high,-.022,tint,'plaster')
    else elevation(b,-w*.5,y,w*.5,high,-.017,4,268+index*73,tint,Math.max(2,Math.round((high-y)/3.762)))
  }
}

function detailed(b,p,e,i){
  const w=e.w
  if(i===0)switch(p.name){
    case 'insurance':
    case 'traders':return british(b,p,w)
    case 'norfolk':return norfolk(b,w)
    case 'administrator':return administrator(b,w)
    case 'general':return generalBuildings(b,w)
    case 'royal':
    case 'oconnell':
    case 'east':
    case 'vulcan':return shopReturn(b,p,w,i)
    case 'hotel':return hotel(b,p,w,i)
  }
  if(p.name==='chancery'&&i<=6)return chanceryFace(b,i,w)
  if(p.name==='general'&&i===3)return generalBuildings(b,w,true)
  if(p.name==='court'&&i===3||p.name==='upperLane'&&i===3)return shopReturn(b,p,w,i)
  if(p.name==='corner'&&(i===2||i===4)||p.name==='high'&&i===2||p.name==='hotel'&&i===1)
    return hotel(b,p,w,i)
  return side(b,p,w,i,p.name==='chancery'?white:grey)
}
function crown(b,p){
  if(b.level>1)return
  if(p.name==='general'){
    b.box(77.652,43.261,15.626,12.62,3.163,7.829,lead,'plaster')
    b.box(77.652,44.884,15.626,12.721,.128,7.936,grey,'metal')
    b.box(79.547,46.093,16.285,5.777,2.353,6.586,grey,'plaster')
    b.box(79.547,47.269,16.285,5.904,.111,6.697,grey,'metal')
    for(const x of [72.695,74.114]){
      b.box(x,45.374,16.295,1.386,.807,1.301,grey,'metal')
      b.pipe([x,45.777,16.295],[x,45.805,16.295],.529,ink,'metal',.529,9)
    }
  }else if(p.name==='chancery'){
    b.box(12.384,34.421,14.38,7.807,5.78,5.693,0xadada5,'plaster')
    b.box(12.384,37.347,14.38,8.039,.178,5.826,grey,'metal')
    b.pipe([12.85,37.384,12.34],[12.85,45.419,12.34],.034,iron,'metal',.012,6,false)
    b.box(12.094,33.072,20.297,8.404,2.845,6.183,grey,'plaster')
  }else if(p.name==='east'){
    b.box(46.314,33.103,14.576,8.633,3.501,5.893,grey,'plaster')
    b.box(46.314,34.891,14.576,8.712,.161,6.003,grey,'metal')
  }
}
function section(b,p){
  const lines=edges(p.ring),tint=p.name==='chancery'||p.name==='general'?grey:lead
  roof(b,p.ring,[],lines,p.wall,p.peak,p.peak-p.wall>.181?1:0,tint,b.level<2,
    p.peak-p.wall>.181?'roof':'archDeck')
  for(const [i,e] of lines.entries()){
    const {cx,cz,yaw,w}=e
    b.at(cx,0,cz,yaw,()=>{
      if(b.level>1){
        const a=pavement(b,0)-1.871
        const end=i===0||p.name==='chancery'&&i<7?p.rim:p.wall
        const col=p.name==='chancery'||p.name==='general'?cream:grey
        elevation(b,-w*.5,a,w*.5,end,.001,4,i*93+11,col,Math.max(1,Math.round((end-a)/3.697)))
      }else detailed(b,p,e,i)
    })
  }
  if(p.name==='chancery')chamberRoof(b)
  if(p.name==='administrator')mirrors(b)
  if(p.name==='traders')benches(b)
  crown(b,p)
}
export function oConnell(b,id){
  const rows=ocSections(id)
  if(!rows)return false
  const [x,z,r]=ocFrame
  b.at(x,0,z,-r,()=>{
    for(const p of rows)section(b,p)
    ocStreet(b,id)
  })
  return true
}
