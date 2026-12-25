// 44–52 Wellesley Street West. The pavement steps down to Mayoral
// Drive below an independent awning, then continues past three shops.
// The two signed plates share this construction at every distance.
import {frame} from './architecture-frame.js'
import {corners,edges} from './roofs.js'
import {hallRoof} from './architecture-podium.js'

const axes=[1102.7,-679.9,.35756585]
const white=0xd5d4c9,shadow=0x666866,dark=0x303539,glass=0x435359
function face(f,l,r,y,h,d,c){
  f.face(c,[l,y,d],[r,y,d],[r,h,d],[l,h,d],22)
}
function light(f,l,r,y,h,n,seed){
  f.glass(glass,0,n,1,[l,y,0],[r,y,0],[r,h,0],[l,h,0],seed)
}

function deck(f,left,right,a,h){
  const x=(left+right)*.5,w=right-left
  f.box(x,a-.035,-.039,w,.914,.209,white,white,true)
  f.box(x,h-.31,-.043,w,.31,.2,white)
  if(f.coarse)return face(f,left,right,a+.86,h-.29,-.108,dark)
  const low=a+.879,high=h-.31
  f.face(0x898c89,[left,low,0],[right,low,0],[right,low,-3.1],[left,low,-3.1])
  f.face(0x585957,[right,high,0],[left,high,0],[left,high,-3.1],[right,high,-3.1])
  face(f,left,right,low,high,-3.1,0x343838)
  for(const u of [left+.22,(left+right)*.5,right-.22]){
    f.box(u,low,-.484,.386,high-low,.494,0x6c7471)
  }
  for(const y of [low+.183,low+.422])f.box(x,y,-.055,w,.051,.061,0x44484b)
  for(let k=0;k<7;k++)f.box(left+(k+.5)*w/7,low,-.049,.048,.458,.056,dark)
}

// Ten ribbon windows above the open parking level. The front and west
// runs stop at the full-height core instead of glazing across it.
function offices(f,i,w,base,top){
  const left=i===3?10.64:0,right=i===2?w-10.39:w
  const halves=i<2?2:1
  const span=(right-left)/halves
  const bottom=base+2.81,pitch=(top-bottom)/10
  deck(f,left,right,base,bottom)
  for(let k=0;k<=halves;k++){
    const x=left+span*k
    const a=k?x-.273:left,b=k===halves?right:x+.273
    f.box((a+b)/2,base-.05,.028,b-a,top-base+.05,.078,white)
    if(k===halves)continue
    const r=x+span-.273,n=7
    for(let j=0;j<10;j++){
      const y=bottom+pitch*j,h=bottom+pitch*(j+1)
      light(f,b,r,y,h,n,7*i+13*k+27*j)
      f.box((b+r)/2,h-1.17,.028,r-b,1.17,.078,white,white,true)
      if(f.coarse)continue
      const lip=h-1.225
      f.face(dark,[b,lip,.016],[r,lip,.016],[r,h-1.17,.016],[b,h-1.17,.016])
      for(let t=1;t<n;t++){
        const u=b+t*(r-b)/n
        f.face(dark,[u-.021,y,.022],[u+.021,y,.022],[u+.021,lip,.022],[u-.021,lip,.022])
      }
    }
  }
}

function core(f,i,w,base,top){
  if(i<2)return face(f,0,w,65.26,top,0,0x92918a)
  face(f,0,w,base-.04,top,0,0xa19e96)
  f.face(0xa9b0ac,[.41,base,.078],[w-.41,base,.078],
    [w-.41,top-4.12,.078],[.41,top-4.12,.078],25)
  if(f.coarse)return
  for(let j=0;j<10;j++){
    const a=.41+j*(w-.82)/10
    face(f,a,a+.034,base,top-4.12,.093,0x555d5d)
  }
  for(let y=base+.83;y<top-4.12;y+=1.251)
    face(f,.41,w-.41,y,y+.022,.1,0x666e6c)
}

// Preserve only real mapped names. A block title belongs on the
// corner canopy, not over an unlet bay. Level one on Mayoral Drive
// has three shop lots followed by a solid return to the corner.
function retail(b,e,north,base,cap,{labels,p,storeys}){
  const cuts=north?[0,7.96,13.51,19.93,26.05,e.w]:[0,.389*e.w,.681*e.w,e.w]
  const units=cuts.slice(1).map((end,k)=>{
    const t=(cuts[k]+end-e.w)*.5,x=e.cx+t*e.nz,z=e.cz-t*e.nx
    const grade=b.ground(x+.28*e.nx,z+.28*e.nz)
    return {t,x,z,w:end-cuts[k],grade,covered:true,access:true}
  })
  for(const label of labels){
    const door=north?1:0
    if(Math.hypot(label.x-units[door].x,label.z-units[door].z)<6)units[door].label=label
  }
  const a={units,retail:true,depth:0,frame:dark}
  b.at(e.cx,base,e.cz,e.yaw,()=>storeys(b,e,{...p,body:white,trim:white},a,base,-6,cap-base))
}

function strip(f,l,r,a,b,y){
  f.box((l+r)/2,y-.419,(a+b)/2,r-l,.419,b-a,white,0x858986,true)
  if(f.coarse)return
  const front=r-l>b-a
  const count=Math.ceil((front?r-l:b-a)/1.08)
  for(let j=1;j<count;j++){
    const s=j/count
    f.box(front?l+s*(r-l):(l+r)/2,y-.45,front?(a+b)/2:a+s*(b-a),
      front?.041:r-l,.032,front?b-a:.041,0x878987)
  }
}

// The upper bay projects above the pavement and a suspended box
// supports the fan of braces over the splayed corner.
function awning(b,title){
  const f=frame(b,axes,0)
  strip(f,1.16,6,-4.21,.42,33.05)
  strip(f,6,12.4,-4.32,.4,32.61)
  f.box(9.2,35.03,-1.96,6.4,.38,4.72,white,shadow)
  f.glass(glass,0,5,1,[12.4,32.61,-4.32],[6,32.61,-4.32],
    [6,35.04,-4.32],[12.4,35.04,-4.32])
  for(const x of [6,12.4])f.box(x,32.61,-1.96,.186,2.48,4.72,white,shadow)
  for(const [l,r,h] of [[12.4,16.6,32.15],[16.6,20.8,31.78],[20.8,25.15,31.36],
    [25.15,28.92,30.82],[28.92,32.64,30.36]]){
    strip(f,l,r,-4.19-(r-1.16)*.0137,.43,h)
  }
  strip(f,32.64,36.56,-1.51,7.9,30.36)
  // Return to the inner edge of the wall.
  strip(f,32.1,32.64,.43,7.9,30.36)
  const a=[32.64,30.36,-4.621],d=[36.56,30.36,-1.51],c=[32.64,30.36,-1.51]
  const down=q=>[q[0],q[1]-.419,q[2]]
  f.face(0x858986,a,c,d)
  f.face(white,down(a),down(d),down(c))
  f.face(white,down(d),down(a),a,d)
  f.box(30.52,33.97,1.52,3.52,3.62,3.38,0x809399,0x668287,true)
  f.box(30.52,30.3,1.52,.63,3.7,.63,shadow)
  if(!f.coarse){
    for(const y of [33.958,37.482])f.box(30.52,y,1.52,3.55,.087,3.414,0x617478)
    for(const u of [28.765,32.275])for(const v of [-.17,3.21])
      f.box(u,33.987,v,.076,3.53,.076,0x98a7aa)
  }
  for(const [x,z,y] of [[25.4,-4.44,30.72],[28.98,-4.49,30.28],[32.58,-4.49,30.31],
    [36.41,-1.49,30.32],[36.43,2.61,30.32],[36.42,7.71,30.32]]){
    f.line([30.52,34.08,1.52],[x,y,z],.082,white)
  }
  if(f.coarse)return
  const [x,z,theta]=axes,u=34.6,v=-3.065
  const yaw=Math.atan2(3.111,-3.92)-theta
  b.at(x+u*Math.cos(theta)-v*Math.sin(theta),30.151,z+u*Math.sin(theta)+v*Math.cos(theta),yaw,()=>{
    b.label(title.toUpperCase(),0,0,.014,4.43,.332,0x30343d,white,'vinyl')
  })
}

function returnAwning(b){
  const f=frame(b,axes,0)
  for(const [l,r,h]of [[7.9,11.6,30.04],[11.6,16.2,29.7],[16.2,20.5,29.27],[20.5,24.72,28.86]]){
    strip(f,31.97,36.57,l,r,h)
  }
}

export function wellesleyCentre(b,m,shops){
  const {r,s}=m,north=r[0]===3972626
  const base=r[2]*.1,cap=base+r[3]*.1
  const far=b.level===3
  for(const [dm,path] of [[0,r[1]],...r[10]]){
    const top=dm?base+dm*.1:cap
    const ring=corners(path,s),walls=edges(ring)
    for(const [i,e] of walls.entries()){
      const f=frame(b,[e.x,e.z,-e.yaw],0)
      const publicBay=!dm&&i===(north?2:10)
      if(publicBay&&shops&&!f.coarse)retail(b,e,north,base,cap,shops)
      else if(publicBay){
        face(f,0,e.w,base-6,base,0,shadow)
        light(f,0,e.w,base,top,north?19:10,i)
      }else if(dm===380)offices(f,i,e.w,cap,top)
      else if(dm===443)core(f,i,e.w,cap,top)
      else face(f,0,e.w,dm?cap-.04:base-6,top,0,dm===233?0xadb2aa:white)
      if(!dm&&north&&i===1&&!f.coarse){
        // The old entrance has a blank wall with a low ventilation grille.
        const u=e.w*.51
        face(f,u-.68,u+.68,26.584,27.196,.021,dark)
        for(let k=1;k<8;k++)face(f,u-.649,u+.649,26.576+k*.077,26.6+k*.077,.035,shadow)
      }
      if(publicBay)f.box(e.w/2,cap-.293,.126,e.w,.305,.29,white,white,true)
    }
    const mode=b.mode
    if(far)b.mode=19
    hallRoof(b,m,ring,[],walls,top,top,0,0x878985,dm*.1)
    if(far)b.mode=mode
  }
  if(north)awning(b,r[9])
  else returnAwning(b)
}
