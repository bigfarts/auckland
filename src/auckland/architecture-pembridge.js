// Pembridge Apartments, 38 Symonds Street. The street entrance is
// two levels above the rear drive. The roof valleys, central light and
// carport divisions follow the 2024–25 orthophoto and surface returns.
import {frame} from './architecture-frame.js'
import {pemPoint,pembridge,rearCanopy,yaw,datum,entrance,verge,pemPlanters,entranceLink} from './architecture-pembridge-plan.js'
import {roomCoordinates} from './architecture-rooms.js'
import {shade} from '../mesh.js'

const width=16.664,length=21.573,eave=57.428
const cream=0xe3d1ae,warm=0xd6c49d,white=0xeee9dd,green=0x2c4140
const clay=0x98513e,crown=0x544d4b,shadeIron=0x485457,lightIron=0x929798
const night=0x202425,timber=0x573c32,brass=0xb88d46,slate=0x363745
const front=entrance

function roof(b,f){
  const left=-.143,right=width+.143
  // Duplicating each ridge across the centre line also mirrors its
  // narrow folded zinc flashing and the two entrances to the valley.
  function plane(points,col){
    const [a,p,q,d]=points
    const positive=(p[2]-a[2])*(q[0]-a[0])>(p[0]-a[0])*(q[2]-a[2])
    f.face(f.far?col:shade(col,.811),...(positive?[a,p,q,d]:[p,a,d||q,d?q:null]),27)
  }
  for(const back of [false,true]){
    const z=d=>back?length-d:d
    const A=[left,eave,z(-.158)],B=[right,eave,z(-.158)]
    const C=[12.49,60.077,z(4.542)],D=[4.172,60.077,z(4.542)]
    const E=[11.447,58.138,z(8.781)],F=[5.218,58.138,z(8.781)]
    plane([A,B,C,D],back?0x715955:crown)
    plane([D,C,E,F],0x624d49)
    f.line(C,D,.118,0x826b61,.159)
    f.line(A,D,.101,0x77605a,.111)
    f.line(B,C,.101,0x77605a,.111)
    for(const side of [false,true]){
      const x=u=>side?width-u:u
      const a=side?B:A,r=side?C:D,q=side?E:F
      const g=[x(2.538),59.104,z(6.383)]
      const h=[x(2.538),59.104,length*.5]
      const l=[x(left),eave,length*.5]
      const i=[x(5.218),58.138,length*.5]
      plane([a,r,g],0x725753)
      plane([a,g,h,l],0x684f48)
      plane([g,r,q],0x6c534e)
      plane([g,q,i,h],0x594643)
      f.line(g,r,.095,0x806961,.105)
      f.line(g,h,.095,0x756259,.111)
      f.line(q,r,.089,0x473c3a,.143)
    }
  }
  const mid=length*.5
  f.box(width*.5,58.118,mid,6.255,.473,4.017,shadeIron)
  for(const sign of [-1,1]){
    const a=mid+2.029*sign
    plane([[5.156,58.527,a],[11.51,58.527,a],[11.51,59.184,mid],[5.156,59.184,mid]],0xb2ab95)
    if(!f.coarse)for(let j=0;j<=11;j++){
      const u=5.154+j*.578
      f.line([u,58.563,a],[u,59.223,mid],.051,lightIron)
    }
  }
  f.line([5.12,59.202,mid],[11.56,59.202,mid],.093,0x716f66,.115)
  for(const x of [5.154,11.522])f.face(shadeIron,[x,58.527,mid-2.029],[x,59.184,mid],[x,58.527,mid+2.029])
  for(const [u,v,h] of [[16.37,1.931,60.694],[16.396,18.912,60.66],[.358,18.246,60.104]]){
    f.box(u,eave-.058,v,.708,h-eave,1.186,0x995d49)
    f.box(u,h-.117,v,.834,.136,1.266,0xae8b79)
    for(const t of [-.294,.294]){
      f.box(u,h,v+t,.261,.244,.262,0x7c766b)
      f.box(u,h+.229,v+t,.3,.04,.301,0x4b4944)
    }
  }
  for(const z of [-.16,length+.16])f.box(width*.5,eave-.262,z,width+.42,.278,.263,green)
  for(const x of [-.143,width+.143])f.box(x,eave-.239,mid,.221,.26,length+.289,green)
  if(!f.coarse)for(const x of [.265,width-.265])for(const z of [.18,length-.18]){
    const edge=z<.5?-.181:length+.181
    f.line([x,44.526,edge],[x,eave-.169,edge],.081,0xa39c82)
  }
}

// A lower canopy is part of the surveyed apartment polygon. Opposite
// it a second one also covers a line of open bays. Both step downhill.
function carport(b,f,right){
  const side=right?-1:1
  const pitch=right?2.656:2.694
  const start=right?22.57:21.7
  const reach=right?5.057:5.108
  const x=i=>right?18.091+.088*i:.039+.005*i
  const tops=right?[47.46,46.976,46.418,45.8,45.198,44.521,43.972,43.496]:
    [47.67,47.194,46.812,46.412,45.871,45.3,44.779,44.278]
  const iron=right?0x686e67:0xc1c0b5
  for(let i=0;i<8;i++){
    const z=start+pitch*i,mid=z+pitch*.5,back=x(i),face=back+side*reach
    const y=tops[i],x0=(back+face)*.5
    f.box(x0,y-.111,mid,reach+.088,.116,pitch+.037,0x70716b,iron,true)
    if(i<7)f.box(x0,tops[i+1]-.04,z+pitch,reach,y-tops[i+1],.069,0x868880)
    if(f.far){
      if(i%3===0||i===7){
        const v=i===7?z+pitch:z
        f.box(face,y-3.686,v,.172,3.65,.196,green)
      }
      f.box(back,y-3.646,mid,.153,3.615,pitch+.044,0x8c8c82)
      continue
    }
    f.box(back,y-3.644,mid,.113,3.548,pitch+.047,0x8e8a7d)
    if(!b.level)for(const sign of [-1,1]){
      f.line([back,y-.183,mid+sign*.467],[face,y-.183,mid+sign*.467],.092,shadeIron,.066)
    }
    for(const v of i?[z+pitch]:[z,z+pitch]){
      f.box(back,y-3.652,v,.144,3.586,.141,shadeIron)
      f.box(face,y-3.69,v,.117,3.638,.125,green)
      f.box(x0,y-.218,v,reach+.087,.147,.151,shadeIron)
      if(!b.level){
        f.line([face,y-.694,v],[face-side*.716,y-.149,v],.06,green)
        const [X,Z]=pemPoint(face,v)
        b.hit(X,Z,.116,.134,yaw)
      }
    }
  }
}

function panel(b,l,r,a,h,d,col,mat='paint',dim=.923){
  b.face(mat,col,[l,a,d],[r,a,d],[r,h,d],[l,h,d],
    [l,a,r,a,r,h,l,h],[dim,dim,1,1])
}
function glass(b,u,y,w,h,d,key=0){
  const from=b.batches.get('housePane')?.u.length||0
  const l=u-w*.5,r=u+w*.5
  b.face('housePane',0x4c5f65,[l,y,d],[r,y,d],[r,y+h,d],[l,y+h,d],[0,0,1,0,1,1,0,1])
  roomCoordinates(b,from,{id:pembridge,period:'villa',roomSalt:key},{x:u,y})
}
function sash(b,u,y,w,h,d,bays=2,key=0){
  const l=u-w*.5,r=u+w*.5
  panel(b,l-.094,r+.094,y-.094,y+h+.094,d+.014,0x574f46)
  panel(b,l-.065,r+.065,y-.066,y+h+.057,d+.028,white)
  glass(b,u,y,w,h,d+.049,key)
  if(b.level===2)return
  for(let i=1;i<bays;i++){
    const x=l+w*i/bays
    panel(b,x-.031,x+.031,y,y+h,d+.065,white)
  }
  panel(b,l,r,y+h*.721,y+h*.721+.055,d+.076,white)
  b.box(u,y-.103,d+.082,w+.265,.128,.231,green)
  if(!b.level)for(const sign of [-1,1]){
    b.box(u+sign*(w*.5+.038),y+h*.5,d+.044,.058,h+.079,.088,white)
  }
}

// The red brick bay has gauged arch bricks over the fixed lights.
// The upper loggia has a plaster reveal, a lintel and a deeper return.
function arch(b,x,y,base,w,rise,d,brick){
  const n=b.level===0?26:12
  const trim=brick?.209:.071
  const tint=brick?clay:cream
  const p=(k,r,z)=>[x+(w+r)*Math.cos(k),y+(rise+r)*Math.sin(k),z]
  const span=brick?.011:0
  for(let j=0;j<n;j++){
    const a=Math.PI*j/n,c=Math.PI*(j+1)/n
    if(brick)b.face('paint',0xd9bea0,p(a,0,d),p(a,trim,d),p(c,trim,d),p(c,0,d))
    const col=shade(tint,brick?.887+.03*(j*7%8):1.028)
    b.face('paint',col,p(a+span,0,d+.008),p(a+span,trim,d+.008),p(c-span,trim,d+.008),p(c-span,0,d+.008))
    b.face('plaster',shade(tint,.782),p(c,0,d+.008),p(a,0,d+.008),p(a,0,d-.126),p(c,0,d-.126))
    const left=p(a,trim,d-.007),right=p(c,trim,d-.007)
    b.face(brick?'archBrick':'plaster',tint,right,left,[left[0],base,d-.007],[right[0],base,d-.007],
      [right[0],right[1],left[0],left[1],left[0],base,right[0],base])
  }
}

function turned(b,u,d){
  if(b.level){
    b.box(u,3.519,d,.073,.401,.089,white)
    return
  }
  const r=[[3.298,.045],[3.381,.059],[3.484,.077],[3.622,.032],[3.68,.061],[3.739,.052]]
  for(let i=1;i<r.length;i++){
    const [y,a]=r[i-1],[h,c]=r[i]
    b.pipe([u,y,d],[u,h,d],a,white,'plaster',c,7)
  }
}
function loggia(b){
  const align=.561
  for(const sign of [-1,1]){
    const x=sign*2.43,w=.964
    arch(b,x,4.227,5.888,w,.861,align,false)
    b.box(x,4.494,align-.997,w*2+.231,2.904,.086,0x85745c,'plaster')
    sash(b,x,3.336,1.398,1.764,align-.953,2,114)
    for(const side of [-1,1])b.box(x+side*(w+.094),4.464,align-.517,.188,2.869,1.012,cream,'plaster')
    b.box(x,4.996,align-.596,w*2.036,.381,.748,0x9e8e71,'plaster')
    panel(b,x-w,x+w,3.024,3.194,align-.038,shade(green,.512))
  }
  for(const [lo,hi] of [[-4.22,-3.465],[-1.395,1.395],[3.465,4.22]])
    b.box((hi+lo)*.5,4.47,align-.149,hi-lo,2.888,.279,cream,'plaster')
  b.box(0,4.648,align+.036,2.371,.601,.097,white,'plaster')
  b.label('PEMBRIDGE',0,4.648,align+.089,2.119,.355,0xce9844,white,'vinyl')
  for(const sign of [-1,1]){
    const u=sign*3.869
    b.box(u,4.658,align+.021,.514,.597,.068,white)
    panel(b,u-.182,u+.182,4.649,4.868,align+.062,0xc3984c)
    b.face('paint',0xc3984c,[u-.182,4.651,align+.062],[u,4.446,align+.062],[u+.182,4.651,align+.062])
  }
  for(const u of [-3.926,-1.328,1.328,3.926]){
    panel(b,u-.246,u+.246,3.036,3.809,1.317,clay,'archBrick')
    b.box(u,3.411,1.16,.489,.79,.287,shade(clay,.746),'archBrick')
  }
  for(const x of [-2.637,0,2.637]){
    b.box(x,3.288,1.192,2.181,.093,.206,white)
    b.box(x,3.751,1.192,2.181,.109,.215,white)
    for(let k=-3;k<=3;k++)turned(b,x+k*.285,1.206)
  }
  b.box(0,3.858,.861,8.632,.152,.979,green)
  b.box(0,3.799,1.283,8.572,.069,.113,0x334f4c)
}

function awning(b){
  const Z=2.842,h=2.358,w=1.091,d=.966
  const n=b.level?12:23
  const pt=(a,z,r=0)=>[(w+r)*Math.cos(a),h+(d+r)*Math.sin(a),z]
  for(let i=0;i<n;i++){
    const a=i*Math.PI/n,c=(i+1)*Math.PI/n
    b.face('paint',shade(slate,.969+.018*(i%3)),pt(a,1.08),pt(a,Z),pt(c,Z),pt(c,1.08))
    b.face('paint',slate,[0,h,Z],pt(a,Z),pt(c,Z))
    b.face('paint',0x242532,[0,h,Z-.02],pt(c,Z-.02),pt(a,Z-.02))
    b.face('paint',0x656573,pt(a,Z),pt(a,Z,.013),pt(c,Z,.013),pt(c,Z))
    if(!b.level&&i%3===0)b.pipe(pt(a,1.13),pt(a,Z),.006,0x5e5d67,'metal',.006,5)
  }
  b.box(0,h-.066,Z-.064,w*2+.034,.146,.131,slate)
  b.box(0,h-.139,Z-.02,w*2+.052,.033,.042,0x74747b)
  b.label('38',.639,2.667,Z+.016,.55,.527,0xeeeef0,slate,'vinyl')
  for(const sign of [-1,1]){
    const x=sign*(w-.046)
    b.box(x,1.125,Z-.081,.041,2.251,.052,white)
    b.box(x,.022,Z-.081,.096,.106,.104,lightIron,'metal')
    b.box(sign*.973,-.013,Z-.081,.248,.074,.152,green,'metal')
    b.box(x,h-.029,(Z+1.03)*.5,.045,.048,Z-1.006,0x8a8c91)
  }
}

function vestibule(b){
  b.box(0,1.293,-1.214,1.966,2.592,.082,0x271f1b)
  b.box(0,2.71,.051,2.047,.174,2.617,0xb0a187,'plaster')
  b.box(0,-.077,.065,2.039,.157,2.59,0x998e7d,'aggregate')
  for(const sign of [-1,1]){
    b.box(sign*.961,1.347,.006,.124,2.709,2.647,0xc1ab89,'plaster')
    const x=sign*.328
    b.box(x,1.201,-1.124,.652,2.389,.082,timber)
    for(const y of [.55,1.748]){
      if(y>1)glass(b,x,1.161,.489,1.092,-1.079,118)
      else panel(b,x-.238,x+.238,.136,1.042,-1.076,0x473025)
      for(const k of [-1,1])b.box(x+k*.258,y,-1.059,.032,1.013,.027,0x745641)
    }
    b.box(x,1.119,-1.026,.601,.036,.055,timber)
    const knob=sign*.085
    b.box(knob,1.113,-1.009,.056,.29,.055,brass,'metal')
  }
  b.box(0,2.58,.177,.29,.047,.212,0xffdfaf,'archLantern')
  if(!b.level){
    const p=b.worldPoint(0,2.541,.177)
    ;(b.canopyLights??=[]).push([p.x,p.z,p.y,2.541,yaw+Math.PI,.226,1])
  }
}


// Fine raked bedding and alternating head joints follow the two brick
// arches. Each course is clipped against the actual elliptical reveals.
function bedding(b,z){
  const wide=.25,h=.082
  function course(l,r,y,j){
    if(r-l<.012)return
    const tint=shade(0xdfceb8,.82+.029*(j%5))
    panel(b,l,r,y-.005,y+.005,z,tint)
    for(let x=l+wide*(j%2?.5:1);x<r-.015;x+=wide)
      panel(b,x-.005,x+.005,y+.005,y+h-.005,z,tint)
  }
  for(let j=0;j<=39;j++){
    const y=-.015+j*h
    for(const sign of [-1,1]){
      const fill=(a,d)=>sign===1?course(a,d,y,j):course(-d,-a,y,j)
      if(y<.853||y>2.817)fill(.95,4.176)
      else{
        const r=y<1.76?1.076:1.285*Math.sqrt(Math.max(0,1-((y-1.76)/1.02)**2))
        fill(.95,2.567-r)
        fill(2.567+r,4.176)
      }
    }
    if(y>2.587)course(-.95,.95,y,j)
  }
  for(const u of [-3.928,-1.323,1.323,3.928])for(let j=0;j<7;j++){
    const y=3.255+j*h
    panel(b,u-.24,u+.24,y-.005,y+.005,1.321,0xd3bfa7)
    if(j%2)panel(b,u-.005,u+.005,y+.005,y+h-.005,1.321,0xcdbea6)
  }
}

function brickHead(b){
  const z=1.305,x=2.567,w=1.076
  for(const sign of [-1,1]){
    const u=x*sign
    b.box(u,.391,z-.616,w*2,.871,1.206,shade(clay,.745),'archBrick')
    b.box(u,2.022,z-.649,w*2,2.417,1.025,0x594035)
    b.box(u,2.926,z-.419,w*2,.648,.752,clay,'archBrick')
    panel(b,u-w,u+w,-.045,.927,z-.007,clay,'archBrick')
    panel(b,u-w,u+w,.925,2.709,z-.123,white)
    glass(b,u,.991,w*2-.087,1.672,z-.106,113)
    for(const k of [-1,1]){
      const t=u+k*.518
      b.box(t,1.752,z-.082,.062,1.552,.089,white)
    }
    b.box(u,1.754,z-.079,2.126,.064,.084,white)
    b.box(u,.893,z-.039,2.288,.112,.278,green)
    for(const [l,r] of [[.946,x-w],[x+w,4.18]]){
      const t=sign*(l+r)*.5
      b.box(t,1.612,z-.623,r-l,3.302,1.215,shade(clay,.761),'archBrick')
      panel(b,t-(r-l)*.5,t+(r-l)*.5,-.045,3.267,z-.007,clay,'archBrick')
    }
    arch(b,u,1.76,3.271,w,.811,z,true)
  }
  panel(b,-.95,.95,2.541,3.268,z-.007,clay,'archBrick')
  b.box(0,-.142,.589,8.451,.198,1.511,green)
  b.box(0,-1.632,.582,8.313,2.797,1.415,warm,'plaster')
  b.box(0,3.131,.612,8.341,.267,1.277,shade(clay,.753),'archBrick')
  loggia(b)
  if(!b.level)bedding(b,z-.004)
  vestibule(b)
  awning(b)
}

// Each projecting bay has clipped vertical corners, three glazed sides
// and a deep green sill. The lower windows remain beneath street level.
function bay(b,sign,l,r){
  const mid=sign*(l+r)*.5,w=r-l
  b.box(mid,1.54,.363,w-.101,8.729,.694,cream,'plaster')
  const z=1.102,d=.609
  const corners=[[mid-w*.5,d],[mid-w*.5+.649,z],[mid+w*.5-.649,z],[mid+w*.5,d]]
  for(let i=1;i<corners.length;i++){
    const [a,c]=corners[i-1],[x,v]=corners[i]
    const len=Math.hypot(x-a,v-c)
    b.at((a+x)*.5,0,(c+v)*.5,-Math.atan2(v-c,x-a),()=>{
      panel(b,-len*.5,len*.5,-2.831,5.947,0,cream,'plaster')
      for(let j=-1;j<=1;j++){
        if(j<0&&b.level)continue
        const h=j*3.031+.813
        sash(b,0,h,len-(i===2?.221:.113),1.709,0,i===2?3:1,55+i+sign)
      }
      b.box(0,5.857,.006,len+.027,.152,.177,green)
    })
  }
}

function street(b){
  const [x,z]=pemPoint(front,0)
  b.at(x,datum,z,yaw+Math.PI,()=>{
    for(const sign of [-1,1]){
      const end=sign>0?front:width-front
      const u=sign*(end+.956)*.5
      if(b.level===2)b.box(u,-1.011,-.126,end-.956,14.271,.237,cream,'plaster')
      else{
        b.box(u,-2.568,-.126,end-.956,11.171,.237,cream,'plaster')
        b.box(sign*(end+4.11)*.5,4.476,-.126,end-4.11,3.149,.237,cream,'plaster')
      }
      bay(b,sign,4.14,end-.064)
    }
    b.box(0,-2.828,-.184,width,.222,.42,warm,'plaster')
    b.box(0,4.493,-.174,2.046,3.083,.309,cream,'plaster')
    b.box(front-width*.5,5.927,.325,width+.129,.213,1.168,cream,'plaster')
    b.box(front-width*.5,6.068,.53,width+.154,.151,1.133,green)
    b.box(front-width*.5,6.173,1.144,width+.317,.099,.118,shade(green,.86))
    if(b.level<2)brickHead(b)
    else{
      b.box(0,1.621,.674,8.394,3.204,1.32,clay,'archBrick')
      for(const sign of [-1,1]){
        sash(b,2.51*sign,1.039,2.021,1.586,1.321)
        panel(b,sign*2.51-.865,sign*2.51+.865,3.545,4.889,.111,0x574d40)
      }
      b.box(0,3.521,.572,8.33,.427,1.554,cream)
      b.box(0,2.563,1.417,2.071,.445,2.694,slate)
    }
  })
}

// The lower service gate uses the same tread packet as residential
// steps. Five short risers meet the fall in the rear court.
function backDoor(b){
  const top=45.646,y=top-datum,edge=2.018,tread=.316,rise=.169
  b.box(0,y+1.132,.081,1.758,2.412,.203,warm,'plaster')
  b.box(0,y+2.323,.191,1.932,.131,.312,cream,'plaster')
  panel(b,-.709,.709,y,y+2.09,.203,green)
  for(const sign of [-1,1]){
    const x=sign*.345
    for(let k=-1;k<=1;k++){
      const u=x+k*.205
      glass(b,u,y+.966,.162,.928,.219,86)
      panel(b,u-.083,u+.083,y+.142,y+.817,.222,shade(green,.662))
    }
    b.box(x,y+.911,.224,.668,.073,.053,shade(green,1.16))
    b.box(sign*.064,y+.984,.253,.039,.176,.027,brass)
    const l=sign<0?3.061:3.649,u=sign*(l*.5+.861)
    b.box(u,y-.113,1.054,l,1.963,.139,warm,'plaster')
    b.box(u,y+.888,1.054,l+.052,.077,.218,cream,'plaster')
    b.box(u,y-.544,1.132,l,.681,.04,0x9b8c80,'aggregate')
    b.box(sign*.921,y-.478,1.589,.115,.96,1.059,0xaba391,'aggregate')
    if(!b.level){
      b.hit(u,1.054,l,.149)
      b.hit(sign*.921,1.589,.115,1.051)
    }
  }
  const steps=[]
  for(let i=0;i<5;i++){
    const start=edge-i*tread,end=i===4?.048:start-tread
    const h=y-(4-i)*rise
    b.box(0,h-.309,(start+end)*.5,1.719,.619,start-end+.001,0xb5ab99,'aggregate')
    b.box(0,h-.021,start,1.73,.049,.048,0x908b7e,'aggregate')
    steps.push(edge-end,datum+h)
  }
  const [x,z]=pemPoint(width*.5,length+edge)
  ;(b.gardenSteps??=[]).push({x,z,tx:-Math.sin(yaw),tz:-Math.cos(yaw),half:.859,steps})
}

function returns(b,f){
  for(const side of [0,width]){
    const x=side||.038
    const a=side?length:0,d=side?0:length
    f.face(cream,[x,42.812,a],[x,42.812,d],[x,eave,d],[x,eave,a],22)
    const [u,v]=pemPoint(x,length*.5)
    b.at(u,datum,v,yaw+(side?1:-1)*Math.PI*.5,()=>{
      if(!b.level)for(const t of [-8.644,-.15,8.413]){
        b.box(t,-.795,.105,.066,13.605,.071,0xb9b09c)
        for(let i=-1;i<=1;i++)b.box(t,3*i+.361,.132,.118,.049,.066,0x948979)
      }
      const w=[1.132,1.197,.633,1.379,1.174,.61,1.391]
      for(let i=-2;i<=1;i++)for(let j=0;j<w.length;j++){
        const offset=j*2.815-8.447
        if(i===-2&&(side?offset>1.2:offset< -1.2)||i===1&&(j===0||j===6))continue
        sash(b,offset,i*3.012+.846,w[j],i===-2?1.324:1.601,0,w[j]>.81?2:1,j+side*12)
      }
    })
  }
  f.face(cream,[0,42.794,length],[width,42.794,length],[width,eave,length],[0,eave,length],22)
  const [x,z]=pemPoint(width*.5,length)
  b.at(x,datum,z,yaw,()=>{
    for(const side of [-1,1]){
      b.box(side*5.31,.083,.102,.164,12.449,.203,warm,'plaster')
      if(!b.level)b.box(side*5.083,-.57,.303,.068,11.596,.076,0xb4a889)
      for(let i=-2;i<=1;i++){
        const y=i*3.018+.947
        if(i>=0)sash(b,side*6.613,y,2.225,1.469,.059,3,i+23)
        else{
          sash(b,side*6.505,y,1.161,1.325,0,2,i+21)
          sash(b,side*3.559,y+.383,.688,1.08,0,1,i+29)
          sash(b,side*2.12,y,1.243,1.406,0,2,i+37)
        }
      }
    }
    b.box(0,3.034,.446,8.819,5.769,1.106,cream,'plaster')
    b.box(0,.139,.595,.223,.322,.942,warm,'plaster')
    for(const x of [-2.161,2.161])for(const y of [1.054,3.947])
      sash(b,x,y,4.052,1.573,1.013,4,31)
    backDoor(b)
  })
  // The mature cabbage tree in the service court rises from behind
  // the retaining wall. Its base remains clear of the first carport.
  f.box(11.713,44.571,22.9985,1.242,.444,.561,0x8b8073,0x483b30)
  for(const u of [11.048,12.38])f.box(u,44.716,22.9985,.091,.375,.736,0x9a9184)
  for(const v of [22.673,23.324])f.box(11.713,44.724,v,1.419,.365,.089,0xa69b8c)
  if(!b.level)b.hit(...pemPoint(11.713,22.9985),1.418,.737,yaw)
}

function distant(f){
  // Window centres follow the walking model. The only repeated sheet
  // here is the side facing the narrow gap between the two buildings.
  const top=eave-.025,mid=width*.5
  for(const u of [0,width]){
    const a=u?length:0,d=u?0:length
    f.glass(cream,4,7,4,[u,45.043,a],[u,45.043,d],[u,top,d],[u,top,a])
    f.face(warm,[u,42.812,a],[u,42.812,d],[u,45.044,d],[u,45.044,a])
  }
  f.face(cream,[0,42.794,length],[width,42.794,length],[width,top,length],[0,top,length])
  f.face(cream,[width,45.878,0],[0,45.878,0],[0,top,0],[width,top,0])
  // Opaque backing behind each projecting aperture keeps the outline
  // intact as the skyline takes over, including the two upper sunrooms.
  function pane(x,y,w,h,z,material=cream){
    const d=z<0?-1:1,u=x-d*(w+.113)*.5,v=x+d*(w+.113)*.5
    const a=datum+y-.349*h,c=a+h*1.591
    f.glass(material,16,1,1,[u,a,z],[v,a,z],[v,c,z],[u,c,z])
  }
  f.box(mid,datum+.151,length+.424,8.819,5.769,1.143,cream)
  for(const side of [-1,1]){
    for(const y of [1.054,3.947])pane(mid+side*2.161,y,4.052,1.573,length+1.061)
    for(let i=-2;i<=1;i++){
      const y=i*3.018+.947
      if(i>=0)pane(mid+side*6.613,y,2.225,1.469,length+.124)
      else{
        pane(mid+side*6.505,y,1.161,1.325,length+.083)
        pane(mid+side*3.559,y+.383,.688,1.08,length+.089)
        pane(mid+side*2.12,y,1.243,1.406,length+.081)
      }
    }
    const end=side>0?width-front:front
    const x=front+side*(end+4.14)*.5,w=end-4.242
    f.box(x,datum-2.837,-.493,w,8.824,.985,cream)
    for(const y of [-2.218,.813,3.844])pane(x,y,w-.086,1.709,-1.063)
    pane(front+side*2.58,.984,2.119,1.692,-1.341,clay)
    pane(front+side*2.43,3.657,1.672,1.598,-.61)
  }
  f.box(mid,45.622,length+.173,1.566,2.14,.379,green)
  f.box(mid,44.376,length+1.018,1.775,1.119,1.685,0x867c6d)
  f.box(front,datum-.171,.113,8.372,3.181,2.499,clay)
  f.box(front,datum+3.027,.427,8.381,.776,2.747,cream)
  f.box(front,datum,-1.243,1.864,2.591,.223,0x332b29)
  f.box(front,datum+2.401,-1.484,2.201,.715,2.802,slate)
  f.box(front,datum-.195,-2.337,1.876,.224,4.787,0xa29b91)
}

// A kerbside stop spans a 4.9% grade. The long canopy, bottom rails
// and slim ribs follow the pavement while individual seats remain level.
function stop(b,north){
  const l=north?10.135:-9.093,r=north?17.25:4.033
  const count=north?6:11
  const span=(r-l)/count
  const rear=u=>(north?-3.14:-3.065)-(north?.0325:.0069)*(u-l)
  const edge=u=>rear(u)-(north?3.915:3.856)
  const height=u=>verge(u)+.132
  const H=north?2.689:2.665
  const iron=0x566364,pale=0xbfcabf
  b.at(1579.9,0,-160.1,yaw,()=>{
    for(let k=0;k<=count;k++){
      const x=l+k*span,y=height(x),z=rear(x)
      const inner=[x,y+H+.066,z],outer=[x,y+H,edge(x)]
      const stem=k===0||k===count||k%3===0
      if(stem){
        b.box(x,y+H*.5-.039,z-.207,.091,H+.128,.117,iron,'metal')
        b.box(x,y+.007,z-.207,.174,.091,.193,shadeIron)
        if(!b.level)b.hit(x,z-.207,.093,.121)
      }
      if(b.level<2){
        b.pipe(outer,inner,stem?.062:.027,shadeIron,'metal',stem?.062:.027,5)
        if(stem)b.pipe([x,y+H-.516,z-.208],[x,y+H-.069,z-2.149],.051,iron,'metal',.041,5)
      }
      if(k===count)continue
      const d=x+span,v=rear(d),h=height(d)
      b.face('screenGlass',0xdce8e1,inner,[d,h+H+.066,v],[d,h+H,edge(d)],outer)
      for(const [a,c,t] of [[z,v,.051],[edge(x),edge(d),0]])
        b.line(x,y+H+t,a,d,h+H+t,c,.137,.094,iron,'metal')
      if(b.level>1)continue
      for(const t of [.279,2.325])
        b.line(x,y+t,z-.218,d,h+t,v-.218,.053,.055,iron,'metal')
      b.face('screenGlass',0xe8eeec,[x+.011,y+.265,z-.215],[d-.011,h+.265,v-.215],
        [d-.011,h+2.344,v-.215],[x+.011,y+2.344,z-.215])
      if(b.level)continue
      b.box(x+.018,y+1.282,z-.211,.023,2.045,.023,pale)
      for(let j=0;j<8;j++){
        const u=x+(j+.5)*span/8
        b.box(u,height(u)+1.028,rear(u)-.234,.075,.041,.009,white)
      }
    }
    for(const start of north?[1,3]:[1,3,6,8]){
      const x=l+(start+1)*span,z=rear(x)-.638,y=height(x)
      for(const side of [-1,1]){
        const u=x+side*.812
        b.box(u,y+.156,z,.089,.63,.317,iron,'metal')
        b.box(u,y+.401,z,.074,.073,.644,iron,'metal')
      }
      if(b.level===2)b.box(x,y+.439,z,2.166,.063,.481,0x80583c)
      else{
        for(let i=-2;i<=2;i++)b.box(x,y+.469,z+i*.096,2.119,.062,.085,0x946344)
        for(const side of [-1,1])b.box(x+side*.812,y+.632,z+.191,.066,.422,.061,iron)
        for(const t of [.714,.824])b.box(x,y+t,z+.169,2.119,.089,.054,0x91684d)
      }
      if(!b.level)b.hit(x,z,2.146,.503)
    }
  })
}

export function pembridgeHouse(b,id){
  if(id===-433207789||id===-433207850){
    if(b.level!==3)stop(b,id===-433207850)
    return true
  }
  if(id!==pembridge&&id!==rearCanopy)return false
  const f=frame(b,[1579.9,-160.1,-yaw],0)
  carport(b,f,id===rearCanopy)
  if(id===pembridge){
    roof(b,f)
    if(f.far)distant(f)
    else{
      street(b)
      platforms(b,f)
      returns(b,f)
    }
  }
  return true
}

// The bridge rails are independent of the arched canopy. Keeping their
// plan separate preserves the public walk and the two wide bus shelters.
export function entranceDeck(b,segment){
  const {route}=segment
  if(route.id!==entranceLink)return false
  const [x,z]=pemPoint(front,0)
  b.at(x,datum,z,yaw,()=>{
    const top=.007
    b.box(0,top-.132,-1.891,1.844,.264,5.976,0xb6aea0,'aggregate')
    for(const side of [-1,1]){
      const x=side*.877
      b.box(x,-.041,-1.613,.082,.082,3.317,green,'metal')
      for(const y of [.136,.979])b.box(x,y,-1.615,.039,.039,3.31,lightIron,'metal')
      for(const v of [-3.214,-1.642,-.051]){
        b.box(x,.532,v,.061,1.069,.061,shadeIron,'metal')
        b.box(x,1.075,v,.087,.047,.087,lightIron,'metal')
      }
      if(!b.level)for(let i=0;i<17;i++){
        const v=-3.147+i*.184
        b.pipe([x,.025,v],[x,1.106,v],.01,lightIron,'metal',.01,5)
        b.pipe([x,1.087,v],[x,1.167,v],.029,lightIron,'metal',.003,6)
        if(i%3!==1)continue
        for(const dir of [-1,1]){
          let last
          for(let k=0;k<=7;k++){
            const a=(k/7)*Math.PI*1.61
            const r=.044-.036*(k/7)
            const p=[x,1.019+Math.sin(a)*r,v+dir*(.044-Math.cos(a)*r)]
            if(last)b.pipe(last,p,.009,lightIron,'metal',.009,4)
            last=p
          }
        }
      }
    }
    // One inward-opening leaf sits against the side return. The other
    // stays folded, leaving the central walking corridor unobstructed.
    if(!b.level)b.at(-.806,.066,-3.124,-1.502,()=>{
      const w=.824
      for(const y of [.044,.822])b.box(w*.5,y,0,w,.024,.019,lightIron,'metal')
      for(let j=0;j<=8;j++){
        const x=j*w/8
        b.pipe([x,.031,0],[x,.864,0],j===8?.015:.009,lightIron,'metal',.01,5)
        if(j%2)continue
        b.pipe([x,.848,0],[x,.93,0],.025,lightIron,'metal',.003,6)
      }
      for(const k of [-1,1])for(let j=0;j<8;j++){
        const p=a=>[w*.5+k*(.051-.051*Math.cos(a)),.422+.106*Math.sin(a),0]
        b.pipe(p(j*.679),p((j+1)*.679),.008,lightIron,'metal',.009,4)
      }
      b.hit(w*.5,0,w,.023)
    })
  })
  return true
}

function platforms(b,f){
  const rim=verge
  for(const [lo,hi,start,end,h] of pemPlanters){
    const x=(lo+hi)*.5,v=(start+end)*.5,w=hi-lo,d=end-start
    f.box(x,h-2.079,v,w-.102,1.634,d-.102,0x827d6e)
    f.box(x,h-.448,v,w+.088,.427,d+.087,0x2a5b52,0x36675c)
    for(const u of [lo-.029,hi+.029])f.box(u,h-.071,v,.063,.123,d+.128,0x386c5c)
    for(const t of [start-.029,end+.029])f.box(x,h-.072,t,w+.128,.127,.063,0x356457)
    f.face(0x423327,[lo,h,end],[hi,h,end],[hi,h,start],[lo,h,start])
  }
  for(const [a,c] of [[-9.173,front-.923],[front+.923,17.421]]){
    const n=Math.ceil((c-a)/1.535),w=(c-a)/n
    for(let i=0;i<n;i++){
      const l=a+w*i,r=l+w
      const h=rim(l)+.132,y=rim(r)+.132
      f.face(0x827f75,[l,h-2.36,-2.934],[r,y-2.36,-2.934],[r,y,-2.934],[l,h,-2.934],22)
      f.face(0xaca79c,[l,h,-2.934],[r,y,-2.934],[r,y,-3.683],[l,h,-3.683])
      f.line([l,h-.051,-2.91],[r,y-.051,-2.91],.128,green,.133)
      if(f.coarse)continue
      for(const u of [l,r])f.line([u,rim(u)+.129,-3.023],[u,rim(u)+1.164,-3.023],.039,green)
      for(const t of [.249,1.013])f.line([l,h+t,-3.023],[r,y+t,-3.023],.031,green)
      if(!b.level)for(let k=1;k<9;k++){
        const u=l+w*k/9,v=rim(u)
        f.line([u,v+.213,-3.023],[u,v+1.219,-3.023],.015,green)
      }
      if(!b.level){
        const [x,z]=pemPoint((l+r)*.5,-3.023)
        b.hit(x,z,w,.041,yaw)
      }
    }
  }
}
