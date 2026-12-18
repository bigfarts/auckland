// Curtain wall, Gothic chancel and open colonnade, 1 St Stephens Avenue.
// Main dimensions from the survey. Exterior references are listed in
// architecture-cathedral-shell.js and holy-trinity.org.nz/bishopselwynchapel.
import {naveProfile} from './architecture-cathedral-shell.js'
import {warm,cool,stone,ash,dark,lead,front,west,east,face,grade,trim,threshold,
  gothic,highGlass,infill,forecourt} from './architecture-church-parts.js'
import {line,joinery,field} from './architecture-shop-parts.js'

const tau=Math.PI*2
const black=0x262b2b,zinc=0x454b4a,light=0xdddcd2,brick=0xa05c42,oak=0xc39866
const celadon=0x587066,copper=0x688174
const naveCentre=18.232
const profile=naveProfile.map(([u,h])=>[naveCentre-u,h]).reverse()
function riseAt(x){
  let [a,y]=profile[0]
  for(let j=1;j<profile.length;j++){
    const [c,t]=profile[j]
    if(x<=c)return y+(t-y)*(x-a)/(c-a)
    a=c;y=t
  }
  return y
}
function roofLine(b,x,z,w,y,top,col){
  for(const s of [-1,1])b.line(x+s*w*.5,y,z,x,top,z,.214,.268,col)
}
function vestibule(b,x,floor){
  const wall=floor+2.928,ridge=wall+1.963,d=2.217,w=3.331
  b.box(x,(wall+floor)*.5,d*.5,w,wall-floor,d,light,'batten',.655)
  b.face('paint',light,[x-w*.5,wall,d],[x+w*.5,wall,d],[x,ridge,d])
  for(const s of [-1,1]){
    const e=x+s*w*.55,h=wall-.188
    const a=s>0?[x,ridge,0]:[e,h,0],c=s>0?[e,h,0]:[x,ridge,0]
    b.face('roof',zinc,a,[a[0],a[1],d+.113],[c[0],c[1],d+.113],c)
  }
  roofLine(b,x,d+.095,w*1.084,wall-.138,ridge,light)
  const y=floor+2.724
  b.face('paint',dark,[x-1.208,y,d+.021],[x+1.208,y,d+.021],[x,ridge-.642,d+.021])
  b.box(x,floor+1.352,d+.047,2.414,2.731,.119,black)
  for(const s of [-1,1]){
    const u=x+s*.573
    b.box(u,floor+1.337,d+.127,1.114,2.613,.076,0xb2a284)
    highGlass(b,u-.417,u+.417,floor+.546,y-.277,y-.277,d+.179,0x292d2a)
    if(!b.level){
      b.box(u,floor+1.344,d+.216,.907,.081,.117,0xb6a688)
      b.box(u,floor+.169,d+.192,1.062,.285,.059,0x92856f)
      const v=x+s*.109
      b.pipe([v,floor+.866,d+.289],[v,floor+1.426,d+.289],.024,ash,'metal',.024,6)
    }
  }
  threshold(b,x,floor,w,d+.073)
  b.hit(x,d*.5,w,d)
}
function portal(b){
  const y=Math.max(1.82,grade(b,0,.569)+.235),transom=y+4.044
  const spacing=1.547
  const pier=x=>Math.abs(x)<6.201&&Math.abs(x)>2.957&&Math.abs(Math.round(x/(2*spacing))*2*spacing-x)<.012
  // Keep every upper lite in the same plane, including over the entry
  // gables, then set mullions in front of it and fins on the two shoulders.
  for(let i=1;i<profile.length;i++){
    const [l,h]=profile[i-1],[r,t]=profile[i]
    const glass=l>=-8.102&&r<=8.102
    if(glass)highGlass(b,l,r,y-.173,h-.272,t-.272,.054)
    else{
      const stop=Math.max(l,Math.min(r,l<0?-9.137:9.137))
      const u=riseAt(stop)
      if(l<stop){
        if(l<0)infill(b,l,stop,y-.936,h-.256,u-.256,.043,0xaaa297,'batten')
        else highGlass(b,l,stop,y-.173,h-.272,u-.272,.054)
      }
      if(r>stop){
        if(l<0)highGlass(b,stop,r,y-.173,u-.272,t-.272,.054)
        else infill(b,stop,r,y-.936,u-.256,t-.256,.043,0xaaa297,'batten')
      }
    }
    b.line(l,h-.277,.117,r,t-.277,.117,.131,.252,zinc)
    if(b.level===0){
      const n=Math.ceil((r-l)/.326)
      for(let j=1;j<n;j++){
        const q=j/n,x=l+(r-l)*q,y=h+(t-h)*q-.272
        b.line(x,y,.058,x,y,2.396,.029,.031,0x907455)
      }
    }
  }
  for(let i=-6;i<=6;i++){
    const x=spacing*i,top=riseAt(x)-.25
    const w=pier(x)?.269:i%2?.077:.127
    trim(b,x,(top+y)*.5,w,top-y,pier(x)?.456:.211,pier(x)?light:black)
  }
  for(let j=0;j<=5;j++){
    const h=transom+j*2.387
    for(let i=-6;i<6;i++){
      const l=spacing*i,r=l+spacing
      const a=riseAt(l)-.318,c=riseAt(r)-.318
      if(h>Math.max(a,c))continue
      const left=h<=a?l:l+spacing*(h-a)/(c-a)
      const right=h<=c?r:l+spacing*(a-h)/(a-c)
      if(right-left>.044)trim(b,(left+right)*.5,h,right-left,.094,.161,black)
    }
  }
  for(let j=-1;j<=1;j++){
    const x=2*spacing*j
    for(let k=-1;k<=1;k++){
      const u=x+.83*k
      highGlass(b,u-.358,u+.358,y+.083,transom-.265,transom-.265,.153,0x171d1c)
      if(b.level<2)b.box(u+.383,(y+transom)*.5,.236,.067,transom-y,.126,lead)
    }
    b.box(x,y+2.518,.217,2.559,.083,.141,ash)
    for(const s of [-1,1])b.box(x+s*1.342,(y+transom)*.5,.188,.22,transom-y,.333,light)
  }
  b.box(0,transom,.137,12.374,.661,.394,light)
  if(b.level<2){
    b.label('HOLY TRINITY',-1.625,transom,.341,2.704,.39,black,light,'shop')
    b.label('CATHEDRAL',1.611,transom,.341,2.463,.39,black,light,'shop')
  }
  for(const s of [-1,1]){
    vestibule(b,s*8.034,y)
    for(let i=0;i<5;i++){
      const x=s*(10.124+1.85*i),top=riseAt(x)-.25
      const h=top-y
      trim(b,x,(top+y)*.5,.124,h,.256,light)
    }
  }
}
function gallery(b){
  const roof=5.177
  b.box(29.638,roof-.093,17.457,1.661,.215,30.382,0xb0a997)
  for(let j=0;j<9;j++){
    const z=2.673+3.693*j
    const y=grade(b,29.078,z)
    b.box(29.078,(y+roof)*.5,z,.439,roof-y+.167,.421,light,'paint',.612)
    b.box(29.078,y+.172,z,.484,.395,.494,cool)
    b.box(29.721,roof-.153,z,1.435,.257,.227,light)
    b.hit(29.078,z,.437,.422)
  }
  face(b,30.415,17.459,west,()=>{
    for(let j=-4;j<=4;j++){
      const x=j*3.348
      field(b,x-1.306,x+1.306,.358,4.952,.019,dark)
      highGlass(b,x-1.215,x+1.215,1.674,4.863,4.863,.033,0x1d2627)
      trim(b,x,3.267,.091,3.568,.161,dark)
      trim(b,x,4.278,2.482,.083,.155,dark)
    }
  })
  face(b,32.318,.03,front,()=>{
    b.box(0,3.153,.036,3.626,3.953,.082,light)
    highGlass(b,-1.26,1.26,.853,4.734,4.734,.129)
    trim(b,0,2.943,.135,3.692,.258,black)
    b.box(0,4.533,.183,2.63,.354,.217,black)
    if(b.level<2)b.label('CATHEDRAL',0,4.533,.303,2.115,.278,warm,black,'shop')
  })
  face(b,41.973,20.053,east,()=>{
    field(b,-17.893,17.893,-4.42,1.347,.032,0x907e69,'archBrick')
    for(let i=-5;i<=5;i++){
      const x=i*3.144
      joinery(b,x,3.396,.037,2.319,1.946,light,3)
      if(Math.abs(x)>13||i>1)continue
      joinery(b,x,-.516,.053,1.94,1.916,light)
    }
  })
}
function naveSides(b){
  for(const s of [-1,1]){
    const u=s===-1?-.089:36.61
    face(b,u,62.496,s===-1?west:east,()=>{
      const d=22.101
      trim(b,0,5.521,2*d,.179,.287,zinc)
      for(let j=-5;j<=5;j++){
        const x=4.071*j
        const ground=grade(b,x,.532)
        const h=6.758+.572*(1-Math.abs(j)*.196)
        b.box(x,(ground+h)*.5,.017,.422,h-ground+.174,.496,light,'paint',.532)
        b.box(x,h,.019,.492,.206,.55,zinc)
        if(!b.level){
          b.pipe([x+.227,ground,.223],[x+.227,5.691,.223],.066,lead,'metal',.066,6)
          trim(b,x+.271,5.43,.027,2.176,.153,ash)
        }
        if(j<5)highGlass(b,x+.311,x+3.771,4.251,5.43,5.43,.029,0x1a3037)
      }
    })
  }
}

function rose(b,x,y,z,r){
  // The wheel and the arch are stone tracery in front of the east window.
  const n=b.level===2?24:48
  const point=(q,a,offset=.0)=>[x+q*Math.cos(a),y+q*Math.sin(a),z+offset]
  const disc=(q,col,offset,mat='paint')=>{
    for(let j=0;j<n;j++){
      const a=tau*j/n,c=tau*(j+1)/n
      b.face(mat,col,[x,y,z+offset],point(q,a,offset),point(q,c,offset))
    }
  }
  disc(r+.281,0x654235,0)
  disc(r+.132,stone,.051)
  disc(r,0x3e4a53,.074,'cathedralGlass')
  const band=(q,a,d,l,w,col)=>{
    b.face('paint',col,point(q,a,l),point(q+w,a,l),point(q+w,d,l),point(q,d,l))
  }
  for(let j=0;j<n;j++){
    const a=j*tau/n,d=(j+1)*tau/n
    band(r*.548,a,d,.147,.119,warm)
    band(r-.124,a,d,.143,.121,cool)
    if(b.level<2)band(r+.133,a,d,.079,.052,cool)
    if(j%(n/8)===0){
      b.line(...point(r*.562,a,.154),...point(r*.897,a+.163,.154),.119,.071,cool)
      b.line(...point(r*.562,a,.154),...point(r*.897,a-.163,.154),.119,.071,cool)
    }
  }
  if(!b.level)for(let j=0;j<18;j++){
    const a=j*tau/18,d=(j+1)*tau/18
    band(.572,a,d,.176,.079,warm)
    b.line(...point(.61,a,.158),...point(r*.549,a,.158),.036,.026,black)
  }
}
function chancelWall(b,w,h,lancets,base){
  const step=w/lancets
  trim(b,0,h-.486,w,.129,.216,copper)
  trim(b,0,base-.226,w,.236,.259,0x996345)
  for(let j=0;j<=lancets;j++){
    const u=w*(j/lancets-.5)
    b.box(u,(base+h)*.5,.111,.452,h-base,.422,brick,'archBrick',.748)
    if(j===lancets)continue
    const x=u+step*.5
    gothic(b,x,base+.113,.049,Math.min(2.466,.59*step),h-base-2.053,2,stone)
    if(b.level===2)continue
    trim(b,x,h-1.248,Math.min(2.055,.49*step),.276,.127,0x794736)
    b.box(u,h-.473,.214,.538,.383,.621,celadon)
  }
}
function chancel(b){
  face(b,17.811,118.925,0,()=>{
    rose(b,0,15.711,.088,3.051)
    for(const s of [-1,1]){
      for(const u of [4.887,6.504]){
        b.box(u*s,12.391,.087,.655,22.622,.751,brick,'archBrick',.682)
        b.box(u*s,23.772,.079,.736,.166,.827,copper)
      }
      b.line(0,25.902,.059,s*6.871,22.732,.059,.191,.241,copper)
    }
    for(let j=-9;j<=9;j++){
      const x=j*.479
      trim(b,x,21.473,.296,.538,.136,dark)
      if(b.level===0)trim(b,x,21.473,.048,.521,.159,ash)
    }
    b.box(0,22.042,.048,10.394,.426,.326,0x955b42,'archBrick')
  })
  face(b,11.057,106.823,west,()=>chancelWall(b,24.023,22.691,5,9.472))
  face(b,24.564,106.821,east,()=>chancelWall(b,24.027,22.731,5,9.482))
  for(const [u,angle] of [[2.648,west],[34.267,east]]){
    face(b,u,89.717,angle,()=>{
      chancelWall(b,10.143,19.612,3,7.237)
      for(const s of [-1,1])gothic(b,s*2.774,2.271,.028,1.416,3.672,1,stone)
    })
  }
  face(b,29.481,108.691,0,()=>chancelWall(b,9.739,9.284,3,3.048))
  face(b,41.837,101.597,east,()=>{
    for(const x of [-4.268,-1.408,1.449,4.304])joinery(b,x,4.367,.064,1.973,1.734,stone)
    trim(b,0,6.602,12.143,.222,.247,celadon)
  })
  for(const u of [6.853,29.428]){
    const w=u<10?8.403:9.689
    face(b,u,94.786,0,()=>chancelWall(b,w,19.793,2,9.627))
  }
}
function fountain(b){
  // Represent the footprint and falling water without reproducing the
  // artwork. A stepped basin follows the low return centred on the west.
  const x=.198,z=23.927,y=grade(b,x,z)+.173
  b.at(x,y,z,1.383,()=>{
    b.box(0,.063,0,6.443,.137,2.924,stone)
    b.box(0,.189,0,5.934,.121,2.494,0x4a6a6b,'metal')
    for(const s of [-1,1]){
      b.box(0,.191,s*1.275,6.132,.137,.126,lead)
      b.box(s*3.032,.191,0,.127,.151,2.611,lead)
    }
    for(let j=0;j<7;j++){
      const x=(j-3)*.744,h=3.11-.284*(3-j)**2
      b.box(x,h*.5+.181,-.167,.747,h,.542,j%3?0x556a5d:0x718475,'rock',.622)
      b.box(x,h+.187,-.067,.728,.037,.941,copper,'metal')
      if(b.level===2)continue
      b.box(x,h*.5+.163,.379,.673,h,.051,light,'screenGlass')
      if(!b.level)for(let k=0;k<16;k++){
        const u=x+(.067+.046*k-.379)
        const top=h-.549*(.183+.39*Math.sin(j*94+k)**2)
        const base=.261+(.174+.294*Math.sin(j*77+k)**2)*.389
        if(top>base)line(b,u,(top+base)*.5,.441,.012,top-base,k%3?0x8d998e:0xc8cdc3)
      }
    }
    b.hit(0,0,6.193,2.544)
  })
}
export function holyTrinity(b){
  face(b,naveCentre,40.367,front,()=>portal(b))
  gallery(b)
  naveSides(b)
  chancel(b)
  forecourt(b,-3.733,.599,30.43,40.512,0xc3b9a6,1.879)
  fountain(b)
}

function chairRows(b){
  const oak=0xae8d64
  for(let j=0;j<9;j++){
    const x=-4.098+1.021*j
    for(const s of [-1,1]){
      if(b.level===1){
        b.box(x,.983,s*2.341,.491,.486,3.198,oak,'paint',.351)
        continue
      }
      for(let k=0;k<6;k++){
        const z=s*(.943+k*.562)
        b.box(x,.871,z,.425,.058,.478,oak)
        b.box(x+.231,1.103,z,.059,.416,.472,oak)
        for(const sign of [-1,1])b.box(x+.012,.615,z+sign*.196,.366,.447,.027,0x927356,'paint',.497)
      }
    }
  }
}
export function selwynChapel(b,base){
  b.at(2993.17,base,434.839,-.0014,()=>{
    const brass=0xb98e4c
    b.box(0,-.924,0,19.723,2.719,14.332,0x767776,'rock',.436)
    b.box(0,.341,0,19.779,.137,14.48,0xc1b7a8)
    b.box(0,6.178,0,19.757,.151,14.393,zinc)
    b.box(0,3.162,-5.398,15.427,5.697,.338,0xadaba4)
    for(const sign of [-1,1])b.box(sign*5.143,3.151,-5.121,.698,5.629,.513,black)
    const depth=x=>5.928-.0096*x*x
    const n=b.level===2?8:22
    for(let j=0;j<n;j++){
      const x=19.742*(j/n-.5),right=x+19.742/n
      const low=depth(x),high=depth(right)
      b.face('metal',brass,[x,low,-7.193],[right,high,-7.193],[right,high,7.193],[x,low,7.193])
      for(const sign of [-1,1]){
        const z=sign*7.194
        const a=[x,low,z],c=[right,high,z],d=[right,6.143,z],e=[x,6.143,z]
        if(sign>0)b.face('metal',brass,a,c,d,e)
        else b.face('metal',brass,c,a,e,d)
      }
      if(b.level<2)for(const v of [-4.488,4.733])
        b.line(x,low-.045,v,right,high-.045,v,.092,.124,black)
    }
    for(const s of [-1,1]){
      b.box(s*9.862,5.527,0,.057,1.209,14.385,brass,'metal')
      const x=s*7.339,h=depth(x)
      b.face('screenGlass',warm,[x,.381,-5.336],[x,.381,4.726],[x,h,4.726],[x,h,-5.336])
      for(let i=0;i<=5;i++){
        const z=-5.334+i*2.013
        b.box(x,(h+.396)*.5,z,.084,h-.396,.119,i%5?zinc:black)
      }
    }
    const z=4.731
    for(let j=0;j<8;j++){
      const l=14.679*(j/8-.5),r=l+14.679/8
      const a=depth(l),c=depth(r)
      b.face('screenGlass',light,[l,.402,z],[r,.402,z],[r,c,z],[l,a,z])
      b.box(l,(a+.412)*.5,z,.043,a-.416,.062,zinc)
      if(!b.level)b.line(l,a,z,r,c,z,.164,.156,black)
    }
    if(b.level<2)chairRows(b)
    for(let i=0;i<7;i++){
      const y=.426-.147*i
      b.box(0,y-.342,7.412+i*.288,14.793,.684,.316,0x72716c,'rock',.633)
    }
    b.hit(0,8.224,14.811,1.931)
  })
}
export function chapterHall(b,base){
  b.at(2982.5,base,407.5,0,()=>{
    b.box(0,3.161,0,6.199,8.194,10.2,brick,'archBrick',.607)
    b.box(0,7.329,0,6.373,.151,10.343,0x69675e)
    for(const [u,v,yaw,w] of [[-3.099,0,west,10.19],[0,5.099,0,6.188]]){
      face(b,u,v,yaw,()=>{
        const n=Math.round(w/3.053)
        for(let i=0;i<n;i++){
          const x=w*((i+.5)/n-.5)
          joinery(b,x,2.242,.052,2.238,1.648,light,3,.14)
          field(b,x-.298,x+.298,5.391,5.973,.069,black)
          if(b.level<2)for(let j=1;j<7;j++)trim(b,x,5.39+j*.082,.61,.032,.103,zinc)
        }
      })
    }
  })
}
