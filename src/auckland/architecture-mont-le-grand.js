import {shade} from '../mesh.js'
import {boards,door} from '../villa.js'
import {roof,fascia} from './roofs.js'
import {windowFrame,projectingBay} from './architecture-joinery.js'
import {footing,recess} from './architecture-recess.js'

// The east side of Dominion Road at Mont Le Grand Road. KartaView
// 359426857 / 359426863 and 363639447 / 363639453 / 363639457 / 363639459
// distinguish the double gable and the tiled flats from their generic
// commercial and residential footprints. Dimensions are survey metres.
const ivory=0xf1efe5,pearl=0xeee9de,off=0xe6e1cf,white=0xf5f5f2
const grey=0x787970,iron=0xaeb2b2,honey=0xc5b89d,smoke=0x565f61
const blue=0x246393,sky=0x2487b3,slate=0x23363a,cedar=0x927054
function boardWall(b,e,sill,top,p,wood){
  const w=e.w,left=-w*.5,right=w*.5
  const grade=(x,z=0)=>b.ground(e.cx+e.nz*x+e.nx*z,e.cz-e.nx*x+e.nz*z)
  const floor=Math.min(sill,grade(left),grade(0),grade(right))-.342
  const height=top-sill
  if(wood){
    const plinth=shade(p.body,.873)
    b.face('plaster',plinth,[left,floor,0],[right,floor,0],[right,sill,0],[left,sill,0],null,[.39,.39,.831,.831])
    if(!b.level){
      b.at(0,sill,0,0,()=>boards(b,w,height,p.body))
    }else{
      b.face('siding',p.body,[left,sill,0],[right,sill,0],[right,top,0],[left,top,0],
        [0,0,0,w/2.4,height/3.4,w/2.4,height/3.4,0],[.823,.823,.649,.649])
    }
    b.box(left+.04,(sill+top)*.5,.047,.128,height,.104,p.trim)
    b.box(0,sill+.056,.058,w,.157,.118,p.trim)
  }else{
    b.face('plaster',p.body,[left,floor,0],[right,floor,0],[right,top,0],[left,top,0],null,[.588,.588,.974,.974])
    b.box(0,sill+.066,.05,w+.085,.15,.148,p.trim)
  }
  if(w>1.441&&b.level===0){
    const x=right-.172
    b.pipe([x,floor,.136],[x,top-.517,.136],.047,p.trim,'paint',.047,7,false)
    b.pipe([x,top-.517,.136],[x,top-.147,.372],.05,p.trim,'paint',.05,7,false)
    for(const y of [sill+.631,top-.662])b.box(x,y,.093,.118,.039,.214,grey)
  }
  const bounds=p.receiver={left,right,head:top,base:floor,z:wood?.039:.005}
  recess(b,bounds,0,top-.084,w,.143,.724,.538)
  recess(b,bounds,0,sill+.037,w,.132,.229,.33)
  footing(b,grade,left,right)
  return grade
}
function sashGrid(b,x,y,w,h,frame=slate){
  b.box(x,y,.034,w+.113,h+.116,.045,frame)
  b.face('housePane',0x546069,[x-w*.5,y-h*.5,.067],[x+w*.5,y-h*.5,.067],
    [x+w*.5,y+h*.5,.067],[x-w*.5,y+h*.5,.067],[0,0,1,0,1,1,0,1])
  const n=Math.round(w/.246)
  for(let i=1;i<n;i++){
    const a=x+(i/n-.5)*w
    b.box(a,y,.093,i%3?.023:.044,h,.032,frame)
  }
  for(let i=1;i<5;i++)b.box(x,y+h*(i/5-.5),.093,w,.023,.031,frame)
  b.box(x,y-h*.5-.084,.065,w+.197,.089,.214,ivory)
}

function gable(b,w,y,top,depth,p,teeth){
  const u=w*.5,z=.423
  b.face('plaster',p.body,[-u,y-.015,.029],[u,y-.015,.029],[0,top,.029],null,null,[.829,.829,.661])
  for(const s of [-1,1]){
    const x=s*(u+.269)
    const h=y-.269*(top-y)/u
    const a=[0,top,z],c=[x,h,z],d=[x,h,-depth],k=[0,top,-depth]
    const w=Math.hypot(x,top-h)/.615,l=(z+depth)/.615
    b.face('roof',p.roof,a,c,d,k,[0,0,0,w,l,w,l,0])
    b.face('plaster',p.trim,[0,top-.12,z],[x,h-.12,z],[x,h-.12,0],[0,top-.12,0])
    b.beam(0,top-.061,x,h-.061,z,.211,.141,p.trim)
    b.beam(0,top+.02,x,h+.02,z+.034,.077,.162,shade(p.trim,.869))
    b.pipe([x,h,z],[x,h,-depth],.07,p.roof,'paint',.07,7)
    if(teeth&&b.level<2)for(let j=1;j<4;j++){
      b.box(x*j*.24,top-.191+(h-top)*j*.24,z-.225,.095,.139,.423,p.trim)
    }
  }
  b.pipe([0,top,z+.032],[0,top,-depth],.071,p.roof,'paint',.071,7)
}
function stair(b,w,n,y,start,run,rise,light){
  for(let k=0;k<n;k++){
    const z=start+(k+.5)*run
    const step=y-(k+1)*rise
    b.box(0,step-.039,z,w,.082,run+.037,light?0xb6a899:cedar)
    b.box(0,step-rise*.64,z+run*.49,w,rise,.054,light?ivory:0x957963)
  }
  for(const s of [-1,1]){
    const a=s*(w*.5-.047)
    b.line(a,y-.191,start,a,y-n*rise-.19,start+n*run,.183,.149,light?ivory:grey)
    b.line(a,y+.928,start,a,y+.928-n*rise,start+n*run,.066,.088,ivory)
    const count=n*2
    for(let j=0;j<=count;j++){
      const t=j/count,y1=y-t*rise*n
      const thick=j===0||j===count||j===n
      if(!thick&&b.level!==0)continue
      b.box(a,y1+.429,start+t*n*run,thick?.085:.038,1.023,thick?.085:.045,ivory)
    }
  }
  b.hit(0,start+run*n*.5,w,run*n)
}
function rails(b,start,end,y,z){
  const x=(start+end)*.5,w=end-start
  b.box(x,y+.941,z,w+.092,.081,.114,ivory)
  b.box(x,y+.086,z,w,.055,.087,ivory)
  if(b.level===2)return
  const count=Math.ceil(w/.124)
  for(let k=0;k<=count;k++)b.box(start+w*k/count,y+.512,z,.038,.837,.048,ivory)
}
function verandah(b,x,w,y,top,depth,levelDoor=true){
  b.box(x,y-.119,depth*.5,w,.241,depth,cedar)
  b.box(x,y-.12,depth,w+.074,.239,.113,pearl)
  b.box(x,top-.037,depth*.52,w+.181,.116,depth*1.047,off)
  b.face('roof',iron,[x-w*.5,top+.076,depth+.222],[x+w*.5,top+.076,depth+.222],
    [x+w*.5,top+.424,0],[x-w*.5,top+.424,0])
  b.box(x,top-.038,depth+.219,w+.129,.233,.138,ivory)
  if(levelDoor)door(b,x,y,.103,white)
  for(const s of [-1,1]){
    const end=x+(w*.5-.09)*s
    b.box(end,(top+y)*.5,depth-.097,.138,top-y,.133,ivory)
    b.box(end,y-.871,depth-.112,.149,1.68,.152,off)
    b.line(end,top,depth+.188,end,top+.331,0,.128,.141,pearl)
    rails(b,Math.min(end,x+s*.82),Math.max(end,x+s*.82),y,depth-.086)
  }
  b.hit(x,depth*.5,w,depth)
}
function veterinary(b,m,outline,lines,base){
  const sill=base+.762,top=base+m.r[3]*.1,ridge=base+m.r[4]*.1
  const p={body:off,frame:ivory,trim:ivory,period:'bungalow',bungalow:true,roof:iron}
  const h=roof(b,outline,[],lines,top,ridge-.223,1,p.roof,b.level<2)
  for(const [i,e] of lines.entries()){
    const gabled=i===8||i===12
    if(!gabled)fascia(b,e,top,h,p.body,p.trim,b.level<2,false,'siding',.347)
    b.at(e.cx,0,e.cz,e.yaw,()=>{
      const grade=boardWall(b,e,sill,top,p,true)
      if(gabled){
        gable(b,e.w,top,ridge-(i===8?.349:0),8.726,p,true)
        if(i===8){
          projectingBay(b,{...p,body:honey},0,sill+.322,3.446,2.852)
        }else{
          windowFrame(b,p,-.044,sill+1.477,3.543,1.822,b.level===0)
          b.box(0,sill-.105,.422,e.w-.106,.217,.93,off)
          rails(b,-e.w*.5+.117,e.w*.5-.112,sill,.827)
        }
        for(const s of [-1,1]){
          b.box(1.629*s,top+.183,.073,.072,.698,.128,ivory)
          b.box(1.629*s,top-.039,.101,.214,.076,.161,pearl)
        }
      }else if(i===10){
        verandah(b,0,e.w,sill+.137,top-.217,2.902,false)
        sashGrid(b,0,sill+1.336,1.446,2.288,white)
        b.box(.644,sill+1.027,.154,.039,.402,.077,smoke)
        const lift=(sill+.137-grade(0,4.447))/5
        stair(b,1.663,5,sill+.137,2.906,.309,lift,true)
      }else if(e.w>3.45){
        const n=Math.max(1,Math.round(e.w/3.778))
        for(let j=0;j<n;j++){
          const x=e.w*((j+.5)/n-.5)
          windowFrame(b,p,x,sill+1.504,Math.min(e.w/n-.683,1.566),1.487,i===1||i===13)
        }
      }
      if(i===12)clinicSign(b,grade,1.996,4.625)
    })
  }
}
function clinicSign(b,grade,x,z){
  const y=grade(x,z)
  b.pipe([x,y-.247,z],[x,y+3.926,z],.059,blue,'paint',.059,8)
  b.hit(x,z,.138,.138)
  b.at(x,y+3.607,z,.791,()=>{
    b.box(0,0,0,1.937,1.592,.123,white)
    for(const side of [-1,1])b.at(0,0,0,side<0?Math.PI:0,()=>{
      const ink=0x23426a
      b.label('Veterinary Care',0,.007,.074,1.814,.25,ink,white,'shop')
      b.label('Balmoral',0,-.196,.073,.954,.183,blue,white,'shop')
      b.box(0,-.546,.067,1.826,.318,.032,sky)
      b.label('482 A',0,-.543,.091,.966,.186,white,sky,'shop')
      for(let j=-1;j<=1;j++){
        const a=j*.396,c=.478-Math.abs(j)*.091
        b.box(a,c,.073,.335,.336,.025,j>0?0xf4b837:j<0?sky:ink)
        for(const angle of [-.483,.483])b.at(a,c-.047,.098,0,()=>b.box(0,0,0,.053,.146,.013,white),0,angle)
      }
    })
  })
}
function villa472(b,m,outline,lines,base){
  const high=base+4.584,mid=base+2.071
  const p={salt:Math.abs(m.id),frame:ivory,trim:white,period:'villa',body:0xe8e6dc,roof:0x5d6668}
  const skin=roof(b,outline,[],lines,high,base+m.r[4]*.1+.543,1,p.roof,b.level<2,'panTiles')
  for(const [i,e] of lines.entries()){
    fascia(b,e,high,skin,p.body,p.trim,b.level<2,false,'siding',.331)
    b.at(e.cx,0,e.cz,e.yaw,()=>{
      const grade=boardWall(b,e,mid-.208,high,p,true)
      const windows=(x,h=1.314)=>windowFrame(b,p,x,mid+1.157,.887,h,b.level===0)
      if(i===0){
        const x=-3.619,w=5.78
        b.at(x,0,0,0,()=>{
          gable(b,w,high,high+1.185,4.671,p,false)
          verandah(b,0,w,mid,high-.021,1.661)
          b.at(0,0,1.661,0,()=>{
            const n=13,run=.283
            const z=1.661+n*run
            const lift=(mid-grade(x,z)+.025)/n
            stair(b,1.52,n,mid,0,run,lift,true)
          })
          windows(-1.885)
          windows(1.887)
        })
        for(let j=0;j<3;j++)windows(.698+j*1.452)
        b.pipe([5.437,mid+1.256,.038],[5.437,mid+1.256,.206],.363,white,'paint',.363,22)
        b.pipe([5.437,mid+1.256,.208],[5.437,mid+1.256,.224],.268,slate,'paint',.268,22)
        b.box(3.087,mid-.17,.386,6.542,.172,.863,ivory)
        for(let x=.062;x<6.5;x+=3.117)b.box(x,mid-1.174,.626,.144,2.025,.142,off)
        for(let x=-5.314;x<5;x+=3.226)sashGrid(b,x,mid-1.043,1.38,1.368,white)
      }else if(e.w>3.364){
        const n=Math.round(e.w/3.741)
        for(let j=0;j<n;j++){
          const x=e.w*((j+.5)/n-.5)
          windows(x)
          if(i===1||i===5)sashGrid(b,x,mid-1.043,1.185,1.107,white)
        }
      }
    })
  }
}
function flats486(b,m,outline,lines,base){
  const floor=base+.355,high=base+3.552,ridge=base+m.r[4]*.1
  const tile=0xb95c36
  const p={body:0xebebe2,frame:slate,trim:ivory,roof:tile}
  const skin=roof(b,outline,[],lines,high,ridge,1,tile,b.level<2,'panTiles')
  for(const [i,e] of lines.entries()){
    fascia(b,e,high,skin,p.body,p.trim,b.level<2,false,'plaster',.417)
    b.at(e.cx,0,e.cz,e.yaw,()=>{
      const grade=boardWall(b,e,floor,high,p,false)
      if(i===10){
        const y=floor+1.611
        for(const [x,w,h] of [[-7.591,.589,1.392],[-4.188,1.769,1.526],[-1.617,.621,1.178],[.621,1.717,1.517],[3.48,.714,1.191],[6.142,1.807,1.551]]){
          sashGrid(b,x,y,w,h)
        }
        const x=5.288
        const threshold=grade(x,.216)
        const doorH=floor-threshold-.065
        b.box(x,threshold+doorH*.5,.058,1.093,doorH,.123,shade(white,.72))
        b.box(x,threshold+doorH*.5,.133,.948,doorH-.086,.084,pearl)
        b.box(x+.4,threshold+1.108,.2,.149,.04,.101,smoke,'metal')
        b.box(x,threshold+doorH-.08,.176,1.21,.085,.248,white)
        for(const a of [-7.261,7.804]){
          const top=ridge+(a<0?.547:.663)
          b.box(a,(top+high)*.5,-3.51,.851,top-high,.747,ivory,'plaster',.753)
          b.box(a,top,-3.51,.926,.126,.819,off)
          b.box(a,top+.078,-3.51,.663,.073,.514,smoke)
        }
        b.pipe([4.271,high,-2.532],[4.271,ridge-.429,-2.532],.087,grey,'paint',.084,6)
        if(!b.level){
          b.pipe([-2.466,high,-4.127],[-2.466,ridge+.831,-4.127],.019,grey,'metal',.016,6)
          for(let j=0;j<6;j++)b.box(-2.466,ridge+.976,-3.616-j*.212,.573+j*.076,.027,.023,grey)
          b.box(-2.466,ridge+.976,-4.127,.034,.035,1.557,grey)
        }
      }else if(i===11){
        const x=-1.406
        b.box(x,floor-.135,.97,3.813,.251,2.001,ivory)
        b.box(x,floor-1.192,1,3.729,1.991,1.923,off,'plaster',.483)
        b.box(x,floor+2.602,1.109,4.123,.197,2.287,smoke)
        for(const s of [-1,1])b.box(x+s*1.818,floor+1.279,1.837,.153,2.649,.161,pearl)
        door(b,x,floor,.068,white)
        b.at(x-1.903,0,1.012,-Math.PI*.5,()=>{
          const rise=(floor-grade(x-5.183,.985)+.084)/12
          stair(b,1.421,12,floor,0,.274,rise,false)
          for(let j=0;j<4;j++){
            const h=2.42-j*.463
            b.box(.743,floor-1.651-j*.231,.411+j*.822,.183,h,.824,off,'plaster',.421)
            b.box(.743,floor-.424-j*.463,.411+j*.822,.234,.085,.841,ivory)
          }
        })
        b.hit(x,1,3.729,1.95)
        for(const a of [1.621,3.496])sashGrid(b,a,floor+1.594,1.437,1.452)
      }else if(e.w>2.25){
        const n=Math.max(1,Math.round(e.w/3.821))
        for(let j=0;j<n;j++)sashGrid(b,e.w*((j+.5)/n-.5),Math.max(floor+1.477,grade(0)+.958),Math.min(1.574,e.w/n-.604),1.422)
      }
    })
  }
}
export function montLeGrand(b,m,outline,lines,base){
  if(m.id===4023814)flats486(b,m,outline,lines,base)
  else if(m.id===4023817)villa472(b,m,outline,lines,base)
  else if(m.id===4023818)veterinary(b,m,outline,lines,base)
  else return false
  return true
}
