// Te Onewa Northcote Point Wharf. The footprint, pile locations and
// three different roof elevations follow the chart and 2024 surface model.
// The joinery is inferred from the photographs of the 2021 rebuild.
// https://www.johngillon.co.nz/index.php/2021/02/04/te-onewa-northcote-wharf-opens/
// https://ourauckland.aucklandcouncil.govt.nz/news/2021/02/te-onewa-northcote-point-wharf-re-opened-and-dual-named/
import {wharfX,wharfZ,wharfAngle,boards,rampStart,rampEnd,rampY,rampZ,apronStart,apronEnd,apronY} from './onewa-levels.js'
import {hash,jitterSeed} from './world-math.js'

const pearl=0xd7d6cf,frame=0xacaead,steel=0x667073,iron=0x393b39,stain=0xad7540
const pile=0x4a4743,timber=0xbf8b55,wood=0x995c30
const stripe=0xd7b35a
const gate=0x30393e

function wall(b,rocks){
  const rng=jitterSeed(hash(wharfX,wharfZ))
  const edge=[[-225.8,-3352.55],[-225.55,-3347.4],[-218.45,-3341.95],[-170.1,-3340.0]]
  for(let i=1;i<edge.length;i++){
    const [x,z]=edge[i-1],[u,v]=edge[i]
    const l=Math.hypot(u-x,v-z)
    const a=(z-v)/l,c=(u-x)/l
    if(b.level){
      const point=(d,h,w)=>[x+(u-x)*d+w*a,h,z+(v-z)*d+w*c]
      b.face('pointStone',0xddd9cd,point(-.092/l,-1.17,1.194),point(1+.4/l,-1.17,1.194),
        point(1+.062/l,2.36,.09),point(-.062/l,2.36,.09),[0,-1.17,l,-1.17,l,2.36,0,2.36])
      b.line(x,2.3,z,u,2.3,v,.154,.344,0x787166,'harbourPile')
      for(const k of [0,1]){
        b.face('pointStone',0xb4ab94,point(k,-1.18,1.2),point(k,-1.18,-.607),point(k,2.38,-.237),point(k,2.38,.134))
      }
    }else for(let d=0;d<l;d+=rng(.341,.856)){
      const t=rng(1.071,1.831),p=1+Math.sin(d*1.496)*.361
      rocks(b,x+(u-x)*d/l+t*a,z+(v-z)*d/l+t*c,p*rng(.58,1.18),rng(.46,.89),rng(0,3),rng(.36,.901),rng)
    }
  }
}
function support(b,x,z,w,ground){
  b.box(x,ground-.339,z,.32,.397,w,0x898278,'harbourPile')
  for(const s of [-1,1]){
    const v=z+s*(w*.5-.265)
    b.pipe([x,-1.11,v],[x,ground-.296,v],.213,pile,'harbourPile',.199,8,false)
    b.pipe([x,.188,v],[x,1.28,v],.223,0x222321,'harbourPile',.206,8,false)
    if(w<4.7)b.line(x,.355,v,x,ground-.427,z-.398*s,.117,.135,pile,'harbourPile')
  }
}
function floor(b,start,end,w,z,colour,material='boards'){
  const a=rampY(start),h=rampY(end)
  const p=(x,y,d)=>[x,y,z(x)+d*w*.5]
  const lo=p(start,a,1),hi=p(end,h,1),back=p(end,h,-1),low=p(start,a,-1)
  b.face(material,colour,lo,hi,back,low,
    [start,w,end,w,end,0,start,0],[.83,.86,.84,.79])
  b.face('harbourPile',0x635c51,p(start,a-.16,-1),p(end,h-.16,-1),p(end,h-.16,1),p(start,a-.16,1))
  for(const s of [-1,1]){
    b.line(...p(start,a-.116,s),...p(end,h-.116,s),.221,.118,0x665a4b,'harbourPile')
    b.line(...p(start,a-.047,s),...p(end,h-.047,s),.123,.157,frame)
    for(const k of [.417,.745])b.line(...p(start,a-.236,s*k),...p(end,h-.236,s*k),.221,.142,iron)
  }
  for(const x of [start,end]){
    b.line(...p(x,rampY(x)-.116,-1),...p(x,rampY(x)-.116,1),.215,.097,frame)
  }
}
// Curved roof, independently rolled battens and edge extrusions.
// In this local frame X is distance along the walkway and Z is across it.
function roof(b,x,u,w,z,h,rise,count,tint){
  const n=b.level?14:12
  const p=(j,t)=>[t,h(t)+rise*(1-(2*j/n-1)**2),z(t)+w*(j/n-.5)]
  if(b.level){
    for(let j=0;j<n;j++){
      const a=p(j,x),c=p(j,u),d=p(j+1,u),e=p(j+1,x)
      b.face('membrane',tint,e,d,c,a,[0,0,u-x,0,u-x,w/n,0,w/n],[.946,.982,.979,.944])
    }
    for(const j of [0,n])b.line(...p(j,x),...p(j,u),.135,.093,pearl)
  }
  const thick=b.level?.111:.052
  for(let k=0;k<=count;k++){
    if(b.level&&k!==0&&k!==count||!b.level&&(k===0||k===count))continue
    const t=x+(u-x)*k/count
    for(let j=0;j<n;j++){
      const p1=p(j,t),p2=p(j+1,t)
      p1[1]-=.024;p2[1]-=.024
      b.line(...p1,...p2,thick,thick,b.level?steel:0xa29a80)
    }
    if(!b.level&&k%14===2){
      const y=h(t)+rise-.128
      b.pipe([t,y,0],[t,y+.116,0],.124,pearl,'paint',.123,9)
      b.pipe([t,y-.074,0],[t,y,0],.063,gate,'paint',.098,9)
    }
  }
}
function rail(b,l,u,z,r,kind=0){
  const a=boards
  const small=kind>0
  const n=Math.ceil(Math.hypot(u-l,r-z)/(b.level?.511:.137))
  const panel=kind===2?pearl:small?frame:timber
  for(const h of [.158,.658,1.078]){
    if(h===.658&&(b.level||small))continue
    b.line(l,a+h,z,u,a+h,r,h===1.078?.093:.073,.084,panel)
  }
  if(!b.level)for(let i=1;i<n;i++){
    const t=i/n
    b.box(l+(u-l)*t,a+.614,z+(r-z)*t,small?.039:.055,.921,small?.039:.055,small?panel:stain)
  }
  for(const [x,v] of [[l,z],[u,r]])b.box(x,a+.529,v,.095,1.074,.095,panel)
}
function screen(b,l,u,z,r,top){
  const a=boards+1.104
  b.face('pierGlass',0x93bfcd,[l,a,z],[u,a,r],[u,top,r],[l,top,z])
  for(const h of [a,top])b.line(l,h,z,u,h,r,.052,.087,pearl)
  if(b.level)return
  const m=Math.ceil(Math.hypot(u-l,r-z)/1.639)
  for(let i=1;i<m;i++)b.box(l+(u-l)*i/m,(top+a)*.5,z+(r-z)*i/m,.055,top-a,.052,frame)
}
function threshold(b){
  const p=(x,z,h=0)=>[x,apronY(x,z)+h,z]
  const a=apronStart,d=apronEnd
  for(let i=-4;i<4;i++){
    const v=i*.456,u=v+.456
    b.face('landing',0xb5b1a6,p(a,u),p(d,u),p(d,v),p(a,v),[a,u,d,u,d,v,a,v])
  }
  for(const v of [-1.824,1.824])b.line(...p(a,v,-.103),...p(d,v,-.103),.19,.087,0x8a8278,'harbourPile')
}
function passage(b){
  const l=.398,u=26.103,n=6
  const pitch=(u-l)/n,half=1.571
  if(b.level){
    threshold(b)
    floor(b,apronEnd,26.08,3.65,()=>0.002,0xb7794e)
    for(let i=0;i<n;i++)support(b,l+i*pitch,0,4.071,boards)
  }
  roof(b,l-.046,u+.029,3.61,()=>0,()=>5.037,.374,36,0xffedb8)
  for(const s of [-1,1]){
    const z=s*half
    if(b.level)screen(b,l,u,z,z,4.984)
    for(let i=0;i<=n;i++){
      const x=l+i*pitch
      if(i<n){
        rail(b,x,x+pitch,z,z)
        if(b.level){
          b.line(x,2.411,z,x+.98,5.023,z,.138,.126,pearl)
          b.line(x+pitch,2.461,z,x+pitch-.993,5.023,z,.138,.126,pearl)
        }else{
          screenBars(b,x,pitch,z)
          b.box(x+pitch*.5,3.618,z-.127*s,pitch,.072,.068,0xc6a373)
        }
      }
      if(b.level){
        b.box(x,3.829,z,.116,2.491,.121,pearl)
        b.box(x,2.726,z,.165,.233,.209,steel)
      }
    }
  }
}
function screenBars(b,x,w,z){
  // Visibility markings on the glass use simple bands and chevrons.
  const side=Math.sign(z),v=z-.053*side
  for(let i=0;i<4;i++)b.box(x+i*w/4,4.359,z,.056,1.162,.064,frame)
  const mark=(x,y,a,h,c)=>b.face('pierPrint',c,[x,y-.034,v],[a,h-.034,v],[a,h+.034,v],[x,y+.034,v])
  for(let k=0;k<19;k++){
    const u=x+(.53+k)*w/19,chevron=k%2===0?0xc75b55:0xd3776d
    for(const s of [-1,1]){
      mark(u-.064,4.742,u+.052,4.742+s*.112,chevron)
      mark(u-.055,4.004,u+.054,4.004+s*.112,0xd4c399)
    }
    const green=k%3===0?0x598b79:0x9dac95
    b.face('pierPrint',green,[u-.118,4.211,v],[u+.118,4.211,v],[u+.075,4.416,v],[u-.066,4.416,v])
    if(k%3===1)b.face('pierPrint',0xe1e5d8,[u-.072,4.425,v],[u+.187,4.425,v],[u+.121,4.518,v])
  }
}
function hall(b){
  const u=26.08,v=32.769
  if(b.level){
    floor(b,u,v,9.38,()=>.738,0xa47e57)
    for(const x of [26.23,29.36,32.6]){
      support(b,x,.776,9.237,boards)
      for(const z of [-1.625,1.62]){
        b.pipe([x,-.38,z],[x,boards-.271,z],.245,pile,'harbourPile',.233,7)
      }
    }
    for(const x of [u,v]){
      for(const left of [true,false]){
        const p=left?-3.819:5.237
        b.face('pierGlass',0x95afb5,[x,5.063,p],[x,5.063,0],[x,5.87,0],[x,5.136,p])
      }
      for(const z of [-3.808,-1.591,1.602,5.256])b.box(x,3.86,z,.152,2.642,.153,pearl)
      b.box(x,5.017,.73,.155,.156,9.35,pearl)
      for(let j=-2;j<2;j++){
        const w=j<0?1.95:2.55,r=j<0?1.95:2.55
        const h=5.871-Math.abs(j)*.36,a=5.871-Math.abs(j+1)*.36
        b.line(x,h,j*w,x,a,(j+1)*r,.119,.118,pearl)
      }
    }
    b.face('paint',0xd4d7d5,[25.858,5.106,-4.312],[25.858,5.897,0],[33.119,5.897,0],[33.119,5.106,-4.312])
    b.face('paint',0xe4e6e4,[25.858,5.897,0],[25.858,5.106,5.832],[33.119,5.106,5.832],[33.119,5.897,0])
    for(const x of [25.871,33.107]){
      b.line(x,5.106,-4.312,x,5.897,0,.182,.164,pearl)
      b.line(x,5.897,0,x,5.106,5.832,.182,.164,pearl)
    }
    for(const z of [-4.29,5.82])b.box(29.48,5.053,z,7.275,.159,.171,pearl)
  }
  for(const [x,l,r] of [[u,-3.838,-1.601],[u,1.601,5.26],[v,-3.835,-1.169],[v,.573,5.26]]){
    rail(b,x,x,l,r)
    if(b.level)screen(b,x,x,l,r,4.972)
  }
  for(const [z,side] of [[-3.836,1],[5.264,-1]]){
    rail(b,u,v,z,z)
    if(b.level){
      screen(b,u,v,z,z,4.92)
      b.box(29.424,3.832,z,.107,2.499,.107,pearl)
    }else{
      // Slatted seat, back and brackets.
      for(const x of [27.33,29.41,31.48]){
        b.box(x,2.831,z+side*.487,.107,.395,.118,steel)
        b.box(x,3.082,z+side*.184,.095,.88,.109,steel)
        b.box(x,3.015,z+side*.447,.087,.087,.55,steel)
      }
      for(let n=0;n<5;n++){
        b.box(29.402,3.094,z+side*(.258+.102*n),4.885,.055,.09,stain)
        b.box(29.402,3.169+n*.087,z+side*(.216-n*.019),4.885,.072,.055,stain)
      }
    }
  }
  if(b.level)return
  for(const z of [-1.196,.608])b.box(32.715,3.807,z,.115,2.39,.118,pearl)
  b.box(32.73,4.808,-.288,.185,.25,2.108,gate)
  boardSign(b,32.627,4.808,-.288,2.076,.232,0)
  b.box(32.64,4.211,-1.948,.139,.491,1.321,gate)
  boardSign(b,32.56,4.211,-1.948,1.296,.46,1)
  for(const z of [-.06,.06])b.box(32.603,4.313,.938+z,.074,.37,.117,pearl)
  // The landing gate is parked open against its post.
  for(const y of [2.696,3.691,4.618])b.box(32.413,y,1.43,.054,.057,1.582,frame)
  for(let j=0;j<13;j++)b.box(32.389,3.662,.655+.131*j,.046,1.916,.023,pearl)
  b.box(32.351,4.16,.948,.063,.824,.295,gate)
  boardSign(b,32.311,4.16,.948,.285,.808,2)
  b.box(32.629,3.586,-1.927,.068,.397,.572,gate)
  b.box(32.63,4.196,2.149,.098,.497,.727,0x7e302b)
  b.box(32.637,4.003,2.165,.122,.152,.773,gate)
  for(let i=0;i<4;i++)b.box(u+1.182+i*1.456,5.341,.003,.07,.089,9.109,frame)
}
function boardSign(b,x,y,z,w,h,i){
  const u=1/1024,t=i/4+.001,v=t+.248
  b.face('pierSign',0xffffff,[x,y-h*.5,z-w*.5],[x,y-h*.5,z+w*.5],[x,y+h*.5,z+w*.5],[x,y+h*.5,z-w*.5],
    [u,1-v,1-u,1-v,1-u,1-t,u,1-t])
}
function hop(b){
  for(const z of [-1.873,-2.767]){
    b.box(-.32,3.186,z,.178,1.169,.217,gate)
    b.box(-.32,3.151,z,.143,1.066,.238,0xedb915)
    b.box(-.421,3.184,z,.039,1.09,.173,0xf2ba12)
    b.box(-.446,3.593,z,.035,.179,.177,gate)
    b.pipe([-.462,3.588,z],[-.477,3.588,z],.059,0xd3d2cb,'paint',.059,12)
    b.box(-.468,3.593,z,.028,.059,.071,0x4f605f)
    b.box(-.32,2.626,z,.224,.058,.295,iron)
    b.box(-.42,3.71,z,.027,.024,.145,0x4d9b80)
  }
  b.box(.274,4.012,-1.396,.061,.976,.369,gate)
  boardSign(b,.241,4.012,-1.396,.367,.971,2)
  b.box(.267,4.265,1.46,.053,.792,.466,gate)
  boardSign(b,.233,4.265,1.46,.453,.79,3)
}
function gangway(b){
  const l=rampStart,u=rampEnd
  if(b.level){
    floor(b,32.773,l,2.704,()=>-.278,0x878580,'landing')
    floor(b,l,u,1.721,rampZ,0x407378,'landing')
    for(const s of [-1,1]){
      const z=x=>rampZ(x)+s*.85
      for(const h of [-.164,.14,.922,2.282])
        b.line(l,rampY(l)+h,z(l),u,rampY(u)+h,z(u),h<0?.225:.086,.092,pearl)
      for(let i=0;i<=8;i++){
        const x=l+(u-l)*i/8
        b.box(x,rampY(x)+1.147,z(x),.078,2.328,.077,pearl)
      }
      for(const x of [l+.116,u-.093]){
        b.pipe([x,-1.22,z(x)],[x,rampY(x)+.351,z(x)],.18,iron,'harbourPile',.18,8)
      }
    }
  }else{
    for(const s of [-1,1]){
      const z=x=>rampZ(x)+s*.78
      b.pipe([l,3.734,z(l)],[u,rampY(u)+1.124,z(u)],.03,frame,'paint',.03,8)
      for(let i=0;i<8;i++){
        const a=l+(u-l)*i/8,d=a+(u-l)/8
        const y=rampY(a),h=rampY(d)
        b.face('pierGlass',0x96baca,[a,y+.178,z(a)],[d,h+.178,z(d)],[d,h+2.22,z(d)],[a,y+2.22,z(a)])
        b.line(a,y+.158,z(a),d,h+.927,z(d),.061,.044,frame)
      }
    }
    for(const x of [l+.146,u-.244])b.box(x,rampY(x)+.013,rampZ(x),.086,.013,1.683,stripe)
  }
  roof(b,l,u,1.845,rampZ,x=>rampY(x)+2.262,.193,16,0xdadddb)
}
export function onewaPier(b,rocks){
  wall(b,rocks)
  b.at(wharfX,0,wharfZ,wharfAngle,()=>{
    passage(b)
    hall(b)
    gangway(b)
    if(!b.level)hop(b)
  })
}
