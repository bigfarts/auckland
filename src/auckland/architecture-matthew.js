// St Matthew-in-the-City, 2024 Auckland LiDAR BA32_3603. Heights here are
// NZVD2016, including the two different ridges. See scripts/auckland/st-matthew.md.
import {structureStamp} from './architecture-plan-stamp.js'
import {churchFrame,courseUV} from './architecture-cathedral-shell.js'
import {gothic as lancet,forecourt,grade} from './architecture-church-parts.js'
import {pointedEntry} from './architecture-sanctuary.js'
import {matthewAxes,matthewCheeks,matthewSteps} from './architecture-matthew-plan.js'

const stone=0xd1cbbc,dress=0xe5decd,shale=0x535355,base=0x79776e,lead=0x464b4b
const half=Math.PI/2,tx=13.26,tz=11.68
function crown(f,x,z,n,r,bottom,head,tip){
  const at=(j,y,scale=1)=>{
    const a=(.5-j)*Math.PI*2/n
    return [x+r*scale*Math.cos(a),y,z+r*scale*Math.sin(a)]
  }
  for(let j=0;j<n;j++){
    const a=at(j,head,1.073),b=at(j+1,head,1.073),h=tip-head
    f.batch(stone,at(j,bottom),at(j+1,bottom),at(j+1,head),at(j,head),'limestone')
    if(f.detail){
      f.batch(dress,at(j,head-.152,1.073),at(j+1,head-.152,1.073),b,a)
      f.batch(base,at(j,head-.22,1.032),at(j+1,head-.22,1.032),at(j+1,head-.152,1.032),at(j,head-.152,1.032))
    }
    const w=r*2.146*Math.sin(Math.PI/n)/.615
    f.batch(shale,a,b,[x,tip,z],null,'archSlate',[0,0,w,0,w*.5,Math.hypot(r,h)/.615])
  }
}

function shell(f){
  const roof=(plan,a,d,turn=false,foot=32.92)=>
    f.profile(plan,a,d,foot,stone,shale,turn,'limestone',{flash:lead,trim:dress})
  roof([[-5.24,52.81],[0,58.53],[5.24,52.74]],.15,16.78,true)
  roof([[-5.48,53.21],[-.03,59.55],[5.48,53.13]],16.78,45.36,true)
  roof([[8.51,50.44],[13.31,56.22],[17.18,51.47]],-15.14,-3.61)
  roof([[5.09,48.79],[7.68,52.02],[9.92,49.18]],-12.54,-4.06)
  roof([[35.42,49.15],[39.07,54.7],[42.33,49.72]],-10.34,10.27)
  roof([[5.42,44.86],[7.56,47.52],[9.52,44.94]],7.56,14.86)
  roof([[8.08,44.93],[11.64,48.56],[15.01,45]],3.81,9.55,true)
  f.slab(2.64,9.52,4.74,9.31,32.9,41.14,stone,lead,'limestone')
  crown(f,3.86,11.55,12,3.58,32.98,45.03,48.56)
  for(const s of [-1,1]){
    const path=[[5.12,47.92],[12.47,43.645]].map(([v,y])=>[v*s,y])
    roof(s===1?path:path.reverse(),16.95,36.18,true)
    // The aisle parapet masks the gutter. The east and west turrets are
    // different heights and both are distinct from the four bell pinnacles.
    const band=s===1?12.43:-12.56
    f.slab(16.98,36.32,band-.199,band+.199,33,44.33,stone,dress,'limestone')
    crown(f,44.78,s*4.98,8,1.01,34,56.46,59.32)
    crown(f,.84,s*4.49,8,.983,33,57.32,60.97)
  }
  roof([[45.11,45.21],[46.88,43.04]],-5.09,5.09)
  f.cross(45.32,0,59.67,.793,lead,true)

  // Square bell stage and inset roof. The four high returns in the laser
  // are corner caps. There is no tall central spire.
  const tile=(u,v,r,l,h,col)=>f.slab(u-r,u+r,v-r,v+r,l,h,col,col,'limestone')
  tile(tx,tz,3.855,32.86,70.77,stone)
  tile(tx,tz,4.26,70.77,71.52,stone)
  // The central laser plateau is the flat roof inside the parapet.
  for(const d of [-1,1])for(const [r,a,y,h,col] of [
    [4.076,3.73,71.52,72.79,stone],[4.211,3.63,72.79,72.96,dress]
  ]){
    const l=d<0?-r:a,t=d<0?-a:r
    f.slab(tx+l,tx+t,tz-r,tz+r,y,h,col,col,'limestone')
    f.slab(tx-a,tx+a,tz+l,tz+t,y,h,col,col,'limestone')
  }
  for(const a of [-1,1])for(const d of [-1,1]){
    const x=tx+3.246*a,z=tz+3.239*d
    tile(x,z,1.091,32.96,55.56,stone)
    tile(x,z,1.139,55.56,55.76,dress)
    tile(x,z,1.015,55.76,67.25,stone)
    tile(x,z,1.091,67.25,67.44,dress)
    tile(x,z,.898,67.44,71.38,stone)
    crown(f,x,z,8,1.012,71.32,75.19,77.94)
  }
}

// Keep the voids readable on the skyline, without per-pane relief.
function horizon(f){
  for(let side=0;side<4;side++){
    const c=Math.cos(side*half),s=Math.sin(side*half)
    const p=(x,y)=>[tx+c*x+s*3.907,y,tz+c*3.907-s*x]
    for(let j=-1;j<=1;j++){
      const x=1.49*j
      for(const [l,r] of [[55.92,58.87],[59.49,68.24]]){
        f.batch(lead,p(x-.534,l),p(x+.534,l),p(x+.534,r),p(x-.534,r))
        f.batch(lead,p(x-.534,r),p(x+.534,r),p(x,r+.73))
      }
    }
  }
  for(const v of [-5.54,5.54]){
    const r=Math.sign(v)*.502
    for(let j=0;j<4;j++){
      const u=19.84+j*4.61
      f.batch(lead,[u-r,47.68,v],[u+r,47.68,v],[u+r,51.36,v],[u-r,51.36,v])
    }
  }
}

function flat(b,x,y,z,w,h,col){
  const l=x-w*.5,r=x+w*.5
  b.face('paint',col,[l,y,z],[r,y,z],[r,y+h,z],[l,y+h,z])
}
function band(b,x,y,w,depth=.221,h=.156,tint=dress){
  b.box(x,y,depth*.42,w,h,depth,tint,'ashlar',.76)
  if(!b.level)flat(b,x,y-h*.5-.052,.017,w,.052,0x8f887b)
}
function gothic(b,x,y,z,w,h,n,tint){
  lancet(b,x,y,z,w,h,n,tint,false,true)
}
function doors(b,x,y,w,h){
  pointedEntry(b,x,y,.031,w,h,dress,0x6d3920,false)
  if(b.level>1)return
  const half=w/2,rise=w*.7595,spring=y+h-rise,radius=(rise*rise+half*half)/w
  if(!b.level){
    const count=Math.round(w/.24)*2
    const head=u=>spring+Math.sqrt(Math.max(0,radius**2-(Math.abs(u)+radius-half)**2))
    for(let j=0;j<count;j++){
      const l=w*(j/count-.5)+.008,r=w*((j+1)/count-.5)-.008
      const tint=[0x774323,0x824827,0x794322,0x804827,0x894b28][(j*7)%5]
      b.face('paint',tint,[x+l,y,.084],[x+r,y,.084],[x+r,head(r)-.033,.084],[x+l,head(l)-.033,.084],null,[.719,.719,1,1])
      if(j)flat(b,x+l-.008,y,.087,.011,head(l)-y-.037,0x452c22)
    }
  }
  // Swept alternating fillets and hollows. Keep both halves joined at
  // the crown and cut all the boards to the same compound arch.
  const profile=[[.02,.093],[.096,.251],[.178,.263],[.225,.199],[.278,.314],[.36,.364],[.394,.386],[.512,.205],[.531,.015]]
  const tones=[0xb7ac97,dress,0xbcb29e,0x9f9485,0xd4cbb7,dress,stone,0xb7b1a5]
  const count=b.level===0?13:7
  for(const dir of [-1,1]){
    function ring(k){
      return profile.map(([d,z])=>{
        const r=radius+d*Math.min(1,w/1.576)
        const angle=Math.acos((radius-half)/r)*Math.max(k,0)/count
        return [x+dir*(half-radius+r*Math.cos(angle)),k<0?y:spring+r*Math.sin(angle),z]
      })
    }
    let last=ring(-1)
    for(let k=0;k<=count;k++){
      const next=ring(k)
      for(let j=0;j<tones.length;j++){
        const l=last[j],r=last[j+1],a=next[j],c=next[j+1]
        if(dir>0)b.face('ashlar',tones[j],l,r,c,a)
        else b.face('ashlar',tones[j],r,l,a,c)
      }
      last=next
    }
    const pillar=x+dir*(half+.274)
    for(const [base,r,h] of [[y+.149,.195,.268],[y+.312,.176,.076],[spring-.104,.183,.061],[spring,.216,.147]]){
      b.box(pillar,base,.233,r*2,h,r*1.87,dress,'ashlar',.76)
    }
  }
}

function bells(b){
  for(let side=0;side<4;side++)b.at(tx,0,tz,side*half,()=>b.at(0,0,3.855,0,()=>{
    for(const j of [-1,0,1]){
      const x=j*1.491
      gothic(b,x,55.93,.021,1.31,3.162,2,dress)
      gothic(b,x,59.56,.021,1.32,9.685,2,dress)
      if(b.level>1)continue
      for(const d of [-1,1]){
        const u=x+d*.281
        flat(b,u,59.77,.082,.453,8.064,0x262627)
        for(let k=0;k<14;k++)flat(b,u,60+k*.551,.092,.451,.105,0x5c5c57)
      }
      for(let k=1;k<=2;k++)band(b,x,59.76+2.52*k,1.196,.242,.146)
      b.box(x,63.63,.137,.127,8.155,.24,dress,'ashlar')
      if(!b.level)for(let k=0;k<4;k++)b.box(x+(k-1.5)*.331,70.37,.112,.12,.211,.223,dress)
    }
    for(const y of [39.79,45.52]){
      const entry=side===1&&y===39.79
      const mid=side===0&&y===45.52
      if(mid){
        for(const d of [-1,1])band(b,d*2.76,y,3.278,.72)
      }else if(entry)band(b,1.954,y,4.888,.72)
      else band(b,0,y,8.806,.72)
    }
    band(b,0,59.305,4.58)
    band(b,0,70.57,5.15,.431,.189)
    if(b.level<2){
      for(let j=-1;j<=1;j++){
        const x=1.617*j
        flat(b,x,71.85,.245,1.424,.648,0xa59f92)
        for(let k=0;k<4;k++){
          const u=x+(k-1.5)*.324
          flat(b,u,72.012,.25,.167,.232,lead)
          if(!b.level)for(const d of [-1,1])b.beam(u,72.384,u+d*.144,71.925,.27,.053,.063,dress)
        }
      }
      for(let k=0;k<4;k++)b.box((k-1.5)*1.617,72.18,.271,.143,1.422,.281,dress)
    }
    if(side===0){
      gothic(b,0,39.82,.037,1.968,6.61,2,dress)
      for(let i=0;i<4;i++)gothic(b,(i-1.5)*.924,35.96,.082,.556,1.511,1)
    }else if(side!==2){
      for(const d of [-1,1])gothic(b,d*.362,48.412,.05,.326,1.44,1)
      if(side===1)doors(b,-1.757,38.145,1.291,2.571)
    }
  }))
  for(const [y,h,d,col] of [[35.54,.892,8.843,base],[55.58,.2,8.605,dress],[70.81,.21,8.655,dress]]){
    b.box(tx,y,tz,d,h,d,col,y===35.54?'basaltWall':'ashlar',.65)
  }
  if(b.level<2)for(const s of [-1,1]){
    b.at(tx+s*3.246,0,tz+4.33,0,()=>{
      if(s>0)for(const y of [37.97,43.86,50.424]){
        for(const u of y<40?[-.172,.172]:[0]){
          b.box(u,y+.264,.022,.277,.707,.078,dress,'ashlar')
          flat(b,u,y,.067,.091,.498,lead)
        }
      }
    })
  }
}

function flanks(b){
  for(const sign of [-1,1]){
    const angle=sign>0?0:Math.PI
    b.at(26.755,0,sign*5.48,angle,()=>{
      for(let j=0;j<4;j++)gothic(b,(j-1.5)*4.612,47.68,.022,1.251,4.45,1,dress)
      if(b.level<2){
        band(b,0,52.515,18.624)
        for(let j=-1;j<=1;j++)b.box(j*4.61,50.064,.105,.091,5.427,.112,lead,'metal')
      }
    })
    b.at(26.755,0,sign===1?12.629:-12.759,angle,()=>{
      band(b,0,36.943,18.66,.141,1.126,base)
      band(b,0,40.329,18.74,.123)
      band(b,0,43.384,18.83,.243,.211)
      band(b,0,44.349,18.91,.264,.134)
      for(let j=0;j<4;j++)gothic(b,(j-1.5)*4.612,40.366,.055,1.545,2.815,2,dress)
      for(let j=-1;j<=1;j++){
        const x=j*4.612
        if(b.level<2){
          b.box(x,39.225,.066,.129,8.112,.153,lead,'metal')
          b.box(x,43.205,.093,.418,.279,.241,lead)
        }
        b.box(x+.401,39.017,.283,.463,6.071,.58,stone,'ashlar',.59)
        b.box(x+.401,36.936,.331,.58,1.167,.682,base,'basaltWall')
        b.box(x+.401,40.32,.313,.521,.189,.659,dress)
        b.at(x+.401,42.27,.261,0,()=>b.box(0,0,0,.51,.127,.829,dress),.735)
      }
    })
    const v=sign>0?10.27:-10.34
    b.at(38.948,0,v,angle,()=>{
      band(b,0,37.603,6.858,.114,.94,base)
      band(b,0,44.444,6.897,.155)
      gothic(b,0,44.64,.039,3.919,6.945,3,dress)
    })
    b.at(42.33,0,sign*7.516,half,()=>{
      if(sign>0)doors(b,0,37.995,1.37,2.651)
      band(b,0,37.58,5.431,.133,1.141,base)
      band(b,0,44.444,5.46,.153)
      if(b.level<2)b.box(-sign*2.266,44.116,.14,.091,11.939,.102,lead,'metal')
    })
  }
  b.at(13.159,0,-15.14,Math.PI,()=>{
    gothic(b,0,43.26,.027,4.723,9.69,3,dress)
    band(b,0,43.117,8.623)
  })
  b.at(7.435,0,14.86,0,()=>{
    gothic(b,0,39.82,.043,2.233,5.394,3,dress)
    for(const x of [-.83,0,.83])gothic(b,x,35.945,.112,.421,1.438,1)
  })
}

function ends(b){
  b.at(.15,0,0,-half,()=>{
    gothic(b,0,44.89,.043,5.874,9.72,3,dress)
    band(b,0,44.64,8.39)
    band(b,0,55.424,8.19)
  })
  const radius=3.58*Math.cos(Math.PI/12)
  for(let i=0;i<7;i++)b.at(3.86,0,11.55,-i*Math.PI/6,()=>{
    b.at(0,0,radius,0,()=>{
      gothic(b,0,41.657,.047,.748,2.976,1,dress)
      band(b,0,41.489,1.912,.124)
      band(b,0,35.224,1.912,.111,.751,base)
      if(i===0||i===1)gothic(b,0,35.935,.046,.55,1.482,1)
    })
  })
  b.at(45.36,0,0,half,()=>{
    for(let i=0;i<4;i++)gothic(b,(i-1.5)*2.027,45.33,.037,1.347,7.637,1,dress)
    band(b,0,53.521,9.37,.337,.245)
    if(!b.level)for(let j=-12;j<=12;j++)b.box(.358*j,53.282,.098,.167,.232,.242,stone,'ashlar',.7)
    band(b,0,55.457,9.79,.212,.193)
    if(b.level<2)for(let i=0;i<10;i++){
      const x=(i-4.5)*.867
      flat(b,x,53.71,.043,.748,1.072,0xb6ae9f)
      b.box(x,54.209,.076,.526,.977,.104,stone,'ashlar')
      for(const s of [-1,1])b.beam(x+s*.382,54.68,x,55.08,.126,.121,.204,dress)
      b.box(x-.41,54.104,.107,.132,1.073,.212,dress)
    }
    for(const s of [-1,1]){
      const x=s*5.021
      b.box(x,44.761,.291,.897,13.81,1.152,stone,'ashlar',.61)
      b.box(x,45.212,.38,1.022,.183,1.47,dress)
    }
  })
  b.at(46.88,0,0,half,()=>{
    for(const s of [-1,1]){
      const x=s*3.45
      doors(b,x,38.16,1.692,3.606)
      for(const d of [1.959,5.001]){
        b.box(s*d,40.795,.192,.54,5.431,.471,stone,'ashlar',.633)
        b.box(s*d,38.321,.232,.63,.721,.56,base,'basaltWall',.651)
        b.at(s*d,43.668,.121,0,()=>b.box(0,0,0,.619,.172,.972,dress),.924)
      }
    }
    band(b,0,43.021,10.511,.225,.188)
    const panel=[[-1.688,37.983,.423],[1.688,37.983,.423],[1.688,42.8,.423],[-1.688,42.8,.423]]
    b.face('ashlar',stone,...panel,courseUV(...panel),[.62,.62,.918,.918])
    b.at(0,0,.423,0,()=>{
      band(b,0,38.192,3.49,.194,.496,base)
      band(b,0,40.127,3.51)
      band(b,0,42.69,3.522,.204,.177)
      for(const x of [-.99,0,.99])gothic(b,x,40.214,.022,.617,x?1.621:2.125,1)
    })
  })
  if(b.level<2){
    // The 7.5 cm ortho shows a paved Hobson forecourt out to the footway,
    // and a separate, much narrower walk across the Wellesley lawn.
    forecourt(b,47.805,-6.17,55.418,6.18,0x8e8882,1.066)
    forecourt(b,46.396,6.18,50.341,14.736,0x918881,1.071)
    forecourt(b,42.39,6.48,46.396,8.495,0x8d8782,.953)
    forecourt(b,20.04,15.909,21.45,22.351,0x998b7a,.66)
    forecourt(b,21.45,16.426,34.445,17.921,0x8b7d71,.723)
    // Under the tree the trim curves toward the projecting north gable.
    const strip=(x,z)=>[x,grade(b,x,z)+.167,z]
    let left=strip(34.445,16.426),right=strip(34.445,17.921)
    for(const [u,v] of [[35.81,17.09],[37.03,16.79],[38.68,16.02],[40.31,15.17],
      [41.59,14.47],[42.8,14.09],[44.1,13.91],[45.21,13.87],[46.396,13.883]]){
      const l=strip(u,v-.749),r=strip(u,v+.749)
      b.face('path',0x86786c,left,right,r,l)
      left=l
      right=r
    }
  }
}

function approaches(b){
  for(const [l,r,a,d,y] of matthewSteps){
    b.box((l+r)*.5,y-1.429,(a+d)*.5,r-l,2.858,d-a,0xaca598,'ashlar',.56)
    if(b.level)continue
    if(l>=20.04&&a>14.21)b.box((l+r)*.5,y-.023,d,r-l,.047,.025,dress)
    else b.box(r,y-.023,(a+d)*.5,.029,.047,d-a,dress)
  }
  for(const [l,r,a,d,p,q] of matthewCheeks){
    const h=r-l>d-a
    const rim=h?[[l,p,d],[r,q,d],[r,q,a],[l,p,a]]:[[l,q,d],[r,q,d],[r,p,a],[l,p,a]]
    for(let i=0;i<4;i++){
      const x=rim[i],z=rim[(i+1)%4]
      const l=[x[0],35,x[2]],r=[z[0],35,z[2]]
      b.face('ashlar',stone,l,r,z,x,courseUV(l,r,z,x),[.52,.52,.91,.91])
    }
    b.face('ashlar',dress,...rim)
    if(b.level<2){
      const u=(l+r)*.5,v=(a+d)*.5
      b.line(h?l:u,p,h?v:a,h?r:u,q,h?v:d,.112,.312,dress,'ashlar')
    }
  }
}

export function stMatthew(b,r){
  if(r[0]!==3972630||structureStamp(r)!==165397078)return false
  const f=churchFrame(b,matthewAxes,0,b.level<2)
  shell(f)
  if(b.level===3)horizon(f)
  else{
    const [x,z,angle]=matthewAxes
    b.at(x,0,z,-angle,()=>{
      bells(b)
      flanks(b)
      ends(b)
      approaches(b)
    })
  }
  return true
}
