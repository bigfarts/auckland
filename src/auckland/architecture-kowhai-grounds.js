// The two strips visible below the outer glazing stop short of the
// garden walk. Root the low growth on the apron, clear of the doors.
import {gardens,axis,kowhaiID,kowhaiPoint,terrace,rim,terraceLevel} from './architecture-kowhai-plan.js'

export function kowhaiPlants(b,pot){
  const [x,z,a]=axis
  if(Math.abs(b.cx-x)>b.size*.5+10||Math.abs(b.cz-z)>b.size*.5+10)return
  if(!b.region.at(x,z)?.b?.some(r=>r[0]===kowhaiID&&gardens.unit(r)))return
  const beds=[
    [[-3.84,8.693],[-5.45,7.812],[-6.785,6.61],[-8.278,4.333]],
    [[4.07,8.51],[6.081,7.215],[7.451,6.063],[8.508,4.737],[9.413,2.956]]
  ]
  for(const bed of beds)for(let i=1;i<bed.length;i++){
    const [u,v]=bed[i-1],[r,t]=bed[i]
    const n=Math.ceil(Math.hypot(r-u,t-v)/.512)
    for(let j=0;j<n;j++){
      const q=(j+.5)/n,k=Math.sin(j*1.97+u*2.3)
      const X=u+(r-u)*q+.064*k,Z=v+(t-v)*q-.051*k
      const p=kowhaiPoint([X,Z])
      if(!b.covers(...p))continue
      const y=terraceLevel(X,Z)
      if(y==null)continue
      pot(b,p,y+.059,k<-.701?'astelia':'hebe',.511+.092*k,.421,
        [1.184+.156*k,1.129,.821],-a-Math.atan2(t-v,r-u),.362)
    }
  }
}

export function kowhaiApron(b){
  for(const tri of terrace){
    const uv=tri.flatMap(([x,y,z])=>[x/2.45,z/2.45])
    b.face('aggregate',0xc4c0b9,...tri,null,uv)
  }
  for(const [i,p] of rim.entries()){
    const q=rim[(i+1)%rim.length]
    b.face('paint',0x827b71,p,[p[0],24.52,p[2]],[q[0],24.52,q[2]],q)
  }
  if(b.level<2)seating(b)
}

// Stackable woven chairs and outdoor tables in the project photographs.
// Legs meet the sloping apron individually while the seats stay level.
// Keep the passage opposite the door free along both sides of the curve.
function seating(b){
  const frame=0xbdb7a9,canvas=0xd8d2c7
  const groups=[
    [3.13,-8.388,.055,[-1.42,.119,1.679]],
    [.347,-8.297,-.125,[-1.824,-.077,1.312]],
    [-2.641,-7.483,-.373,[-1.946,1.112]],
    [1.127,-5.209,.014,[-1.61,1.63]]
  ]
  function place(x,z,yaw,seat){
    const y=terraceLevel(x,z),s=Math.sin(yaw),c=Math.cos(yaw)
    b.at(x,y,z,yaw,()=>{
      if(seat){
        b.box(0,.44,0,.466,.042,.454,canvas,'paint',.67)
        b.at(0,.665,.248,0,()=>{
          b.box(0,0,0,.453,.436,.031,canvas,'paint',.788)
          if(!b.level)for(let i=-4;i<=4;i++){
            const y=i*.044
            b.face('paint',frame,[-.219,y,.017],[.219,y,.017],[.219,y+.009,.017],[-.219,y+.009,.017])
          }
        },.144)
        b.hit(0,.035,.479,.531)
      }else{
        b.box(0,.73,0,.701,.038,.716,0xded9d1,'paint',.618)
        b.hit(0,0,.692,.701)
      }
      for(const j of [-1,1])for(const k of [-1,1]){
        const u=j*(seat?.211:.276),v=k*(seat?.236:.285)
        const h=terraceLevel(x+u*c+v*s,z+v*c-u*s)-y
        const top=seat?.44:.727,t=seat?.028:.041
        if(!b.level)b.line(u,h-.009,v,u*.918,top,v*.911,t,t,frame)
        else{
          // Two outward faces on the smaller walking mesh.
          const p=u+j*t*.5,q=v+k*t*.5
          const a=[p,h,q],d=[p-j*t,h,q],e=[p,h,q-k*t]
          for(const [l,r] of j===k?[[d,a],[a,e]]:[[a,d],[e,a]])
            b.face('paint',frame,l,r,[r[0],top,r[2]],[l[0],top,l[2]])
        }
      }
    })
  }
  for(const [x,z,yaw,chairs] of groups){
    place(x,z,yaw,false)
    for(const a of chairs)place(x+.637*Math.sin(a),z+.637*Math.cos(a),a,true)
  }
}
