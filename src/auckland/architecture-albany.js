// Albany Memorial Library. The projecting gable covers an open porch
// in front of the paired leaves. Its supports, stair and single handrail
// stay at the same positions at each level of detail.
import {library,profile} from './architecture-albany-plan.js'
import {scoriaGate} from './streetscape-scoria-gate.js'

const white=0xd9d7ce,stain=0x49302e,shade=0x30201f,wood=0x593a35
const brown=0x674e45,cream=0xd8cdba,slab=0xaaa391,lead=0x947f73
const {rear,front,half,landing,rise,tread,deck,gate}=library

function wing(b){
  b.box(0,23.617,(front+rear)/2,2*half,3.861,front-rear,white,'plaster',.771)
  b.hit(0,(front+rear)/2,2*half,front-rear)
  for(const s of [-1,1]){
    const x=s*(half-.187),w=.374
    // Thick roughcast end walls continue above the eaves.
    b.box(x,23.472,1.858,w,4.946,4.749,white,'plaster',.753)
    b.box(x,25.939,1.858,w+.037,.064,4.782,stain)
    b.hit(x,1.858,w,4.749)
    for(const d of [-1,1]){
      const X=x+.187*d
      const points=[[X,25.91,-.112],[X,25.91,3.926],[X,27.969,1.889]]
      if(d>0)points.reverse()
      b.face('plaster',white,...points)
    }
    for(const v of [-.112,3.926]){
      b.line(x,25.948,v,x,28.012,1.889,.09,.408,brown,'metal')
      if(!b.level)b.line(x,25.904,v,x,27.968,1.889,.054,.422,stain)
    }
    b.at(s*half,0,1.889,s*Math.PI*.5,()=>oriel(b,s))
    // Three narrow panels either side of the entry, thirteen along
    // the back. The two parallel timber bands are slightly proud.
    b.box(s*2.339,23.907,front+.016,2.19,.151,.065,stain)
    b.box(s*2.339,25.441,front+.016,2.19,.146,.065,stain)
    for(let i=0;i<=3;i++)b.box(s*(1.266+i*.698),24.661,front+.017,.122,1.449,.054,stain)
    b.box(3.368*s,25.511,4.39,.12,.141,.145,white,'metal')
  }
  b.box(0,23.884,rear-.022,6.87,.134,.065,stain)
  b.box(0,25.419,rear-.021,6.87,.162,.061,stain)
  for(let j=0;j<14;j++)b.box((j-6.5)*.512,24.659,rear-.023,.138,1.456,.052,stain)
  if(b.level===2)return
  for(const [x,v] of [[-3.356,3.981],[3.366,3.981],[3.356,-.471]]){
    b.pipe([x,22.109,v],[x,25.248,v],.043,0xa4a5a1,'metal',.047,8,false)
    const w=v>0?4.424:-.606
    b.pipe([x,25.232,v],[x,25.429,w],.047,white,'metal',.054,8,false)
    if(!b.level)for(const y of [23.019,24.989])b.box(x,y,v,.109,.029,.23,0x726d62,'metal')
  }
  if(!b.level)for(const s of [-1,1])for(const v of [rear-.008,front+.009]){
    const x=2.68*s
    b.box(x,22.689,v,.205,.06,.025,0x6b635b)
    for(let i=-1;i<=1;i++)b.box(x,22.688+.02*i,v,.211,.011,.034,white)
  }
}

function pane(b,x,y,v,w,h){
  b.box(x,y,v,w,h,.038,0x2e383a,'metal',.513)
  if(b.level<2)b.face('screenGlass',0xacc1c3,
    [x-w/2,y-h/2,v+.024],[x+w/2,y-h/2,v+.024],[x+w/2,y+h/2,v+.024],[x-w/2,y+h/2,v+.024])
}

function oriel(b,s){
  // Three independently glazed planes. Keep both high lights and
  // lower casements on the angled side returns of each bay.
  b.box(0,26.753,.012,.344,.693,.024,wood)
  b.box(0,26.367,.026,.472,.072,.089,stain)
  b.box(0,26.728,.029,.256,.572,.026,0x674d42)
  b.box(0,24.95,.068,1.898,2.169,.164,shade)
  for(const d of [-1,0,1]){
    const l=d===1?.307:d===-1?-1.016:-.307
    const r=d===1?1.016:d===-1?-.307:.307
    const v=d===-1?.091:.298,z=d===1?.091:.298
    b.at((l+r)/2,0,(v+z)/2,Math.atan2(v-z,r-l),()=>{
      const w=Math.hypot(v-z,r-l)
      b.box(0,24.902,-.016,w+.011,2.064,.082,wood,'paint',.828)
      pane(b,0,24.652,.039,w-.163,1.257)
      pane(b,0,25.611,.039,w-.17,.478)
      b.box(0,23.89,.038,w+.047,.076,.168,stain)
      b.box(0,25.924,.042,w+.128,.102,.189,stain)
      b.box(0,26.018,.041,w+.17,.092,.244,wood)
      if(b.level===2)return
      for(const e of [-1,1]){
        b.box(e*(w/2-.036),24.886,.059,.06,1.969,.082,stain)
        b.box(e*(w/2-.085),24.896,.069,.039,1.873,.056,white)
        b.box(e*(w-.183)/6,24.646,.076,.019,1.247,.039,cream)
      }
      for(let j=0;j<=5;j++)b.box(0,24.015+.25*j,.072,w-.146,j&&j!==5?.018:.046,.045,cream)
      for(const y of [25.363,25.847])b.box(0,y,.068,w-.131,.052,.056,cream)
      if(!b.level){
        // Plain leading only, without reconstructing the stained artwork.
        b.box(0,25.603,.07,.012,.431,.025,lead)
        b.box(0,25.641,.07,w-.143,.013,.025,lead)
      }
    })
  }
  for(const d of [-1,1]){
    b.line(d*.337,23.622,.013,d*.337,23.892,.278,.106,.063,wood)
    b.box(d*.337,23.768,.058,.075,.259,.12,shade)
  }
  if(!b.level){
    b.box(s*-1.213,23.918,.017,.034,2.307,.062,white)
    b.box(s*-1.213,25.09,.028,.054,.07,.073,white)
  }
}

// A single slate material runs along both folded sections. Preserve
// the row origins down the valley and exclude the porch cut-out from
// the front roof, so there is no extra eave inside the porch.
function roof(b){
  const [a,h]=profile[0],[v,k]=profile[1],[p,t]=profile[2]
  const edge=half-.346,cut=1.61,meet=2.751,tip=27.161,lip=5.971
  // Ten visible courses on the front plane in the September 2024
  // photograph. Trim the folded laps at the two valley seams.
  const courses=10,porch=7,tile=0x554744,hem=0x362b25
  const span=(y,ridge,n)=>.289*(ridge-y)*n/(ridge-(ridge===tip?t:h))/.615
  const upper=(q,u,z=0)=>{
    const uv=q.flatMap(([x,y,w])=>[(u?w:x)/.615,span(y,z,u?porch:courses)])
    b.face('archSlate',tile,...q,uv)
    b.face('paint',shade,...q.map(([x,y,w])=>[x,y-.079,w]).reverse())
  }
  upper([[-edge,k,v],[edge,k,v],[edge,h,a],[-edge,h,a]],false,k)
  if(!b.level){
    for(let j=1;j<courses;j++){
      const r=j/courses,w=v+(p-v)*r,y=k+(t-k)*r
      const l=cut*(w-meet)/(p-meet)
      if(l<=0)b.line(-edge,y+.006,w,edge,y+.006,w,.023,.031,hem)
      else for(const d of [1,-1])b.line(d*(l+.033),y+.006,w,d*edge,y+.006,w,.023,.031,hem)
      const z=v+(a-v)*r
      b.line(-edge,k+(h-k)*r+.006,z,edge,k+(h-k)*r+.006,z,.023,.031,hem)
    }
    for(let j=1;j<porch;j++){
      const r=j/porch,y=tip+(t-tip)*r+.006
      for(const side of [1,-1]){
        const x=side*cut*r
        b.line(x,y,meet+(p-meet)*r+.041,x,y,lip-.056,.023,.031,hem)
      }
    }
  }
  for(const side of [-1,1]){
    const e=edge*side,g=cut*side
    const points=[[e,t,p],[g,t,p],[0,tip,meet],[0,k,v],[e,k,v]]
    if(side>0)points.reverse()
    const [A,B,C,D,E]=points
    // Split the pentagon at the internal valley.
    upper([A,B,C,D],false,k)
    const uv=[A,D,E].flatMap(([x,y])=>[x/.615,span(y,k,courses)])
    b.face('archSlate',tile,A,D,E,null,uv)
    b.face('paint',shade,E,D,A)
    const canopy=[[0,tip,meet],[0,tip,lip],[g,t,lip],[g,t,p]]
    if(side<0)canopy.reverse()
    upper(canopy,true,tip)
    b.line(0,tip+.01,meet,g,t+.018,p,.079,.098,0x6e5c54,'metal')
    b.line(e,t,p,g,t,p,.109,.147,cream,'metal')
    b.line(g,t,p,g,t,lip,.132,.114,brown)
    b.line(g,t-.014,lip,0,tip+.013,lip,.193,.147,brown)
    for(const d of [-1,1])b.line(e,25.572,d<0?a:p,e,28.034,v,.077,.404,brown,'metal')
  }
  b.line(-edge,h,a,edge,h,a,.121,.145,cream,'metal')
  b.line(-edge,k,v,edge,k,v,.114,.142,brown,'metal')
  b.box(0,tip,4.313,.106,.085,3.297,wood)
  // Visible chimney base at the back. No tall stack above the ridge.
  b.box(-.293,26.283,-.212,.771,1.332,.795,white,'plaster',.793)
  b.box(-.293,26.944,-.212,.809,.081,.81,0x615953,'metal')
}

function entry(b){
  const lintel=25.576
  b.box(0,24.097,front+.046,1.586,2.363,.117,shade,'paint',.62)
  for(const s of [-1,1]){
    const x=.344*s
    b.box(x,24.076,front+.111,.678,2.223,.041,wood)
    pane(b,x,24.146,front+.137,.506,1.846)
    if(b.level<2){
      for(const d of [-1,0,1])b.box(x+.257*d,24.149,front+.176,d?.044:.034,1.854,.049,stain)
      for(let j=0;j<=5;j++)b.box(x,23.233+j*.368,front+.174,.561,.035,.053,wood)
      b.pipe([s*.056,23.929,front+.224],[s*.056,24.109,front+.224],.016,0xa58b5d,'metal')
    }
    b.box(s*1.019,22.93,4.816,.571,1.278,1.865,white,'plaster',.714)
    b.box(s*1.009,23.59,4.869,.631,.172,1.863,stain)
    b.hit(s*1.019,4.816,.578,1.897)
    // Tall open timber lights on both returns of the recessed entrance.
    for(const d of [3.979,4.847,5.684])
      b.box(s*1.241,24.553,d,.104,1.892,.129,wood)
    b.box(s*.739,24.622,5.694,.148,2.166,.162,stain)
    b.box(s*.993,24.667,5.697,.051,2.162,.088,stain)
    b.box(s*1.278,24.588,5.689,.112,2.104,.166,wood)
    b.box(s*1.268,25.412,4.789,.148,.215,1.968,stain)
    if(b.level===2)continue
    b.beam(s*.677,25.043,s*.517,25.617,5.702,.084,.134,brown)
    for(let j=0;j<5;j++){
      const y=23.717+j*.354
      b.box(s*.994,y,5.697,.489,.043,.062,wood)
      b.box(s*1.24,y,4.848,.046,.059,1.613,stain)
    }
  }
  b.box(0,lintel,5.705,2.574,.203,.195,stain)
  b.box(0,25.376,4.833,2.344,.093,1.969,0x998c7b,'plaster')
  if(b.level<2){
    for(let j=-2;j<=2;j++){
      const x=j*.374,h=1.179-Math.abs(x)
      b.box(x,lintel+.089+h/2,5.704,.117,h,.109,stain)
    }
    for(const [y,w] of [[25.952,1.971],[26.305,1.359]])b.box(0,y,5.701,w,.106,.121,wood)
    b.label('Albany Memorial Library',0,lintel,5.817,2.047,.207,0xeee7db,shade,'serif')
  }
  b.box(0,deck-.322,(front+landing)/2,1.83,.644,landing-front+.01,slab,'aggregate',.52)
  for(let j=1;j<=3;j++){
    const y=deck-j*rise,v=landing+(j-.5)*tread
    b.box(0,y-.191,v,2.166,.382,tread,slab,'aggregate',.72)
    if(b.level<2)b.box(0,y-.019,v+tread/2,2.172,.039,.027,0xb7b0a0,'aggregate')
  }
  const right=.807,end=landing+3*tread
  for(const [v,y] of [[landing,deck],[end-.025,deck-3*rise]]){
    b.box(right,y+.377,v,.073,.91,.084,wood)
    if(!b.level)b.box(right,y+.077,v,.092,.154,.091,0x706861,'metal')
  }
  for(const y of [.836,.579])b.line(right,deck+y,landing,right,deck+y-rise*3,end,.078,.092,wood)
  b.hit(right,(landing+end)/2,.088,end-landing)
}

function stoneGate(b){
  // The arch and its short rubble wall stand on their own foundations,
  // eleven metres out from the porch. The tablet dates are visible in
  // the September 2024 view from the public path.
  const y=21.971,d=.427
  scoriaGate(b,{
    x:0,z:gate,y,c:1,s:0,depth:d,shear:0,top:2.53,eave:2.45,
    piers:[[-1.562,-.888],[.888,1.562]],arches:[[0,.888,1.27,.847]],
    returns:[],smallRubble:true,tablet:[0,2.352,d,.144,.189,0xbcb299]
  })
  if(!b.level)for(const [i,text] of ['1914','1918'].entries())
    b.label(text,0,y+2.436-i*.114,gate+d+.167,.209,.091,0x544a40,0x9f967f,'serif')
  for(const s of [-1,1]){
    b.hit(s*1.219,gate,.722,.894)
    b.box(s*.758,y+.587,gate+.169,.136,1.336,.137,white,'plaster',.794)
    b.box(s*.758,y+1.261,gate+.169,.171,.067,.173,cream)
    b.hit(s*.758,gate+.169,.136,.137)
  }
  // The photographed gate can swing. Show it against the inside of
  // the pier so the surveyed public path is usable in both directions.
  const x=-.683,v=gate-.532
  if(b.level===2)b.box(x,y+.524,v,.067,.97,1.36,brown)
  else{
    for(let i=0;i<8;i++){
      const t=v-.591+i*.169
      const h=.887+.1*Math.pow((i%4-1.5)/1.5,2)
      b.box(x,y+.066+h*.5,t,.045,h,.151,i%3?0x7c543e:0x775039,'paint',.789)
    }
    for(const h of [.251,.839])b.box(x-.049,y+h,v,.049,.099,1.362,brown)
  }
  b.hit(x,v,.091,1.385)
  for(const [l,r,h] of [[-2.15,-1.486,22.535],[1.47,7.585,22.338]]){
    const w=r-l,u=(r+l)/2,v=gate-.036*u
    b.at(u,0,v,.036,()=>{
      b.box(0,h-.536,0,w,1.072,.779,0x5c5347,'basaltWall',.636)
      b.hit(0,0,w,.797)
      if(b.level===2)return
      const n=Math.ceil(w/.304)
      for(let i=0;i<n;i++){
        const t=(i+.5)*w/n-w/2
        b.box(t,h-.056+.023*Math.sin(i*31),0,w/n-.009,.139,.769,0x736650,'basaltWall',.68)
      }
    })
  }
}

export function memorialLibrary(b){
  wing(b)
  roof(b)
  entry(b)
  stoneGate(b)
}
