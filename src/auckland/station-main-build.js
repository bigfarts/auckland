import {stations,groundPoint} from './station-index.js'
import {glazedLift,membrane} from './station-bridge-kit.js'
import {mainLevels} from './station-main-line.js'
import {beacon,entranceSign} from './station-entrance-details.js'

const dark=0x2c3034,silver=0xb3b4ae,white=0xefece4,cement=0xc2bebb
const channel=0x52565a,stone=0xb3ada2
const at=(b,s,u,v)=>b.covers(...groundPoint(s,u,v))
const liftList={
  Middlemore:[
    [13.301,-1.935,10.586,0,2.767,2.57],
    [16.574,15.565,10.816,-1,2.726,2.958],
    [7.396,24.507,10.02,1,2.789,2.924,true]
  ],
  Pukekohe:[
    [33.093,-20.188,61.938,1,2.717,2.731],
    [50.809,-.345,61.722,-1,2.698,2.899],
    [37.479,19.929,61.016,0,2.954,2.871,true]
  ],
  'Sylvia Park':[
    [48.562,-.568,10.596,-1,2.393,2.774],
    [45.951,10.275,9.317,1,2.406,2.767,true]
  ]
}
function tower(b,s,args,h){
  const [u,v,y,k,w,d,reverse]=args
  if(!at(b,s,u,v))return
  const yaw=k*Math.PI*.5
  const red=s.name==='Middlemore',copper=s.name==='Pukekohe'
  const color=red?0xb63a28:copper?0x9c5537:0x437287
  glazedLift(b,u,v,y,h,yaw,{w,d,color,reverse})
  b.at(u,h,v,yaw,()=>{
    const top=copper?4.427:red?4.549:4.118
    const a=3.046
    b.box(0,(top+a)*.5,0,w-.077,top-a,d-.075,0x273e47,'metal')
    b.box(0,top,0,w+.355,.17,d+.335,red?silver:dark,'metal')
    for(const i of [0,1,2,3]){
      const width=i%2?d:w,z=(i%2?w:d)*.5
      b.at(0,0,0,i*Math.PI*.5,()=>{
        b.box(0,3.366,z+.027,width,.511,.17,red?color:channel,'metal')
        b.box(0,top-.306,z+.063,width,.548,.072,0x4c646d,'screenGlass')
        for(const j of [-1,1]){
          b.box(j*width*.5,(a+top)*.5,z+.11,.106,top-a,.134,silver,'metal')
          if(!b.level)b.box(j*width*.163,(a+top)*.5,z+.11,.034,top-a,.086,silver,'metal')
        }
        if(red&&i!==(reverse?2:0)){
          b.box(0,1.004,z+.117,width-.481,1.388,.109,color,'paint')
        }
      })
    }
  })
}

function piers(b,s,posts,h){
  for(const [x,z,y,top=h,w=.584,d=.614] of posts){
    if(!at(b,s,x,z))continue
    b.box(x,(y+top)*.5-.351,z,w,top-y+.31,d,cement,'pierFace')
    b.box(x,top-.552,z,w+.831,.579,d+.862,0x9f9a90,'pierFace')
    if(b.level===2)continue
    b.box(x,y-.285,z,w+.437,.884,d+.446,stone,'pierFace')
    b.box(x,y+.22,z,w+.113,.142,d+.172,silver,'metal')
    for(const k of [-1,1]){
      b.box(x,top-.362,z+k*d,.386,.197,.299,dark,'metal')
      if(!b.level)b.box(x+k*(w*.5+.013),(top+y)*.5,z,.029,top-y-.57,.048,0x856f59)
    }
  }
}

function middlemore(b,s,h){
  piers(b,s,[
    [13.506,.321,10.496],[13.458,15.492,10.719],
    [20.386,-1.591,10.18,13.89],[10.426,24.772,10.02],
    [-127.846,.068,9.18,16.479],[-127.801,14.783,10.049,16.48],
    [-119.218,-.176,9.456,13.155],[-119.32,14.839,10.083,13.508]
  ],h)
  // Reinforced white concrete between the red lift cores. The hollow
  // webs below the stair flights are visible from the waiting area.
  for(const [a,c,z,y,k,w] of [[-1.411,12.058,15.514,10.747,h,2.798],[11.879,28.744,24.365,h,10.76,2.623]]){
    if(!at(b,s,(a+c)*.5,z))continue
    for(const d of [-1,1]){
      const v=z+d*w*.5
      b.line(a,y-.114,v,c,k-.114,v,.377,.122,cement,'pierFace')
    }
  }
  if(at(b,s,28.913,24.181))beacon(b,28.939,10.682,22.421,Math.PI*.5)
}

// A white panelled roof carried on exposed dark steel. The bridge has
// a perforated copper-toned windscreen, with openings to the stair and
// lift galleries at each island and bus connection.
function roof(b,s,p,q,w,bays,mesh=false){
  const length=Math.hypot(q[0]-p[0],q[1]-p[1])
  const yaw=Math.atan2(p[1]-q[1],q[0]-p[0]),slope=(q[2]-p[2])/length
  const half=w*.5,n=length/bays
  const level=3.271
  for(let i=0;i<bays;i++){
    const t=(i+.5)/bays,x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t
    if(!at(b,s,x,z))continue
    b.at(x,p[2]+(q[2]-p[2])*t,z,yaw,()=>{
      const a=-n*.5,c=n*.5
      const r=(d,h,v)=>[d,d*slope+h,v]
      const beam=(v,h,width,thickness,color,id='metal')=>b.line(...r(a,h,v),...r(c,h,v),thickness,width,color,id)
      for(const d of [-1,1]){
        const v=(half+.106)*d
        if(mesh){
          const color=i%3===0?0xb16845:i%3===1?0xa65a37:0xaa5e3d
          b.face('stationMesh',color,r(a,.077,v),r(c,.077,v),r(c,2.603,v),r(a,2.603,v),
            [n*i,0,n*(i+1),0,n*(i+1),2.526,n*i,2.526])
          beam(v,2.605,.053,.06,0x793d29)
          beam(v,.168,.098,.11,0x874935)
        }
        for(const l of i===bays-1?[a,c]:[a]){
          b.box(...r(l,1.458,v),.16,3.516,.123,dark,'metal')
          if(mesh&&!b.level)b.box(...r(l,1.285,v-d*.079),.071,2.641,.052,0x9e5536,'metal')
        }
        beam(v,level-.126,.174,.257,dark)
        beam(v+d*.194,level+.126,.103,.152,silver)
      }
      b.box(...r(a,level-.063,0),.097,.161,w+.494,dark,'metal')
      b.face('pierFace',0xa8a6a0,r(a,level+.121,half+.299),r(c,level+.121,half+.299),
        r(c,level+.121,-half-.299),r(a,level+.121,-half-.299))
      b.face('paint',white,r(a,level,-half-.277),r(c,level,-half-.277),
        r(c,level,half+.277),r(a,level,half+.277))
      if(b.level===2)return
      beam(0,level-.101,.234,.22,dark)
      beam(0,level-.214,.12,.117,silver)
      b.line(...r(a+.204,level-.293,0),...r(c-.24,level-.293,0),.046,.089,0xffecdb,'stationLight')
      if(!b.level)for(const d of [-1,1]){
        b.line(...r(0,level-.361,d*half),...r(0,level-.108,d*half),.075,.054,silver,'metal')
        beam(d*.697,level-.008,.016,.015,0x7d7973)
      }
    })
  }
}

function pukekohe(b,s,h){
  piers(b,s,[
    [37.499,-.286,61.773,h,.656,.744],
    [37.513,-20.623,61.951,h,.656,.754],
    [37.375,-37.719,65.022],[37.514,17.034,61.239],
    [46.677,16.616,61.229,64.332],[46.675,23.131,61.066,64.342]
  ],h)
  for(const [a,c,n] of [[-38.732,-35.987,1],[-35.976,-23.493,5],[-23.437,-18.833,2],
    [-18.814,-1.964,6],[-1.931,1.607,1],[1.629,15.524,5],[15.595,18.312,1]]){
    roof(b,s,[37.443,a,h],[37.443,c,h],3.481,n,n>2)
  }
  roof(b,s,[19.146,-.186,61.836],[34.652,-.191,h],3.035,6)
  roof(b,s,[34.641,-.182,h],[35.751,-.16,h],3.039,1)
  roof(b,s,[39.141,-.275,h],[49.426,-.296,h],3.017,4)
  roof(b,s,[39.141,-21.645,h],[40.904,-21.617,h],3.013,1)
  roof(b,s,[40.908,-21.616,h],[54.891,-21.624,61.902],3.021,5)
  roof(b,s,[39.234,16.941,h],[44.801,16.937,64.339],2.622,2)
  roof(b,s,[46.162,15.411,64.33],[46.162,24.338,64.33],2.82,3)
  roof(b,s,[44.726,22.731,64.336],[37.329,22.789,61.19],2.684,3)
  if(at(b,s,42.502,-37.399)){
    entranceSign(b,s.title,41.916,68.085,-37.404,Math.PI*.5,2.805)
    for(const k of [-1,1])b.box(41.916,66.756,-37.404+k*1.377,.078,3.331,.099,dark,'metal')
  }
  if(at(b,s,35.976,27.12))beacon(b,34.136,61.04,26.834,0)
}

function manurewa(b,s,h){
  const opts={tilt:.089,bow:.276,rise:.533,eave:2.519}
  const points=[[-42.811,-26.073,32.407],[-42.182,-4.774,h],[-41.838,14.275,h],[-41.543,32.257,32.201]]
  for(let i=1;i<points.length;i++)membrane(b,s,points[i-1],points[i],5.944,5,opts)
  for(const [x,z,y,q] of [[-42.354,-4.636,29.186,h],[-41.883,14.455,29.305,h],
    [-42.629,-14.845,31.503,33.493],[-41.732,23.155,30.682,33.382]]){
    if(!at(b,s,x,z))continue
    b.box(x,(q+y)*.5-.66,z,4.778,q-y+.867,.692,cement,'pierFace')
    b.box(x,q-.462,z,5.606,.501,.919,0x9a988e,'pierFace')
  }
  for(let i=1;i<points.length;i++){
    const [l,a,base]=points[i-1],[r,c,top]=points[i]
    const slope=(top-base)/(c-a)
    for(const d of [-1,1]){
      const atSide=t=>l+(r-l)*t+d*2.884
      const atV=t=>a+(c-a)*t
      const j=Math.ceil((c-a)/2.176)
      for(let k=0;k<j;k++){
        const u=k/j,v=(k+1)/j,z=atV(u),x=atSide(u)
        if(!at(b,s,x,z))continue
        const y=base+(z-a)*slope,ny=base+(atV(v)-a)*slope
        b.line(x,y+.331,z,atSide(v),ny+.331,atV(v),1.34,.09,0xdad8d4,'paint')
        b.line(x,y+1.009,z,atSide(v),ny+1.009,atV(v),.07,.125,silver,'metal')
        if(!b.level)b.box(x,y+.323,z,.101,1.33,.019,channel,'metal')
      }
    }
  }
  membrane(b,s,[-37.641,-5.338,29.497],[-37.974,-18.439,32.154],2.892,4,opts)
  membrane(b,s,[-37.258,15.581,29.582],[-37.022,28.78,31.326],2.835,4,opts)
  if(at(b,s,-39.828,-26.336))beacon(b,-39.619,32.297,-26.174,Math.PI)
}

function sylviaPark(b,s,h){
  piers(b,s,[
    [45.909,-.466,10.608,h,.476,.69],[48.637,9.726,9.303,h,.59,.617],
    [60.645,10.117,9.104,12.761],[60.682,12.617,9.152,12.764]
  ],h)
  if(at(b,s,51.25,13.412))beacon(b,49.415,9.108,13.061,0)
  if(at(b,s,45.281,1.042))for(const d of [-1,1]){
    b.line(45.93+1.263*d,h-.329,.844-.366*d,48.623+1.263*d,h-.329,9.68-.369*d,
      .567,.291,cement,'pierFace')
  }
}

export function mainLineBridges(b){
  for(const name in mainLevels){
    const s=stations.get(name)[0],h=mainLevels[name]
    if(Math.hypot(b.cx-s.x,b.cz-s.z)>146+b.size*.71)continue
    b.at(s.x,0,s.z,s.yaw,()=>{
      for(const t of liftList[name]||[])tower(b,s,t,h)
      if(name==='Middlemore')middlemore(b,s,h)
      else if(name==='Pukekohe')pukekohe(b,s,h)
      else if(name==='Manurewa')manurewa(b,s,h)
      else sylviaPark(b,s,h)
    })
  }
}
