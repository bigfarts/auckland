import {white,silver,steel,zinc,gold} from './airport-frame.js'
import {airportPoint,sections} from './airport-plan.js'
import {coveredLight,hubDirections} from './airport-wayfinding.js'
import {trolleyRow,recycling} from './airport-furniture.js'
import {trim} from './airport-trim.js'
import {hubStart as start,hubPitch as bay,hubStrips} from './airport-fixtures.js'
import {hubCrossings,crossingU} from './airport-access.js'
import {hubFaces} from './airport-hubfaces.js'

const concrete=0xb9b9ac,paint=0xd6d6c8,oak=0xa97644
const charcoal=0x212324,blue=0x143783,orange=0xf67d17
const panel='airportInside',lit='archLantern',metal='metal'
const ceiling=11.457
const rows=[4.71,22.82,37.14,52.826,67.64]
const sites=sections([[0,0],[223,0]],{},0,70,'Transport Hub')[0]

function sleeve(f,x,z,row,index){
  const y=f.floor(x,z)
  const b=f.b,low=index<2&&row>1
  const boardHeight=3.128
  const pitch=low?blue:charcoal
  f.place(x,y,z,0,()=>{
    // The parking decks are supported by broad columns and a square
    // capital. Lighter concrete catches the strip lighting below it.
    const top=10.486-y
    b.box(0,(top-.152)*.5,0,.787,top+.152,.787,concrete,panel)
    b.box(0,top+.149,0,1.08,.302,1.08,paint,panel)
    b.box(0,.187,0,.81,.44,.81,0x858785,panel)
    if(!f.b.level){
      b.box(0,.413,0,.814,.042,.814,steel)
      if(row===3||row===4){
        b.pipe([.288,-.014,.496],[.288,top-.099,.496],.057,paint,panel,.057,8)
        for(const h of [.53,1.795,3.021])b.box(.288,h,.496,.134,.052,.137,steel,metal)
      }
    }
    if(row===0||row===1||row===4)return
    const rank=String(1+Math.floor(index*.686))
    const text=low?'Accessible':rank
    const label=low?(row===2?'A':'B'):row===3?'Drop-off':'Pick-up'
    b.box(0,boardHeight,0,.926,1.074,.92,pitch,lit)
    for(const turn of [-1,1]){
      b.at(0,boardHeight,0,turn*Math.PI*.5,()=>{
        b.label(label,0,-.259,.476,.824,.199,white,pitch,'backlit')
        b.label(text,0,.107,.479,.824,low?.182:.582,white,pitch,'backlit')
        if(index%2===0)b.box(0,.452,.466,.841,.022,.012,white,'archSign')
      })
    }
    if(index%3===0){
      b.box(0,1.758,0,.823,.718,.83,charcoal,lit)
      b.label('No smoking',0,1.717,.427,.644,.118,white,charcoal,'backlit')
      b.box(0,1.903,.433,.168,.091,.026,0xc8423c,'archSign')
    }
  })
}

// Alternating bands of acoustic timber slats and exposed transoms.
// Group columns, markers and joists by their registered survey centres.
function soffit(f,k,x){
  const full=!f.b.level,b=f.b
  f.place(x,ceiling,0,0,()=>{
    b.box(0,-.034,35.04,bay,.078,69.91,0x7b766c,panel)
    b.box(-bay*.5,-.501,35.04,.43,1.004,69.901,concrete,panel)
    for(const z of rows){
      b.box(0,-.287,z,bay-.431,.583,.531,paint,panel)
      if(full)b.box(0,-.571,z-.493,bay-.429,.123,.161,steel)
    }
    for(const z of [32.454,65.113]){
      const span=z<50?4.471:8.206
      b.box(0,-.678,z,bay-.541,.123,span,0x43392f,panel)
      const n=full?69:31
      for(let i=0;i<n;i++){
        const t=(i-(n-1)*.5)*(bay-.557)/n
        b.box(t,-.781,z,full?.119:.253,.153,span,oak,panel)
      }
    }
    if(full){
      for(const z of [18.738,38.531,51.922]){
        b.pipe([-bay*.5,-.832,z],[bay*.5,-.832,z],.098,silver,panel,.098,7)
        for(let j=0;j<3;j++){
          const t=(j-1)*4.817
          b.box(t,-.514,z,.064,.861,.077,steel)
          b.box(t,-.794,z,.139,.331,.263,zinc,metal)
        }
      }
    }
  })
  for(const {u,v,y,width,depth,tint}of hubStrips[k])coveredLight(f,u,v,y,width,depth,0,true,tint)
  hubDirections(f,k,x)
}

function walkway(f,k,a,z,span){
  // The paving islands rise just above the carriageway and stop at
  // the limits of the mapped bus lanes. UVs are metres from a fitting.
  const n=8,m=Math.ceil(span/1.627)
  const step=bay/n,dt=span/m
  const A=z-span*.5,B=z+span*.5
  const p=(u,v,h=.178)=>f.top(u,f.floor(u,v,h),v)
  const dest=(w,v)=>[p(w,v),[w,v]]
  const points=Array.from({length:n+1},(_,j)=>
    Array.from({length:m+1},(_,i)=>dest(a+step*j,A+i*dt)))
  for(let j=0;j<n;j++){
    const u=a+j*step
    for(let i=0;i<m;i++){
      const q=[points[j][i+1],points[j+1][i+1],points[j+1][i],points[j][i]]
      f.b.face('airportWalk',k%3?0xb6afa3:0xbbb4aa,...q.map(q=>q[0]),q.flatMap(q=>q[1]))
    }
    for(const v of [A,B]){
      const face=[p(u,v,-.126),p(u+step,v,-.126),p(u+step,v),p(u,v)]
      f.b.face(panel,concrete,...(v===A?face.reverse():face))
    }
  }
}

function bench(f,u,v){
  const y=f.floor(u,v,v>61?.178:.132)
  const b=f.b
  f.place(u,y,v,Math.PI,()=>{
    b.hit(0,0,2.541,.696)
    for(const side of [-1,1]){
      const t=side*1.042
      b.line(t,.041,-.196,t,.864,-.292,.071,.069,charcoal,panel)
      b.line(t,.024,.211,t,.472,.158,.074,.074,charcoal,panel)
      b.box(t,.459,-.021,.076,.069,.506,charcoal,panel)
      b.box(t,.662,-.028,.069,.051,.474,charcoal,panel)
      b.box(t,.567,.161,.054,.189,.061,charcoal,panel)
    }
    for(let j=0;j<5;j++)b.box(0,.487,.162-j*.084,2.257,.052,.071,oak,panel)
    for(let j=0;j<4;j++)b.box(0,.582+j*.091,-.201-j*.012,2.258,.073,.061,oak,panel)
  })
}

function crossing(f,site,v,side){
  const b=f.b,u=crossingU(site,v)
  const height=v>61||v>30.81&&v<34.08?.178:.132
  const x=u-1.724*side,y=f.floor(x,v,height)
  f.place(x,y,v,0,()=>{
    b.hit(0,0,.195,.195)
    b.box(0,.101,0,.241,.202,.241,paint,panel)
    for(let i=0;i<7;i++){
      b.pipe([0,.126+i*.343,0],[0,.127+(i+1)*.343,0],.039,i%2?paint:charcoal,panel,.039,7)
    }
    b.pipe([-.044,2.514,0],[.044,2.514,0],.194,orange,'archSign',.194,15)
  })
  const w=2.401
  const tick=(x,d)=>f.top(x,f.floor(x,d,height+.022),d)
  const a=u-w*.5,lo=v+side*.351-.3
  b.face('tactile',gold,tick(a,lo+.6),tick(a+w,lo+.6),tick(a+w,lo),tick(a,lo),
    [0,.9,w,.9,w,.3,0,.3])
}

export function hubDetails(b,frame){
  if(b.level>1||Math.abs(b.cx-2846)>b.size*.5+121||Math.abs(b.cz-16396)>b.size*.5+84)return
  const owns=(u,v)=>b.covers(...airportPoint(u,v))
  hubFaces(owns,frame)
  for(const site of hubCrossings){
    for(const [v,side]of [[61.71,1],[53.31,-1],[47.88,1],[37.62,-1],[31.22,1],[23.54,-1]])
      if(owns(crossingU(site,v),v))crossing(frame(),site,v,side)
  }
  for(let k=0;k<=14;k++){
    const a=start+k*bay
    for(const [i,v]of rows.entries())if(owns(a,v))sleeve(frame(),a,v,i,k)
    if(k===14)break
    const x=a+bay*.5
    if(owns(x,36))soffit(frame(),k,x)
    if(owns(x,32.454))walkway(frame(),k,a,32.454,3.246)
    if(owns(x,65.113)&&k<13)walkway(frame(),k,a,65.113,7.47)
    if(k!==0&&k!==6&&k!==9&&k!==11&&k<13&&owns(x,66.89)){
      const f=frame()
      if(k%3!==1)bench(f,x,66.89)
      else{
        const local=trim(f,sites)
        trolleyRow(f,local,x,67.351,f.floor(x,67.351,.186),5,true)
      }
    }
    if(k<12&&k%3===0&&owns(x+3,67.3)){
      const f=frame()
      recycling(trim(f,sites),x+3,67.3,f.floor(x+3,67.3,.187))
    }
    if(k%2===1&&owns(x,37.37))bench(frame(),x,37.37)
  }
}
