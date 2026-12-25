// Restored Symonds Street waiting bay. Dimensions in metres above the
// outer paving at the main arch. The two toilet rooms stay closed.
import {oval,turn} from './vegetation-turned.js'
import {tram,screenWalls,cover,gable} from './architecture-tram-plan.js'

const datum=72.3,floor=tram.deck-datum
const clay=0x9c5647,brick=0x8e4f40,ash=0xcfc5b4,cream=0xe0d5c3,base=0xb7ab9a
const dark=0x34211b,frame=0x592f24,glass=0x29292a,blue=0x394654,iron=0x27333e

// Fill between two curves. Keep the brick courses in elevation space
// across the individual strips and return the visible soffit / coping.
function band(b,id,col,x,r,f,g,z,back=0,n=14){
  const count=b.level===2?Math.max(4,n>>2):b.level?Math.max(6,n>>1):n
  for(let i=0;i<count;i++){
    const l=i/count*2-1,t=(i+1)/count*2-1,u=x+r*l,v=x+r*t
    const a=f(l),c=f(t),d=g(t),e=g(l)
    const p=[u,a,z],q=[v,c,z],s=[v,d,z],h=[u,e,z]
    b.face(id,col,p,q,s,h,[u,a,v,c,v,d,u,e],[.84,.84,.99,.99])
    if(!back)continue
    const P=[u,a,back],Q=[v,c,back],S=[v,d,back],H=[u,e,back]
    b.face(id,col,P,Q,q,p)
    b.face(id,col,h,s,S,H)
    if(z-back>.165)b.face(id,col,Q,P,H,S,[v,c,u,a,u,e,v,d])
  }
}

const round=t=>Math.sqrt(Math.max(0,1-t*t))
function pier(b,u,v,w,d,h,finial=false){
  b.box(u,.052,v,w+.118,.662,d+.115,base,'plaster',.65)
  b.box(u,.403,v,w+.08,.068,d+.093,ash,'plaster',.88)
  const n=b.level===2?1:Math.round((h-.437)/.341)
  const dy=(h-.437)/n
  if(n>1)b.box(u,(h+.437)*.5,v,w-.032,h-.437,d-.03,0x887e6a,'plaster')
  for(let j=0;j<n;j++)
    b.box(u,.437+dy*(j+.5),v,w,dy-(n>1?.012:0),d,ash,'plaster',.831)
  b.box(u,h+.027,v,w+.055,.072,d+.057,cream,'plaster',.854)
  band(b,'plaster',cream,u,w*.542,()=>h+.061,t=>h+.123+.1*round(t),
    v+d*.5+.027,v-d*.5-.027,12)
  if(b.level<2)band(b,'plaster',ash,u,w*.468,t=>h+.066+.106*round(t),
    t=>h+.093+.105*round(t),v+d*.5+.044,v+d*.5-.031,12)
  if(finial)b.at(u,h+.204,v,0,()=>{
    if(b.level<2)turn(b,'plaster',ash,[[0,.102],[.039,.109],[.04,.061],[.105,.046],[.132,.073]],13)
    else b.box(0,.059,0,.125,.127,.125,ash,'plaster')
    oval(b,'plaster',cream,0,.224,0,.113,.117,.113,b.level===2?7:14)
  })
}

// 1910 cast into the crown in two groups. Raised strokes, not a label.
// The central monogram and the artwork behind the bench are omitted.
function date(b){
  if(b.level===2)return
  const stroke=(x,y,X,Y)=>b.beam(x,4.16+y,X,4.16+Y,2.488,.024,.058,ash,'plaster')
  for(const u of [-.558,.372]){
    stroke(u-.032,.11,u,.139)
    stroke(u,.149,u,-.144)
    stroke(u-.034,-.143,u+.03,-.143)
  }
  for(const [u,y,d] of [[-.391,.058,.082],[.52,0,.144]]){
    const n=b.level?8:16
    for(let j=0;j<n;j++){
      const a=2*Math.PI*j/n,t=2*Math.PI*(j+1)/n
      stroke(u+.061*Math.cos(a),y+d*Math.sin(a),u+.061*Math.cos(t),y+d*Math.sin(t))
    }
  }
  stroke(-.33,.066,-.33,-.07)
  stroke(-.33,-.07,-.37,-.14)
  stroke(-.37,-.14,-.448,-.124)
}

function crown(b){
  const rise=t=>4.799-.466*t*t-.052*t**4
  band(b,'archBrick',clay,0,1.78,()=>2.955,rise,2.384,2.055,32)
  band(b,'plaster',cream,0,1.78,t=>rise(t)-.041,t=>rise(t)+.041,2.451,2.016,32)
  band(b,'plaster',ash,0,1.243,()=>3.904,t=>4.546-.456*t*t,2.469,2.383,24)
  if(b.level<2){
    band(b,'plaster',cream,0,1.256,t=>4.529-.467*t*t,t=>4.572-.467*t*t,2.496,2.408,26)
    b.box(0,3.912,2.462,2.542,.049,.076,cream,'plaster')
  }
  date(b)
  b.at(0,4.501,0,0,()=>pier(b,0,2.179,.372,.329,.536,true))
  for(const side of [-1,1]){
    const h=t=>4.272-.725*round((t*side-1)*.5)
    const x=side*2.245
    band(b,'archBrick',clay,x,.515,()=>2.863,h,2.396,2.074,18)
    band(b,'plaster',cream,x,.515,t=>h(t)-.006,t=>h(t)+.084,2.442,2.022,18)
    band(b,'archBrick',clay,side*3.747,1.016,()=>2.674,t=>3.311-.309*t*t,2.4,2.101,21)
    band(b,'plaster',cream,side*3.747,1.016,t=>3.298-.309*t*t,t=>3.375-.309*t*t,2.449,2.06,21)
    pier(b,side*1.732,2.35,.386,.397,4.46)
    pier(b,side*2.745,2.398,.342,.391,3.825,true)
    pier(b,side*4.666,2.354,.394,.458,3.227)
  }
}

function sash(b,x,wide){
  const r=wide?.521:.228,y=wide?2.076:2.051,w=r*2
  const low=1.267,h=y-low,s=wide?.145:.096
  b.box(x,y-h/2,2.393,w+.061,h+.041,.066,dark)
  b.box(x,y-h/2,2.425,w-.094,h-.141,.021,glass,'metal')
  const curve=t=>y+r*round(t)
  band(b,'metal',glass,x,r,()=>y-.012,curve,2.439,0,22)
  // Concentric timber and plaster surrounds behind the semicircular fan.
  const n=b.level===2?6:b.level?12:22
  for(let j=0;j<n;j++){
    const p=(k,R,z)=>[x+R*Math.cos(Math.PI*k/n),y+R*Math.sin(Math.PI*k/n),z]
    const edge=(a,c,z,col)=>{
      b.face('paint',col,p(j,a,z),p(j,c,z),p(j+1,c,z),p(j+1,a,z))
    }
    edge(r-.031,r+.045,2.458,frame)
    edge(r+.034,r+s,2.519,cream)
    b.face('plaster',cream,p(j,r+s,2.519),p(j,r+s,2.372),p(j+1,r+s,2.372),p(j+1,r+s,2.519))
    b.face('plaster',ash,p(j,r+.034,2.519),p(j+1,r+.034,2.519),
      p(j+1,r+.034,2.392),p(j,r+.034,2.392))
  }
  for(const side of [-1,1]){
    b.box(x+side*r,y-h*.5,2.446,.062,h,.057,frame)
    if(b.level<2)b.box(x+side*(r-.058),y-h*.5,2.453,.029,h-.091,.048,ash)
  }
  b.box(x,y,2.46,w+.08,.054,.061,frame)
  b.box(x,low,2.459,w+.077,.052,.067,frame)
  b.box(x,y+r/2,2.465,.023,r,.029,cream)
  if(b.level<2){
    for(const j of wide?[-1,1]:[0])b.box(x+j*r*.312,y-h*.5,2.466,.027,h-.051,.036,cream)
    for(const j of wide?[.072,.93]:[.081,.352,.632,.94])
      b.box(x,low+h*j,2.47,w-.096,.026,.032,cream)
    const a=wide?.528:.272
    const edge=t=>.965+.039*Math.cos(3*Math.PI*t)
    band(b,'plaster',ash,x,a,edge,()=>1.144,2.485,2.394,30)
  }
  b.box(x,1.152,2.439,wide?1.47:.663,.114,.193,cream,'plaster',.812)
}

function arch(b){
  const h=t=>1.025+1.512*round(t)
  const top=t=>1.025+1.855*round(t*.83)
  band(b,'archBrick',brick,0,1.54,t=>h(t)+.013,()=>3.113,2.399,2.018,38)
  band(b,'plaster',ash,0,1.54,h,t=>top(t),2.489,2.007,38)
  b.box(0,2.934,2.435,5.392,.203,.117,ash,'plaster',.762)
}

function waitingBay(b){
  b.box(0,floor-.477,1.153,3.143,.954,2.875,0x8c8a84,'aggregate',.61)
  b.box(0,1.415,-.305,3.233,2.89,.25,0x766348,'plaster',.61)
  for(const side of [-1,1]){
    b.box(side*1.536,1.361,.93,.048,2.61,2.204,0xaa9985,'plaster',.517)
    b.box(side*1.536,.552,2.212,.047,.975,.402,ash,'plaster',.662)
  }
  b.box(0,2.713,.935,3.293,.139,2.284,0x665048,'plaster')
  b.hit(0,.071,2.918,.504)
  b.box(0,.864,-.162,3.076,.644,.093,0x633c32,'paint',.651)
  b.box(0,.5,.045,2.89,.106,.431,0x674027,'paint',.652)
  for(const x of [-.944,0,.944])b.box(x,.264,.134,.096,.44,.104,0x513224,'paint')
  if(b.level===2)return
  if(!b.level)for(let j=-27;j<=27;j++)b.box(j*.055,.868,-.114,.004,.614,.009,dark)
  b.box(0,1.179,-.118,3.071,.036,.093,0x69422b)
  for(let j=0;j<5;j++)b.box(0,.557,-.124+j*.088,2.878,.024,.078,0x774c2e)
  // The daylight photograph shows the concertina folded against the
  // jambs. No closed grille is drawn across the approach.
  for(const s of [-1,1])for(let j=0;j<5;j++){
    const v=1.769+.053*j,x=s*(1.487+.022*(j&1))
    b.box(x,1.079,v,.027,1.996,.033,iron,'metal')
  }
}

// Curved cantilever. The measured rise is across its projection, not
// across its width. Ribs below the skin meet the pairs of tie rods.
function canopy(b){
  const n=b.level===2?4:b.level?8:14
  const path=i=>2.37+2.533*i/n
  const h=v=>cover(v)-datum
  const a=2.941
  for(let i=0;i<n;i++){
    const v=path(i),w=path(i+1),p=h(v),q=h(w)
    b.face('roof',blue,[-a,q,w],[a,q,w],[a,p,v],[-a,p,v],
      [0,w/.615,2*a/.615,w/.615,2*a/.615,v/.615,0,v/.615])
    b.face('roof',iron,[-a,p-.049,v],[a,p-.049,v],[a,q-.049,w],[-a,q-.049,w],
      [0,v/.615,2*a/.615,v/.615,2*a/.615,w/.615,0,w/.615])
    for(const s of [-1,1]){
      const x=a*s
      const side=[[x,p,v],[x,q,w],[x,2.889,w],[x,2.889,v]]
      if(s<0)side.reverse()
      b.face('metal',blue,...side)
      b.face('metal',iron,...side.reverse())
      if(b.level===2)continue
      b.line(x,p,v,x,q,w,.044,.057,blue,'metal')
      for(const r of [2.882,1.705])b.line(s*r,p-.063,v,s*r,q-.063,w,.098,.049,iron,'metal')
    }
  }
  b.box(0,h(4.903)-.084,4.899,5.908,.177,.074,blue,'metal')
  for(const s of [-1,1]){
    const x=2.743*s
    b.pipe([x,-.165,2.688],[x,3.117,2.688],.056,iron,'metal',.058,10,false)
    const u=s*1.736
    b.pipe([u,4.528,2.522],[u,h(4.819),4.819],.019,0x707782,'metal',.021,7,false)
    if(b.level===2)continue
    b.box(u,4.523,2.545,.122,.148,.039,iron,'metal')
    for(const y of [.207,.461,2.337,2.844]){
      b.box(x,y,2.628,.128,.029,.157,iron,'metal')
      b.pipe([x,y,2.688],[x,y+.048,2.688],.072,iron,'metal',.07)
    }
    if(!b.level)for(let j=1;j<17;j++){
      const v=2.478+j*.137
      b.box(s*(a+.004),(2.896+h(v))*.5,v,.012,h(v)-2.891,.017,0x303b4a,'metal')
    }
  }
  if(!b.level)for(let j=-39;j<=39;j++){
    const t=j*.074
    const p=[t-.037,h(4.903)-.009,4.941],q=[t,h(4.903)+.013,4.941]
    const r=[t+.037,p[1],p[2]]
    b.face('metal',0x5a6774,p,[r[0],r[1]-.012,r[2]],q)
  }
}

function rooms(b){
  b.box(0,.013,-1.418,9.747,5.094,2.436,brick,'archBrick',.67)
  b.hit(0,-1.418,9.749,2.436)
  for(const side of [-1,1]){
    // Recess on the short return. Side leaves stay closed behind a dark
    // grille, with a clear, level approach between the curved screens.
    const x=side*3.078
    b.box(x,.119,1.056,3.083,5.35,2.617,clay,'archBrick',.671)
    b.box(side*4.697,.236,.392,.359,5.412,1.219,brick,'archBrick',.761)
    b.box(side*4.742,2.659,1.704,.267,.899,1.396,clay,'archBrick')
    b.hit(x,1.056,3.083,2.617)
    b.hit(side*4.724,.392,.325,1.233)
    b.hit(side*4.691,2.341,.452,.478)
    b.hit(side*1.734,2.363,.402,.386)
    b.box(side*3.228,.041,2.375,3.331,.734,.176,base,'plaster',.644)
    b.box(side*3.228,.417,2.405,3.313,.063,.136,ash,'plaster',.848)
    b.box(side*3.226,.417,2.435,3.305,.022,.089,cream,'plaster')
    b.box(side*3.237,1.603,2.36,3.345,2.308,.066,clay,'archBrick',.861)
    b.box(side*2.265,2.821,2.311,1.529,.375,.112,brick,'archBrick')
    b.box(side*1.633,2.708,2.23,.249,.693,.292,brick,'archBrick')
    sash(b,side*3.727,true)
    sash(b,side*2.264,false)
    b.at(side*4.713,0,1.596,side*Math.PI*.5,()=>{
      b.box(0,1.113,-.081,1.184,2.119,.077,0x221f20)
      b.box(0,2.326,.074,1.451,.279,.255,ash,'plaster')
      b.box(0,2.146,.021,1.232,.098,.162,dark)
      for(const s of [-1,1])b.box(.513*s,1.121,.093,.123,2.231,.229,ash,'plaster')
      if(b.level===2)return
      b.box(0,2.766,.17,.479,.134,.103,iron,'metal')
      b.box(0,2.766,.231,.438,.092,.041,0xb9b9b3,'metal')
      for(let j=-4;j<=4;j++)b.box(j*.099,1.099,.009,.015,2.031,.018,iron,'metal')
      for(const y of [.318,1.974])b.box(0,y,.023,.968,.024,.027,iron,'metal')
    })
    pier(b,side*4.743,.788,.266,.367,2.822)
    b.box(side*5.511,floor-.264,1.708,1.971,.528,1.774,0x8b8a86,'aggregate')
    b.box(side*4.768,.047,-.894,.319,.735,3.576,base,'plaster')
    b.box(side*4.755,2.855,-.782,.319,.701,3.702,brick,'archBrick')
    b.box(side*4.751,3.222,-.777,.386,.085,3.81,cream,'plaster')
    if(b.level<2){
      b.box(side*4.785,3.139,-.778,.356,.037,3.796,ash,'plaster')
      b.pipe([side*1.753,4.525,2.312],[side*2.377,3.06,-.605],.019,iron,'metal',.021,7,false)
    }
  }
  for(let j=1;j<gable.length;j++){
    const [u,a]=gable[j-1],[v,c]=gable[j],h=a-datum,t=c-datum
    const p=[u,h,2.242],q=[v,t,2.242],r=[v,t,-2.635],s=[u,h,-2.635]
    const width=Math.hypot(v-u,t-h)/.615
    b.face('roof',0x65676c,q,r,s,p,[0,0,7.93,0,7.93,width,0,width])
    b.face('archBrick',brick,[u,2.446,-2.644],s,r,[v,2.446,-2.644])
    b.face('archBrick',brick,[u,2.564,2.234],[v,2.564,2.234],q,p)
    b.line(...s,...r,.081,.291,ash,'plaster')
  }
  b.box(0,4.223,-.224,.152,.104,4.95,0x5f6061,'metal')
  for(const s of [-1,1]){
    b.box(s*2.689,2.844,-.176,.207,.582,4.961,brick,'archBrick')
    b.box(s*2.689,3.126,-.179,.277,.091,4.972,ash,'plaster')
  }
}

// Small, independently drawn fixture pictograms. Warm white enamel
// and a narrow black edge, bolted to the terminal pier of each wall.
function plaque(b,dress){
  const ink=0x1f2224
  b.box(0,0,0,.303,.192,.021,ink,'metal')
  b.box(0,0,.012,.282,.171,.009,0xe4dfd6)
  const mark=(x,y,X,Y,w=.008)=>{
    const t=w*.5/Math.hypot(X-x,Y-y),u=(Y-y)*t,v=(x-X)*t
    b.face('paint',ink,[x+u,y+v,.018],[X+u,Y+v,.018],[X-u,Y-v,.018],[x-u,y-v,.018])
  }
  const head=(x,y)=>oval(b,'paint',ink,x,y,.018,.011,.011,.003,7)
  head(-.071,.058)
  mark(-.071,.043,-.071,dress?-.018:-.009,.029)
  for(const d of [-1,1]){
    mark(-.071+d*.01,.044,-.071+d*.032,-.008)
    mark(-.071+d*.009,0,-.071+d*.009,-.067,.011)
    if(dress)mark(-.071+d*.01,.028,-.071+d*.023,-.024,.018)
  }
  head(.046,.054)
  mark(.047,.04,.05,-.014,.013)
  mark(.046,.023,.085,.023)
  mark(.049,-.011,.092,-.011,.012)
  mark(.089,-.01,.113,-.055,.011)
  let x=.019,y=.006
  for(let j=1;j<=12;j++){
    const a=2.425+j*.274,X=.048+.041*Math.cos(a),Y=-.024+.041*Math.sin(a)
    mark(x,y,X,Y)
    x=X
    y=Y
  }
}

function screen(b,path){
  const [x,z]=path[0],side=Math.sign(x)
  pier(b,x,z,.421,.441,2.146)
  b.hit(x,z,.46,.499)
  if(!b.level)b.at(x,1.555,z+.24,0,()=>plaque(b,side>0))
  const [u,v]=path.at(-1)
  const row=path.concat([[side*4.773,v]])
  for(let j=1;j<row.length;j++){
    const [l,h]=row[j-1],[r,k]=row[j]
    const w=Math.hypot(r-l,k-h),angle=Math.atan2(h-k,r-l)
    b.at((l+r)/2,0,(h+k)/2,angle,()=>{
      b.hit(0,0,w,.27)
      b.box(0,.913,0,w+.059,1.989,.228,brick,'archBrick',.732)
      b.box(0,.014,0,w+.077,.906,.314,base,'plaster',.781)
      b.box(0,.489,0,w+.071,.067,.283,ash,'plaster')
      b.box(0,1.928,0,w+.067,.084,.285,ash,'plaster')
    })
  }
}

export function tramShelter(b,r){
  b.at(0,datum,0,0,()=>{
    rooms(b)
    arch(b)
    waitingBay(b)
    crown(b)
    canopy(b)
    for(const row of screenWalls(r))screen(b,row)
  })
}
