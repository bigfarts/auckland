// Vulcan Lane Historic Area. Model the stepped parapets, narrow pub
// rooms, two different sets of arches and Brook's exposed brick flank
// from public street photographs, on the four roof profiles in the DSM.
// https://www.heritage.org.nz/list-details/7011/Vulcan%20Lane%20Historic%20Area
// https://www.heritage.org.nz/list-details/624/Occidental%20Hotel
// https://www.heritage.org.nz/list-details/630/Queen%27s%20Ferry%20Hotel
// https://www.occidentalbar.co.nz/
import {shade} from '../mesh.js'
import {field,plate,sill,room} from './architecture-public-foyer.js'
import {edges,roof} from './roofs.js'
import {elevation} from './architecture-elevation.js'
import {stationStrip} from './night-lamps-strips.js'
import {vulcanRows} from './architecture-public-vulcan-plan.js'

const ivory=0xe1ddcf,stone=0xc3b297,flesh=0xb59d7a,cream=0xe7dec8
const pepper=0x393938,charcoal=0x252629,trim=0x938a75,basalt=0x444741
const green=0x5b6b60,aqua=0x44534c,wood=0x593925,brass=0x99703b
const grey=0xc5c3bc,glass=0x656c70,ink=0x1b1d1e

export function cornice(b,w,y,c,s=.084){
  b.box(0,y-.091,s,w,.157,s*2+.079,shade(c,.83),'plaster',.693)
  b.box(0,y+.035,s+.049,w+.032,.111,.211+s*2,c,'plaster',.812)
  if(!b.level){
    b.box(0,y-.218,s,w+.024,.057,.161+s*2,c)
    b.box(0,y+.112,s+.064,w+.043,.062,.231+s*2,c)
  }
}
export function pier(b,x,y,h,w,c,z=.102,deep=false){
  sill(b,x,(h+y)*.5,w,h-y,.174,c,z)
  if(b.level>1)return
  const v=z+.049
  for(const [level,d,extra] of [[y+.153,.321,.093],[y+.361,.073,.121],[h-.166,.152,.062],[h-.065,.076,.149]]){
    sill(b,x,level,w+extra,d,.168,c,v)
  }
  if(b.level||!deep)return
  for(const side of [-1,1]){
    const u=x+side*w*.372
    b.pipe([u,y+.412,v+.063],[u,h-.253,v+.063],.043,c,'plaster',.037,7)
    for(const a of [y+.437,h-.275])b.pipe([u,a-.029,v+.063],[u,a+.031,v+.063],.053,c)
  }
  const count=5
  for(let k=0;k<count;k++)b.box(x+w*(k/(count-1)-.5),h-.169,v+.086,.027,.124,.047,c)
}
export function arched(b,x,y,w,r,z,depth,col,body,keystone=false){
  const n=b.level?8:18,canvas=y+r
  for(let i=0;i<n;i++){
    const a=i*Math.PI/n,f=(i+1)*Math.PI/n
    const x0=x-w*.5*Math.cos(a),x1=x-w*.5*Math.cos(f)
    const y0=y+r*Math.sin(a),y1=y+r*Math.sin(f)
    // Fill the two spandrels outside the continuously curved ribbon.
    if(y0<canvas-.001||y1<canvas-.001)
      b.face('plaster',body,[x0,y0,z],[x1,y1,z],[x1,canvas+.004,z],[x0,canvas+.004,z])
    if(b.level)sill(b,(x0+x1)*.5,(y0+y1)*.5,x1-x0+.021,Math.abs(y1-y0)+.083,.091,col,z+.036)
    else{
      b.beam(x0,y0,x1,y1,z+.051,.112,depth,col,'plaster')
      b.beam(x0,y0-.056,x1,y1-.056,z+.041,.048,depth+.026,shade(col,.706))
      b.beam(x0,y0+.075,x1,y1+.075,z+.067,.043,depth-.015,col)
    }
  }
  if(keystone&&b.level<2)sill(b,x,canvas+.073,.199,.295,depth+.099,col,z+.066)
}
function pediment(b,x,y,w,c,curved){
  if(curved){
    arched(b,x,y,w,.226,.167,.213,c,ivory)
  }else{
    for(const s of [-1,1])b.beam(x+s*w*.5,y,x,y+.263,.177,.093,.23,c)
    b.face('plaster',c,[x-w*.5,y,.097],[x+w*.5,y,.097],[x,y+.263,.097])
  }
  b.box(x,y-.025,.132,w,.086,.248,c)
}

function windows(b,p,w,c,cap){
  const west=p.name==='west',brook=p.name==='brook',n=west?2:3
  const m=brook?3:2,dy=(p.rim-p.shop-.53)/m,dx=(w-.364)/n
  const trimCol=west?stone:ivory,sash=west?pepper:brook?basalt:green
  const l=-w*.5,r=-l
  field(b,l,r,p.shop,p.rim,0,c,'plaster',[.823,.823,.973,.973])
  for(let j=0;j<m;j++){
    const y=p.shop+j*dy
    const a=y+(brook?.44:.556),h=y+dy-(brook?.471:.659)
    const span=dx*(west?.648:brook?.712:.592),rise=west?.35:brook?.227:.136
    for(let i=0;i<n;i++){
      const x=(i-(n-1)*.5)*dx,left=x-span*.5,right=x+span*.5
      if(b.level>1){
        field(b,left,right,a,h,.019,glass)
        continue
      }
      field(b,left-.103,right+.103,a-.075,h+.034,.022,pepper)
      elevation(b,left,a,right,h,.035,16+i,(j+4*i+3)%15,glass,1,west?2:1,.443)
      for(const u of [left,right]){
        sill(b,u,(h+a-rise)*.5,.092,h-a-rise+.08,.119,sash,.076)
        sill(b,u+.085*Math.sign(u-x),(h+a-rise)*.5,.117,h-a-rise+.131,.168,trimCol,.102)
      }
      const transom=a+(h-a)*.534
      sill(b,x,transom,span,.049,.096,sash,.084)
      if(!b.level&&west)sill(b,x,(a+h)*.5,.048,h-a,.097,sash,.079)
      sill(b,x,a-.051,span+.312,.103,.243,trimCol,.118)
      arched(b,x,h-rise,span+.093,rise,.074,.171,trimCol,c,!brook)
      if(!b.level&&p.name==='ferry'&&j===0)pediment(b,x,h+.241,span+.562,ivory,i===1)
      if(!b.level&&brook&&i===1&&j<2){
        const u=y+dy-.146
        b.box(x,u,.103,dx-.392,.19,.118,trimCol)
        field(b,x-dx*.33,x+dx*.33,u-.067,u+.061,.169,shade(c,.731))
      }
    }
    if(b.level<2&&j>0)cornice(b,w,y,cap,.021)
    for(let i=0;i<=n;i++){
      const x=(i-n*.5)*dx
      if(i===0||i===n||west||brook)pier(b,x,y+.093,y+dy-.067,
        west?.254:brook?.157:.189,trimCol,.077,!brook)
    }
  }
  cornice(b,w,p.rim-.254,cap,.132)
  if(!b.level)for(let i=0;i<16;i++){
    const x=l+(i+.5)*w/16
    b.box(x,p.rim-.528,.146,.131,.216,.234,cap,'paint',.62)
  }
  if(p.name==='ferry'){
    b.box(0,p.rim+.071,.009,w,.332,.232,c)
    pediment(b,0,p.rim+.177,2.638,ivory,true)
    if(b.level<2)b.label('QUEEN\'S FERRY',0,p.rim+.147,.305,1.98,.199,aqua,cream,'vinyl')
  }
  if(west)pediment(b,0,p.rim-.13,2.072,stone,false)
}

function booth(b,x,a,w,red){
  const leather=shade(red?0x963634:0x5f5531,.226)
  b.box(x,a+.622,-2.468,w,.765,.184,leather,'archLantern')
  b.box(x,a+.331,-2.127,w,.304,.591,leather,'archLantern')
  b.box(x,a+.74,-1.356,w*.732,.067,.727,shade(0xce8457,.199),'archLantern')
  b.box(x,a+.352,-1.356,.108,.696,.114,ink,'metal')
  if(b.level)return
  // Small framed amber prints and an upturned reading light at each booth.
  field(b,x-.59,x+.59,a+1.472,a+2.266,-2.892,shade(0xd4a26f,.154),'archLantern')
  for(let i=0;i<4;i++){
    const u=x-.489+i*.253
    const size=.321+.251*Math.sin(i*341.554+x*.92)
    field(b,u,u+.202,a+1.581,a+1.581+size,-2.889,shade(0x39282a,.227),'archLantern')
  }
  b.pipe([x,a+.779,-1.469],[x,a+1.019,-1.469],.031,brass,'metal')
  b.pipe([x,a+.939,-1.469],[x,a+1.073,-1.469],.098,shade(0xffcc79,.486),'archLantern',.061,9)
}

function backbar(b,l,r,a,h,name){
  const d=3.137,w=r-l
  room(b,l,r,a,h,d,{old:true,branch:true},false)
  const tap=name==='tap',brook=name==='brook'
  const warm=shade(0xf6ad61,tap?.209:.158),walnut=shade(wood,.217)
  field(b,l+.039,r-.039,a+.077,h-.113,-d+.107,walnut,'archLantern')
  if(tap||name==='ferry'){
    const width=w*(tap?.647:.452),side=tap?.227:-.17
    b.box(side,a+.573,-1.975,width,.924,.483,shade(0x753818,.233),'archLantern')
    b.box(side,a+1.081,-1.973,width+.133,.108,.624,shade(0xd5964f,.253),'archLantern')
    b.box(side,a+.154,-1.711,width-.046,.061,.114,shade(brass,.318),'archLantern')
    for(let i=0;i<(tap?4:3);i++){
      const height=a+1.021+i*.388,x=side-width*.5
      field(b,x,x+width,height,height+.377,-d+.126,warm,'archLantern',[.724,.721,.348,.355])
      b.box(side,height,-d+.169,width+.041,.038,.201,wood)
      if(b.level)continue
      const count=Math.floor(width/.134)
      for(let j=0;j<count;j++){
        const salt=Math.abs(Math.sin(32.618*i+96.091*j))
        if(salt<.22)continue
        const u=x+.073+.134*j,y=height+.018
        const H=.106+.173*salt,W=.031+.012*salt
        const col=[0x5a2c1a,0x554324,0x756827,0x474526,0x865131][(i+j*3)%5]
        field(b,u-W,u+W,y,y+H,-d+.228,col)
        field(b,u-.019,u+.019,y+H,y+H+.054,-d+.228,col)
        if(salt>.736)field(b,u-W,u+W,y+.061,y+.127,-d+.234,shade(0xe3bf81,.147),'archLantern')
      }
    }
    if(!b.level)for(const x of [side-.382,side+.382]){
      b.pipe([x,a+1.128,-1.811],[x,a+1.593,-1.811],.029,brass,'metal')
      b.pipe([x-.147,a+1.537,-1.811],[x+.147,a+1.537,-1.811],.064,brass,'metal')
      for(const u of [-.103,.103])b.pipe([x+u,a+1.502,-1.811],[x+u,a+1.767,-1.811],.023,ink,'metal')
    }
  }else{
    const pitch=(w-.441)/3
    for(const i of [-1,0,1])booth(b,i*pitch,a,pitch-.073,brook)
  }
  const count=tap?5:3
  for(let i=0;i<count;i++){
    const x=l+.631+(w-1.262)*i/(count-1),z=-1.163,y=a+2.518+.174*Math.cos(i+.437)
    b.pipe([x,y,z],[x,h,z],.013,ink,'metal')
    b.pipe([x,y-.131,z],[x,y+.048,z],.177,brass,'metal',.069,9,false)
    b.pipe([x,y-.187,z],[x,y-.107,z],.117,0xffdc86,'archLantern',.146,9)
  }
}

function fabric(b,w,y,c,lettering,floor){
  const d=1.592
  b.face('paint',c,[-w*.5,y,d],[w*.5,y,d],[w*.5,y+.577,0],[-w*.5,y+.577,0])
  b.face('paint',shade(c,.706),[-w*.5,y+.577,0],[w*.5,y+.577,0],[w*.5,y,d],[-w*.5,y,d])
  b.box(0,y-.086,d,w,.217,.063,c)
  b.label(lettering,0,y-.081,d+.039,w*.703,.206,ivory,c,'vinyl')
  for(const x of [-w*.489,0,w*.489]){
    b.pipe([x,y-.052,d],[x,y-.657,.039],.021,pepper,'metal')
    b.pipe([x,y,d],[x,y+.537,.015],.018,trim,'metal')
  }
  stationStrip(b,0,y+.16,.717,1.436,.042,.079,0xffebc7,floor)
}
function frontage(b,p,w){
  const west=p.name==='west',brook=p.name==='brook',tap=p.name==='tap',ferry=p.name==='ferry'
  const l=-w*.5,r=w*.5,a=p.base,head=p.shop
  const plaster=west?flesh:tap?charcoal:brook?grey:0xc0beaa
  const trimCol=tap?pepper:west?stone:ivory,frame=tap?ink:brook?pepper:aqua
  const upper=head-(tap?.814:.489)
  field(b,l,r,a-.995,a+.077,0,pepper)
  if(!tap)windows(b,p,w,plaster,trimCol)
  else{
    b.box(0,(p.rim+head)*.5,-.024,w,p.rim-head+.1,.131,charcoal,'plaster')
    cornice(b,w,p.rim-.313,pepper,.061)
    b.box(0,p.rim-.135,.082,w*.39,.491,.194,pepper)
    field(b,l*.318,r*.318,p.rim-.213,p.rim+.031,.184,charcoal)
  }
  if(b.level>1){
    field(b,l,r,a-.049,head,.021,frame)
    return
  }
  backbar(b,l,r,a,upper,p.name)
  const count=tap||west?4:3,span=(w-.169)/count
  for(let i=0;i<count;i++){
    const x=(i-(count-1)*.5)*span
    const entrance=tap?i===0||i===3:west?i===3:brook?i===2:i===0||i===2
    const width=span-.204,left=x-width*.5,right=x+width*.5
    const base=a+(entrance?.119:.645),y=upper-(brook?.176:.257)
    const rise=brook?.12:tap?.42:.572
    const shoulder=y-rise
    plate(b,left-.043,right+.043,base,y,.018,0x574732)
    field(b,left-.052,right+.052,a-.518,base,.061,frame,'metal')
    if(!entrance){
      field(b,left+.063,right-.063,a+.049,base-.101,.068,shade(plaster,.753),'plaster')
      b.box(x,base-.028,.073,width+.072,.091,.159,trimCol,'plaster')
    }
    const light=shoulder-.047
    field(b,left-.033,right+.033,y-.029,upper+.035,.033,plaster,'plaster')
    for(const edge of [left,right])sill(b,edge,(shoulder+base)*.5,.076,shoulder-base+.022,.104,frame,.072)
    if(!brook)arched(b,x,shoulder,width+.048,rise,.051,.152,frame,plaster)
    else sill(b,x,y,width+.043,.081,.144,trimCol,.088)
    sill(b,x,light,width+.049,.063,.074,frame,.073)
    if(!b.level){
      if(!entrance)sill(b,x,(light+base)*.5,.027,light-base,.068,frame,.071)
      else{
        const u=(i%2?left:right)+(i%2?1:-1)*.113
        b.pipe([u,a+.802,.168],[u,a+1.302,.168],.017,brass,'metal')
        for(const h of [a+.835,a+1.26])b.pipe([u,h,.068],[u,h,.168],.016,brass,'metal')
        field(b,x-.091,x+.091,a+1.43,a+1.588,.05,0xccae72)
        b.label(west?'6':tap?'8':brook?'10':'12',x,a+1.506,.057,.126,.091,ink,brass,'vinyl')
      }
    }
  }
  for(let i=0;i<=count;i++){
    const u=(i-count*.5)*span
    const door=tap&&i===2
    pier(b,u,a-.22,upper,door?.102:.242,tap?pepper:trimCol,.101,!door)
    if(i>0&&i<count&&tap){
      const y=upper-.241
      b.box(u,y,.277,.111,.053,.311,pepper,'metal')
      b.pipe([u,y-.116,.391],[u,y-.022,.391],.063,0xffd18a,'archLantern',.072,9)
    }
  }
  b.box(0,(head+upper)*.5,.029,w,head-upper,.183,tap?charcoal:plaster)
  cornice(b,w,head-.036,tap?pepper:trimCol,.079)
  if(tap){
    b.label('THE  OCCIDENTAL',0,head-.465,.151,w*.871,.404,0xd89379,charcoal,'vinyl')
    // The striped valance sits above the public approach. Keep the open
    // umbrellas freestanding, clear of the shopfront and its fittings.
    b.box(0,upper-.045,.284,w-.226,.213,.081,0x723534)
    if(!b.level)for(let i=1;i<32;i++){
      const u=l+.142+i*(w-.284)/32
      field(b,u-.013,u+.012,upper-.142,upper+.051,.328,0xa2766e)
    }
    stationStrip(b,0,upper-.153,.213,w*.561,.019,.059,0xffdfad,a)
  }
  if(brook)fabric(b,w-.413,head-.847,pepper,'THE FORGE',a)
  if(ferry)fabric(b,w-.324,head-1.083,green,'THE QUEEN’S FERRY',a)
}

function pub(b,p){
  const lines=edges(p.ring)
  roof(b,p.ring,[],lines,p.roof,p.peak,1,0x76736d,false)
  for(const [i,e] of lines.entries()){
    b.at(e.cx,0,e.cz,e.yaw,()=>{
      const u=e.w*.5
      if(!i){
        frontage(b,p,e.w)
        // Close the back of the parapet where it clears the folded iron.
        b.box(0,(p.roof+p.rim)*.5,-.129,e.w,p.rim-p.roof+.017,.247,0x9f9689)
      }else{
        field(b,-u,u,p.base-1.1,p.roof,0,0x986750,b.level>1?'far':'archBrick')
        if(p.name==='brook'&&i===lines.length-1&&b.level<2){
          const x=u-1.139,y=15.038
          field(b,x-.551,x+.551,y-3.178,y+3.987,.014,0x424443,'plaster')
          for(const [k,glyph] of [...'BROOK'].entries()){
            b.label(glyph,x,y+2.456-k*1.193,.037,.851,1.127,0xcfcac1,0x5c5b56,'vinyl')
          }
        }
        if(b.level<2){
          b.box(0,p.roof+.028,0,e.w,.168,.163,0x827e76,'roof')
          if(e.w>9)b.pipe([u-.253,p.base-.931,.061],[u-.253,p.roof,.061],.047,0x5c5752,'metal')
        }
      }
    })
  }
}

export function vulcanFront(b,id){
  if(id!==3973336&&id!==3973350)return false
  const first=id===3973336?0:2
  pub(b,vulcanRows[first])
  pub(b,vulcanRows[first+1])
  return true
}
