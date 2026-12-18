// Exterior survey of the two approaches to the Porters Avenue overbridge.
// North of the line the five-storey store is the building with two roof
// heights. The smaller orange-trimmed block on the far side is a clinic.
// All floor and roof coordinates follow the measured survey rings.
import {shade} from '../mesh.js'
import {edges,corners,roof,fascia} from './roofs.js'
import {frame} from './architecture-frame.js'
import {retailWalk} from './architecture-walk.js'
import {bead} from './architecture-panelling.js'
import {line,field,pane} from './architecture-shop-parts.js'
import {upperFloors} from './architecture-towerlines.js'

const cream=0xe9e7e0,white=0xf3f2f0,silver=0xb5b9b8
const lead=0x484c50,seal=0x202831,sky=0x4c687c
const citrus=0xdc501f,cobalt=0x153969
const primed=0xdddeda,steel=0x9b9e9f
const lightBlue=0x7a8fa7,midBlue=0x6a839c

function patch(f,l,r,a,c,z,col,mode=18){
  if(c>a&&r>l)f.face(col,[l,a,z],[r,a,z],[r,c,z],[l,c,z],mode)
}

function grade(b,e,base){
  if(b.level===3)return -4.61
  let bottom=-.621
  const n=Math.max(1,Math.round(e.w/6))
  for(let k=0;k<=n;k++){
    const v=k*e.w/n
    bottom=Math.min(bottom,b.ground(e.x+v*e.nz,e.z-v*e.nx)-base-.593)
  }
  return bottom
}

function joint(b,l,r,a,c,dx,dy,col){
  if(!b.level)for(let x=l+dx;x<r-.156;x+=dx)field(b,x-.014,x+.014,a,c,.024,col)
  for(let y=a+dy;y<c-.083;y+=dy)field(b,l,r,y-.018,y+.018,.033,col)
}

function steelWall(b,w,y,h,detail){
  if(h<=y+.375)return
  for(let v=y+.506;v<h;v+=2.391){
    const t=Math.min(v+.195,h-.013)
    if(t<v+.018)continue
    field(b,.105,w-.157,v,t,.029,steel)
    if(detail){
      field(b,.08,w-.111,t-.023,t+.017,.044,primed)
      for(let k=.33;k<w-.164;k+=.091)field(b,k-.013,k+.013,v,t,.051,0x71787b)
    }
  }
  for(let k=.187;k<w-.04;k+=detail?.135:.151)field(b,k-.009,k+.009,y,h,.03,0x999c9c)
}

function lock(b,x,y,d){
  const levels=b.level===0?22:16
  const point=(r,q)=>[x+r*Math.cos(q),y+.31+r*Math.sin(q),d]
  for(let j=0;j<levels;j++){
    const a=j*Math.PI/levels,c=(j+1)*Math.PI/levels
    b.face('paint',white,point(1.59,a),point(1.59,c),point(1.314,c),point(1.314,a))
  }
  for(const side of [-1,1])line(b,x+side*1.451,y+.146,d,.276,.341,white)
  b.face('paint',white,[x-1.691,y-2.143,d],[x+1.691,y-2.143,d],[x+1.572,y+.091,d],[x-1.572,y+.091,d])
  line(b,x,y-1.12,d+.022,.178,.67,citrus)
  b.pipe([x,y-.754,d+.003],[x,y-.754,d+.027],.23,citrus,'paint',.23,10)
}

function storeLegend(b,m,x,h){
  const name=m.r[9]?.trim()
  if(!name||b.level>=2)return
  const pivot=name.indexOf(' ')
  if(pivot<1)return
  const w=8.08
  b.box(x,h-1.576,.063,w+.082,2.362,.094,cobalt)
  line(b,x,h-2.135,.121,w-.028,1.124,0xcf6023)
  b.label(name.slice(0,pivot),x,h-1.024,.135,w-.231,1.137,white,cobalt,'shop')
  b.label(name.slice(pivot+1),x,h-2.129,.135,w-.212,1.141,white,0xcd6023,'shop')
  lock(b,x,h-5.083,.089)
}

function loading(b,m,w,top,base,e){
  const x=w*.756
  const y=b.ground(e.x+x*e.nz,e.z-x*e.nx)-base+.071
  const width=w*.416,l=x-width*.5,r=x+width*.5
  field(b,l-.132,r+.132,y-.056,3.886,.034,seal)
  field(b,l+.053,r-.057,y,3.752,.046,0x757e82)
  if(!b.level)for(let v=y+.082;v<3.675;v+=.093){
    field(b,l+.047,r-.061,v,v+.015,.062,lead)
    field(b,l+.048,r-.062,v+.016,v+.026,.063,steel)
  }
  for(const u of [l,r]){
    b.box(u,(3.876+y)*.5,.092,.226,3.91-y,.183,cobalt)
    b.box(u,1.63+y,.193,.083,1.127,.043,0xe8c64a)
  }
  b.box(x,y+.008,.131,width+.22,.126,.262,steel)
  b.box(x,3.997,.183,width+.663,.417,.418,cobalt)
  if(b.level<2){
    const name=m.r[9]?.trim()
    if(name)b.label(name,x,4.018,.402,6.781,.387,white,cobalt,'shop')
    b.box(l-.086,2.412,.172,.236,.272,.087,0xa83b2f)
    line(b,l-.084,2.443,.221,.138,.043,white)
  }
  field(b,0,w*.422,4.627,top,.013,primed)
  steelWall(b,w*.419,4.649,top,!b.level)
}

function store(b,m,ring,lines,base,h,upper){
  const start=upper?upper.start:0
  const end=upper?upper.h:h
  const sheet=upper?upper.ring:ring,walls=upper?upper.walls:lines
  for(const [i,e] of walls.entries()){
    const f=frame(b,[e.x,e.z,-e.yaw],base)
    const low=upper?start-.036:grade(b,e,base)
    const w=e.w
    const porters=e.nx>.792&&w>20
    const rail=e.nz>.769&&w>30
    const short=upper?false:i<4
    const skin=short?0xc2c5c7:citrus
    const cap=upper?end:short?end:null
    if(!upper){
      patch(f,0,w,low,3.273,0,short?lead:cobalt)
      patch(f,0,w,3.273,end,0,skin,22)
    }else patch(f,0,w,low,end,0,skin,22)
    if(porters){
      if(upper)patch(f,0,w*.426,low,end,.022,primed)
      if(!upper&&f.coarse)patch(f,.511*w,.968*w,.145,3.758,.048,steel)
    }
    if(cap&&b.level<3)f.box(w*.5,cap-.114,0,w+.106,.147,.196,shade(skin,.885))
    if(f.coarse)continue
    b.at(e.x,base,e.z,e.yaw,()=>{
      if(porters){
        if(upper){
          joint(b,w*.427,w,low,end,2.104,2.537,0x973e22)
          steelWall(b,w*.422,low,end,!b.level)
          storeLegend(b,m,w*.726,end)
        }else loading(b,m,w,end,base,e)
      }else if(rail||!short){
        joint(b,0,w,Math.max(low,3.279),end,3.392,2.594,0xae3e1d)
        if(!upper&&rail){
          line(b,w*.5,3.211,.037,w,.114,shade(cobalt,.761))
          for(let x=1.119;x<w;x+=8.273){
            b.box(x,1.691,.081,.134,3.501,.163,cobalt)
            line(b,x,2.656,.173,.134,.062,steel)
          }
        }
      }else{
        const n=Math.round(w/5.41)
        for(let k=0;k<n;k++){
          const u=w*(k+.5)/n
          field(b,u-1.835,u+1.835,3.881,5.393,.033,lead)
          pane(b,u,4.636,.051,3.477,1.373,sky)
          for(let i=-1;i<=1;i++)line(b,u+i*.878,4.626,.063,.042,1.448,primed)
        }
      }
      if(w>3.06){
        b.box(.049,(low+end)*.5,.025,.114,end-low,.095,shade(skin,.889))
        if(!upper&&!short&&!b.level)line(b,.051,1.601,.088,.162,3.171,cobalt)
      }
    })
  }
  const prior=b.mode
  if(b.level===3)b.mode=19
  roof(b,sheet,[],walls,base+end,base+end,0,0xcac9c3,b.level<2)
  if(b.level===3)b.mode=prior
}

function window(b,x,a,w,h,count,metal=seal,tint=sky,transom=null,deep=false){
  const l=x-w*.5,r=x+w*.5,c=a+h
  line(b,x,(a+c)*.5,.041,w+.146,h+.142,0x444b4c)
  line(b,x,(a+c)*.5,.063,w+.061,h+.073,metal)
  pane(b,x,(a+c)*.5,.082,w-.069,h-.082,tint)
  for(let i=1;i<count;i++){
    const u=l+i*w/count
    if(!b.level&&deep)bead(b,u-.033,u+.032,a,c,.061,.189,metal)
    else line(b,u,(a+c)*.5,.102,.066,h,metal)
  }
  if(transom!==null)line(b,x,a+h*transom,.106,w,.067,metal)
  if(!b.level&&deep){
    for(const u of [l-.043,r+.043])bead(b,u-.034,u+.034,a-.023,c+.064,.007,.173,primed)
    bead(b,l-.092,r+.093,a-.112,a-.017,.012,.214,primed)
    bead(b,l-.098,r+.098,c+.062,c+.104,.019,.163,white)
  }
}

function clinicLegend(b,m,x,y,z,w){
  const name=m.r[9]
  if(!name||b.level)return
  const col=0x363753,h=w*.487
  b.box(x,y,z,w,h,.09,col)
  const q=name.lastIndexOf(' ')
  if(q<2)return
  b.label(name.slice(0,q),x,y+h*.055,z+.054,w*.826,h*.36,white,col,'shop')
  b.label(name.slice(q+1),x,y-h*.239,z+.054,w*.753,h*.325,white,col,'shop')
  for(let i=0;i<5;i++){
    const height=[.061,.102,.181,.092,.047][i]*w*.341
    line(b,x+(i-2)*w*.013,y+h*.318+height*.5,z+.053,w*.009,height,white)
  }
}

function portico(b,m,f){
  // Face the long side of the clinic towards Wynyard Road. The real site
  // falls by almost two metres between the small back door and Haultain.
  const rust=0xd97340,light=0xeb895a,end=0xba5a32
  f.box(13.32,7.236,.181,15.91,1.004,.759,rust,light,true)
  for(const [u,start] of [[6.042,.137],[20.603,-.533]]){
    f.box(u,start,.183,1.308,7.241-start,.726,rust,rust)
    patch(f,u-.639,u+.636,start,7.216,.549,end)
    patch(f,u-.621,u+.621,start,7.217,.553,rust)
  }
  patch(f,6.774,19.861,6.969,7.234,.208,0x8e8e83)
  if(f.coarse){
    for(const [l,r,a,c,n] of [[.68,5.64,1,11.021,2],[10.93,24.92,8.403,11.051,6],[11.279,19.926,.516,7.011,4]])
      f.glass(0x547083,0,n,a>8?1:a>0?2:3,[l,a,.129],[r,a,.129],[r,c,.129],[l,c,.129])
    return
  }
  const rail=0x90999e
  // Two staggered banks of deep-set sash and fixed lights. The corner
  // above the delivery bay has the crossed stainless-steel grille.
  for(let i=0;i<2;i++){
    const x=2.04+2.205*i
    window(b,x,8.519,1.862,2.145,1,lead,sky,null,true)
    window(b,x,4.548,1.795,2.347,1,lead,0x5a747c,null,true)
    if(!b.level){
      for(const sign of [-1,1]){
        const pos=t=>[x+.852*sign*Math.sin(t),9.582+.969*Math.cos(t),.162]
        for(let k=0;k<10;k++)b.pipe(pos(k*Math.PI/10),pos((k+1)*Math.PI/10),.022,silver,'metal',.022,5,false)
        b.line(x-.784,9.582-.757*sign,.198,x+.77,9.582+.754*sign,.198,.032,.029,white)
      }
      b.line(x,8.62,.196,x,10.596,.196,.034,.033,white)
    }
  }
  for(let j=0;j<6;j++)window(b,12.206+j*2.262,8.466,1.957,2.293,1,lead,
    [0x516774,0x61767f,0x6c828b][j%3],null,true)
  window(b,15.65,4.35,8.358,2.497,5,seal,0x526c70,null,true)
  window(b,22.967,4.327,2.98,2.48,2,lead,sky)
  window(b,2.975,1.273,4.012,2.448,4,lead,sky)
  window(b,12.827,.647,2.927,2.81,2,lead,sky)
  window(b,17.024,.149,5.133,3.189,4,lead,0x364f59,.789,true)
  const door=17.019
  b.box(door,3.393,.274,5.308,.189,.72,cream)
  b.box(door,.042,.429,3.194,.341,1.72,0xa39587)
  b.box(door,.179,.664,3.263,.091,1.399,primed)
  b.box(door,.097,1.513,2.918,.127,.331,steel)
  if(!b.level){
    for(const u of [door-.094,door+.091])b.pipe([u,.956,.132],[u,1.719,.132],.023,silver,'metal')
    for(const u of [15.504,18.532]){
      for(const v of [.27,1.246])b.pipe([u,.194,v],[u,1.197,v],.027,rail,'metal')
      for(let j=0;j<3;j++)b.pipe([u,.593+j*.292,.152],[u,.593+j*.292,1.322],.026,rail,'metal')
      b.hit(u,.712,.082,1.14)
    }
    for(const sign of [-1,1]){
      const u=door+sign*1.08
      b.box(u,3.293,.438,1.647,.053,.264,rail)
      line(b,u,3.293,.577,1.512,.041,white)
    }
    b.box(3.467,1.204,.173,1.372,.15,.437,steel)
    b.box(3.467,1.092,.447,1.393,.153,.316,0x888883)
    b.box(3.467,.947,.712,1.41,.191,.293,steel)
    b.box(3.467,3.816,.161,1.59,.091,.293,lead)
    b.pipe([3.951,1.967,.159],[3.951,2.648,.159],.023,silver,'metal')
  }
  for(let y of [3.955,8.226,10.979])line(b,12.5,y,.017,24.68,.016,steel)
  for(let u of [5.619,8.074,10.796,15.341,19.866,22.162]){
    field(b,u-.009,u+.009,8.206,11.647,.028,steel)
    if(u<11)field(b,u-.009,u+.009,1.021,7.908,.028,steel)
  }
  clinicLegend(b,m,9.08,5.745,.116,2.236)
}

function clinicSide(b,m,e,index){
  const w=e.w
  if(index===2){
    const n=5
    for(let j=0;j<3;j++){
      const y=1.408+j*3.57
      window(b,4.28,y,3.627,2.37,3,lead,sky,.579,true)
      for(let i=1;i<n;i++)window(b,5.642+i*2.197,y+.627,.857,1.078,1,lead,sky)
    }
    b.box(1.438,4.081,.145,2.647,.162,.615,cobalt)
    clinicLegend(b,m,13.334,2.78,.14,1.051)
  }else if(index===1){
    for(let j=0;j<3;j++)for(let k=0;k<6;k++){
      const x=2.103+4.562*k,a=1.352+j*3.665
      if(k||j)window(b,x,a,3.59,2.116,3,lead,k%3?sky:0x53626e)
      else window(b,2.82,a,1.91,2.116,2,lead,sky)
    }
  }else if(index===0){
    for(let j=1;j<3;j++)window(b,w*.523,1.214+j*3.63,w*.76,2.168,6,lead,sky)
    for(const x of [.88,w-.81])b.box(x,6.241,.16,.383,11.721,.286,primed)
  }else if(index===4||index===6){
    for(let j=index===6?1:0;j<3;j++)window(b,w*.5,1.09+j*3.768,w-.39,2.412,1,lead,sky)
  }
}

function clinic(b,m,ring,lines,base,h,colour){
  const street=b.level===3?lines:retailWalk(m,b.region).lines||lines
  for(const [i,e] of lines.entries()){
    const f=frame(b,[e.x,e.z,-e.yaw],base),w=e.w
    const side=street[i]||e,bottom=grade(b,side,base)
    if(side!==e&&(i===0||i===1||i===6)){
      const v=frame(b,[side.x,side.z,-side.yaw],base)
      patch(v,0,side.w,bottom,3.725,0,primed,22)
      patch(f,0,w,3.725,h,0,cream,22)
      b.face('paint',silver,[e.x,base+3.725,e.z],[e.u,base+3.725,e.v],
        [side.u,base+3.725,side.v],[side.x,base+3.725,side.z])
      if(!f.coarse&&i===0)b.at(side.x,base,side.z,side.yaw,()=>window(b,side.w*.5,.833,side.w*.79,2.43,6))
    }else patch(f,0,w,bottom,h,0,cream,22)
    patch(f,0,w,h-.142,h+.023,.034,0xbcbab3)
    if(i===3){
      if(f.coarse)portico(b,m,f)
      else b.at(e.x,base,e.z,e.yaw,()=>portico(b,m,frame(b,[0,0,0],0)))
    }else if(f.coarse&&w>4.68){
      f.glass(primed,2,Math.max(3,Math.round(w/2.225)),3,[.721,1,.067],[w-.72,1,.067],
        [w-.72,h-.986,.067],[.721,h-.986,.067])
    }else if(!f.coarse){
      b.at(e.x,base,e.z,e.yaw,()=>clinicSide(b,m,e,i))
    }
  }
  top(b,ring,lines,base+h,colour)
}

function gallery(b,w,top){
  const n=Math.max(3,Math.round(w/5.122))
  const step=(w-.588)/n
  for(let i=0;i<n;i++){
    const x=.294+(i+.5)*step
    const a=x-step*.252,c=x+step*.228
    const tint=[0x425967,0x708395,0x506c73,0x698189,0x3c4853][(i*3)%5]
    const door=top-3.57
    window(b,a,door+.056,1.604,2.67,2,primed,tint,.708)
    window(b,c,door+.686,1.269,1.949,2,primed,sky,.528)
    for(let j=0;j<2;j++)window(b,j?a:c,top-6.039,1.293,1.777,2,primed,
      (i+j)%3===1?tint:0x4f6877,.613)
    b.box(a,door,.493,2.392,.186,1.021,lead)
    field(b,a-1.188,a+1.188,door+.091,door+.972,.966,0x475967)
    line(b,a,door+1.022,.981,2.419,.082,silver)
    for(const u of [a-1.177,a+1.177]){
      b.face('paint',0x35454e,[u,door+.063,.002],[u,door+.063,.963],
        [u,door+1.014,.963],[u,door+1.014,.002])
      if(!b.level){
        b.box(u,door+1.024,.506,.061,.055,.973,silver)
        b.line(u,door+.094,.987,u,door+.995,.987,.051,.053,silver)
      }
    }
    if(!b.level){
      for(let k=1;k<16;k++)line(b,a+2.368*(k/16-.5),door+.504,.991,.023,.933,0x89979d)
      for(const j of [1,2])line(b,a,door+.107+j*.246,.992,2.312,.023,steel)
    }
    for(const j of [-1,0,1]){
      const u=x+j*step/3
      const glass=i%9===2?0x57606c:0x4f6470
      line(b,u,3.335,.042,step/3-.203,3.362,silver)
      pane(b,u,3.34,.063,step/3-.298,3.226,glass)
      line(b,u,4.257,.079,step/3-.212,.041,primed)
      if(!b.level)line(b,u,3.344,.074,.052,3.212,steel)
    }
    if(i%4===0){
      b.box(x-step*.444,(top+1.313)*.5,.135,.092,top-1.311,.169,silver)
      if(!b.level)for(let v=2.326;v<top;v+=2.353)
        line(b,x-step*.444,v,.228,.116,.127,lead)
    }
  }
  line(b,w*.5,5.314,.036,w,.2,shade(midBlue,.731))
}

function flats(b,e,base,h,low){
  const width=e.w,section=(start,finish,tier)=>{
    const w=finish-start
    const f=frame(b,[e.x+start*e.nz,e.z-start*e.nx,-e.yaw],base)
    if(!tier){
      patch(f,0,w,low,3.933,0,midBlue)
      patch(f,0,w,3.934,8.952,0,lightBlue)
      patch(f,0,w,8.948,h,.006,0x8ca0ae)
      return
    }
    patch(f,0,w,low,1.512,0,0x445667)
    patch(f,0,w,1.502,5.251,0,0x697d8e)
    patch(f,0,w,5.248,8.961,0,midBlue)
    patch(f,0,w,8.957,h,0,lightBlue)
    if(f.coarse){
      const n=Math.round(w/2.54)
      f.glass(lightBlue,3,n,2,[.189,5.608,.046],[w-.187,5.608,.046],
        [w-.187,h-.388,.046],[.189,h-.388,.046])
      f.glass(0x607587,0,n,1,[.189,1.723,.046],[w-.187,1.723,.046],
        [w-.187,4.951,.046],[.189,4.951,.046])
      patch(f,.168,w-.169,8.908,9.137,.283,lead)
    }else b.at(e.x,base,e.z,e.yaw,()=>b.at(start,0,0,0,()=>gallery(b,w,h)))
    f.box(w*.5,h-.203,.122,w+.102,.198,.611,lead,0x858984,true)
  }
  const n=width*.452,m=width*.514
  section(0,n,true)
  section(n,m,false)
  section(m,width,true)
}

function northSide(b,e,w,top,base){
  for(let j=0;j<3;j++){
    const a=top-3.434-j*3.461
    if(j===2){
      const grade=b.ground(e.cx,e.cz)-base+.136
      window(b,w*.512,grade,3.091,3.032,3,lead,0x3a5059,.806,true)
      b.box(w*.514,grade+3.302,.61,4.324,.328,1.301,lead)
      field(b,.067,w-.087,grade+3.423,grade+3.8,.071,silver)
      for(const side of [-1,1]){
        const x=w*(.512+side*.314)
        window(b,x,grade+.572,2.571,2.269,2,primed,sky,.678,true)
      }
      continue
    }
    for(let k=0;k<4;k++)window(b,w*(.132+k*.248),a+.168,1.981,2.261,2,primed,
        k%3?0x56717a:0x4c5d69,.718,true)
  }
  for(const u of [.091,w-.114]){
    b.box(u,top*.5,.024,.119,top,.169,primed)
    if(!b.level)b.pipe([u+.094,-.486,.191],[u+.094,top-.136,.191],.067,steel,'paint',.068,7)
  }
}

function apartments(b,m,ring,lines,base,h){
  for(const [i,e] of lines.entries()){
    const f=frame(b,[e.x,e.z,-e.yaw],base),w=e.w
    const bottom=grade(b,e,base)
    if(i===10){flats(b,e,base,h,bottom);continue}
    const colour=i===9?0x8495a6:i===13?midBlue:0x8795a0
    patch(f,0,w,bottom,h,0,colour,22)
    if(i===9&&!f.coarse){
      b.at(e.x,base,e.z,e.yaw,()=>northSide(b,e,w,h,base))
    }else if(w>5.583){
      const n=Math.max(2,Math.round(w/2.781))
      f.glass(colour,3,n,3,[.219,1.095,.049],[w-.22,1.095,.049],[w-.22,h-.639,.049],[.219,h-.639,.049])
    }
    if(w>1.236)f.box(w*.5,h-.161,.046,w+.123,.146,.377,lead,steel)
  }
  top(b,ring,lines,base+h,0xe2ded7)
}

function top(b,ring,lines,h,colour){
  const mode=b.mode
  if(b.level===3)b.mode=19
  roof(b,ring,[],lines,h,h,0,colour,b.level<2)
  if(b.level===3)b.mode=mode
}


// Shallow service wings by the line. The southern loading frontage
// faces the track. A small office window and entrance occupy its return.
function annex(b,m,ring,lines,base,h){
  const shed=m.id===4012336
  const office=m.id===4012558
  const street=b.level===3?lines:retailWalk(m,b.region).lines||lines
  const tint=shed?0x85929f:office?0xbdc6c8:0xe4e3da
  const prior=b.mode
  if(b.level===3)b.mode=19
  const skin=roof(b,ring,[],lines,base+h,base+m.r[4]*.1,m.r[8],m.r[5],b.level<2,'roof',m.r[12])
  if(b.level===3)b.mode=prior
  for(const [i,e] of lines.entries()){
    const side=street[i]||e,w=side.w
    const f=frame(b,[side.x,side.z,-side.yaw],base)
    const low=grade(b,side,base),track=!shed&&i===3
    const service=shed?i===0||i===6:office?i===0:i===1
    const quiet=shed&&!service||!office&&!shed&&i===2
    patch(f,0,w,low,h,0,tint,22)
    patch(f,0,w,h-.146,h,.029,shed?lead:steel)
    if(b.level<3&&side!==e){
      b.face('paint',silver,[e.x,base+h,e.z],[e.u,base+h,e.v],
        [side.u,base+h,side.v],[side.x,base+h,side.z])
      const u=Math.hypot(e.cx-side.cx,e.cz-side.cz)
      if(u>.177)f.box(w*.5,h-.165,.049,w+.056,.184,.158,lead)
    }
    if(shed)fascia(b,e,base+h,skin,tint,lead,b.level<2,false,'batten',.118)
    if(quiet){
      if(!shed&&!f.coarse)b.at(side.x,base,side.z,side.yaw,()=>{
        // Only the stair return has windows on the fence-facing wall.
        for(const y of [4.741,8.528])window(b,w-2.261,y,.949,1.046,1,lead,0x495252)
        field(b,.048,w-.044,.053,.206,.023,0xb2afa8)
        b.box(w-.146,h*.495,.042,.162,h*.996,.149,0xc7c5bd)
        if(!b.level)for(let u=w-6.821;u>.382;u-=4.741)
          line(b,u,h*.499,.018,.014,h-.251,0xc0bfb5)
      })
      continue
    }
    if(track){
      if(!f.coarse)b.at(side.x,base,side.z,side.yaw,()=>{
        for(let j=0;j<3;j++)window(b,w-.962,1.1+j*3.314,.856,1.111,1,lead,sky)
        field(b,.121,w-.096,.063,1.156,.026,0xbdbbb1)
        b.box(w-.193,h*.469,.136,.221,h,.271,0xc3c2bc)
        b.box(.304,h*.46,.073,.334,h,.158,primed)
      })
      continue
    }
    if(!service||f.coarse){
      f.glass(tint,shed?3:2,Math.max(2,Math.round(w/3.1)),shed?1:3,
        [.216,.355,.047],[w-.214,.355,.047],[w-.214,h-.436,.047],[.216,h-.436,.047])
      continue
    }
    b.at(side.x,base,side.z,side.yaw,()=>{
      const y=x=>b.ground(side.x+x*side.nz,side.z-x*side.nx)-base+.095
      if(shed&&i===6){
        const a=y(w*.5)
        const left=.705,right=w-.613
        field(b,left,right,a,a+3.229,.023,steel)
        if(!b.level)for(let v=a+.077;v<a+3.217;v+=.087)field(b,left,right,v-.011,v+.011,.041,0x626771)
        b.box(w*.5,a+3.369,.177,w-.903,.287,.401,lead)
        for(const u of [left,right])b.box(u,a+1.587,.153,.209,3.521,.183,0x59667a)
        return
      }
      const x=w*.491,entry=y(x)
      const n=Math.max(1,Math.floor(w/4.586))
      for(let j=0;j<n;j++){
        const u=(j+.5)*w/n
        const main=j===Math.floor(n*.5)
        const a=main?y(u):Math.max(y(u)+.698,entry+.827)
        window(b,u,a,w/n*.746,main?2.829:1.885,3,lead,sky,.766,main)
      }
      if(!shed){
        const rows=h>9?2:1
        for(let k=0;k<rows;k++)window(b,x,h-2.737-3.193*k,w*.954,1.983,Math.round(w/1.687),lead,sky)
      }
      const u=(Math.floor(n*.5)+.5)*w/n
      const l=w/n*.819
      b.box(u,y(u)+3.013,.539,l,.213,1.128,lead)
      if(!b.level&&m.r[9])b.label(m.r[9],u,y(u)+3.024,1.116,l*.849,.191,white,lead,'shop')
    })
  }
}

export function railFronts(b,m,base){
  if(m.id!==4012540&&m.id!==4012550&&m.id!==4012328&&m.id!==4012336&&m.id!==4012560&&m.id!==4012558)return false
  const r=m.r,ring=corners(r[1],m.s),lines=edges(ring)
  if(!lines.length)return false
  const h=r[3]*.1
  if(m.id===4012540){
    store(b,m,ring,lines,base,h)
    for(const level of upperFloors(m.s,{},h,r[10]||[]))store(b,m,ring,lines,base,h,level)
  }else if(m.id===4012550)clinic(b,m,ring,lines,base,h,0xc88463)
  else if(m.id===4012328)apartments(b,m,ring,lines,base,h)
  else annex(b,m,ring,lines,base,h)
  return true
}
