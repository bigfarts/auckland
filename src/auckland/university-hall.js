// Waipārūrū Hall, University of Auckland. The surveyed building is
// split into a pair of towers and the part of a common podium that
// projects beyond them. Survey IDs and corners are shared at every LOD.
// The two thin roof-return polygons on the third record follow the
// boundary of the adjacent towers. They aren't additional solid wings.
import {Vector2,ShapeUtils} from '../../vendor/three/three.module.js'
import {frame} from './architecture-frame.js'
import {edges,corners} from './roofs.js'
import {hallReception} from './university-hall-reception.js'

const northern=-813557415,southern=-1088389136,podium=-1167684912
const charcoal=0x31383c,zinc=0x8b9492,clay=0xa66148,brick=0x805448,terracotta=0xb55740
const shadow=0x25272a,iron=0x45494a,stone=0x757875,silver=0xb6bcb9,mist=0xb0b1ad,white=0xece9e2
const roof=0x484f53,plinth=0x505258,coping=0x31373b,floor=52.581
const datum=[1436.1,177.2,-Math.acos(.705241)]
function wall(b,e,salt){
 const f=frame(b,[e.x,e.z,-e.yaw],0)
 const plate=(l,r,y,h,d,tint,mode=18)=>{
   if(r-l<.008||h-y<.008)return
   if(mode===24&&!f.far){
     const p=(u,t)=>[e.x+e.nz*u+e.nx*d,t,e.z-e.nx*u+e.nz*d]
     b.face('archBrick',tint,p(l,y),p(r,y),p(r,h),p(l,h),[l,y,r,y,r,h,l,h])
   }else f.face(tint,[l,y,d],[r,y,d],[r,h,d],[l,h,d],mode)
 }
 const glass=(l,r,y,h,z,tint,form,bays,rows,token=salt)=>{
   if(r-l>.008)f.glass(tint,form,bays,rows,[l,y,z],[r,y,z],[r,h,z],[l,h,z],token)
 }
 function strip(l,r,a,h,d,c,tint){
   if(r>l+.006)f.box((l+r)*.5,a,(d+c)*.5,r-l,h-a,c-d,tint,tint,true)
 }
 function name(text,x,y,z,w,h,colour=white){
   if(b.level>1)return
   b.at(e.x,0,e.z,e.yaw,()=>b.label(text,x,y,z,w,h,colour,0x223141,'vinyl'))
 }
 return {...f,plate,glass,strip,name,w:e.w,near:b.level===0,salt}
}
// Vertically ribbed aluminium panels alternate with dark strips of
// glazing. The sawtooth returns and recesses are visible from the gully.
function fins(f,start,end,low,high,count,rows,blank=false){
 const pitch=(end-start)/count
 const reveal=Math.min(1.058,pitch*.338)
 const first=low+1.842
 for(let i=0;i<count;i++){
   const a=start+pitch*i,l=a+reveal,r=a+pitch
   f.glass(a,l,low,high,-.072,0x364148,5,1,rows,f.salt+i)
   f.face(iron,[a,low,-.073],[a,low,.091],[a,high,.091],[a,high,-.073])
   f.plate(l,r,low,first,.088,0x696e71)
   f.face(silver,[l,first,.109],[r,first,.279],[r,high,.279],[l,high,.109],25)
   f.face(0x666c6a,[r,first,.279],[r,first,-.074],[r,high,-.074],[r,high,.279])
   f.face(0x737774,[l,first,-.081],[l,first,.109],[r,first,.279],[r,first,-.081])
   f.face(zinc,[l,high,.109],[r,high,.279],[r,high,-.083],[l,high,-.083])
   f.face(iron,[l,low,.091],[l,low,-.073],[l,high,-.073],[l,high,.091])
   if(f.far)continue
   for(let j=1;j<rows;j++){
     const y=low+(high-low)*j/rows
     if(!(j%2))f.face(0x797f7d,[l,y-.021,.122],[r,y-.021,.292],[r,y+.021,.292],[l,y+.021,.122])
     f.plate(a,l,y-.145,y+.103,-.043,shadow)
   }
   if(!f.coarse){
     const n=Math.round((r-l)/.147)
     for(let k=1;k<n;k++){
       const u=l+(r-l)*k/n
       f.plate(u-.012,u+.009,first,high,.118+.17*k/n,0x777c79)
     }
   }
   // Edge return catching low sun.
   f.plate(l-.029,l+.013,low,high,.122,white)
 }
 if(blank)f.plate(end-.068,end,low,high,.103,iron)
}
function narrow(f,l,r,lo,h,n,rows,recess=false){
 const pitch=(r-l)/n
 const dy=(h-lo)/rows,glass=Math.min(1.118,pitch*.385)
 const body=recess?0x72463d:brick
 f.plate(l,r,lo,h,-.039,body,24)
 for(let i=0;i<n;i++){
   const u=l+pitch*(i+.5),a=u-glass*.5,b=u+glass*.5
   f.glass(a,b,lo,h,-.012,0x222932,5,1,rows,f.salt+i+17)
   f.plate(a-.158,a,lo,h,.031,recess?0x914439:terracotta)
   f.plate(b,b+.043,lo,h,.017,charcoal)
   if(!f.far){
     f.face(charcoal,[a,lo,-.023],[a,lo,.037],[a,h,.037],[a,h,-.023])
     f.face(shadow,[b,lo,.027],[b,lo,-.018],[b,h,-.018],[b,h,.027])
   }
   // Keep the uninterrupted brick band at every sill in the skyline
   // as well. In fine detail the head is recessed under a folded angle.
   for(let k=0;k<rows;k++){
     const y=lo+k*dy
     f.plate(a-.185,b+.099,y,y+dy*.222,.041,body,24)
     if(f.coarse)continue
     f.plate(a-.053,b+.044,y+.197*dy,y+.222*dy,.057,0x75544a)
     f.plate(a,b,y+.555*dy,y+.555*dy+.044,.022,0x373737)
     if(f.near&&y<65){
       f.face(0x4e4242,[a,y+dy,.041],[a,y+dy,-.022],[b,y+dy,-.022],[b,y+dy,.041])
     }
   }
 }
}
function topFacade(f,k,north,h){
 const {w}=f
 const n=north?14:12,a=floor-.023
 const face=north?6:7
 const end=north?5:6
 const front=north?0:14
 if(k===face||!north&&k===front){
   f.plate(0,w,a,h,-.122,charcoal)
   const run=k===front?w*.448:w-.067
   const start=run*.18
   f.plate(0,start,a,a+1.83,0,iron)
   f.plate(0,start,a+1.83,h,.094,silver,25)
   fins(f,start,run,a,h,6,n,true)
   if(k===front)narrow(f,run,w,a,h,7,n)
   if(!f.coarse){
     for(let j=1;j<31;j++){
       const u=start*j/31
       f.plate(u-.012,u+.007,a+1.818,h,.101,0x9c9e9d)
     }
     for(let j=2;j<n;j+=2){
       const y=a+(h-a)*j/n
       f.plate(0,start,y-.017,y+.026,.101,0x707573)
     }
   }
 }else if(k===face+1){
   const end=w-(north?3.858:2.716)
   narrow(f,0,end,a,h,north?7:5,n)
   f.plate(end,w,a,h,-.039,brick,24)
   if(north)badge(f,end+1.863,h-3.182)
 }else if(k===front){
   // Whitaker Place. The stair and service shafts mark the change of
   // module between the two brick bedroom ranges.
   const edge=w*.416
   narrow(f,0,edge-1.115,a,h,4,n)
   f.glass(edge-1.115,edge+1.782,a,h,-.041,charcoal,3,2,n)
   f.plate(edge+1.782,edge+3.316,a,h,.037,0xa73f37)
   narrow(f,edge+3.316,w,a,h,5,n,true)
 }else if(k===end){
   f.plate(0,1.316,a,h,.044,0x973a32)
   f.plate(1.316,w,a,h,.029,mist,25)
   if(!north)badge(f,3.057,h-4.351)
   if(!f.coarse)for(let j=1;j<n;j+=2){
     const y=a+(h-a)*j/n
     f.plate(.02,w,y,y+.047,.051,0x767676)
   }
 }else if(k===end-1||k===end-2){
   f.glass(0,w,a,h,-.039,charcoal,5,Math.round(w/2.457),n)
   f.plate(w-1.262,w,a,h,.028,0x9f3f33)
 }else if(!north&&(k===9||k===13)){
   narrow(f,0,w*.388,a,h,1,n)
   f.glass(w*.388,w*.553,a,h,-.028,charcoal,5,1,n)
   f.plate(w*.553,w,a,h,.016,silver,25)
   if(!f.coarse)for(let j=1;j<n;j+=2){
     f.plate(w*.553,w,a+(h-a)*j/n,a+(h-a)*j/n+.048,.032,0x999c9b)
   }
 }else if(north?k===1||k===8:k===0){
   const first=w*.19,last=w*.71
   narrow(f,0,last,a,h,Math.max(1,Math.round((last-first)/2.79)),n)
   f.glass(last,w,a,h,-.042,0x263539,5,1,n)
 }else if(!north&&(k===11||k===2)){
   f.plate(0,w,a,h,-.118,charcoal)
   fins(f,0,w,a,h,3,n)
 }else narrow(f,0,w,a,h,Math.max(1,Math.round(w/3.013)),n,true)
 f.plate(0,w,h-.082,h+.081,.047,coping)
}
function badge(f,u,y){
 f.plate(u-.592,u+.592,y-.126,y+1.495,.147,0x283649)
 f.plate(u-.524,u+.524,y+1.127,y+1.199,.171,silver)
 if(f.far)return
 for(const side of [-1,1]){
   f.face(white,[u,y-.181,.191],[u+side*.441,y+.056,.191],
     [u+side*.441,y+.844,.191],[u,y+.607,.191])
 }
 f.name('UNIVERSITY OF',u,y-.447,.19,2.562,.286)
 f.name('AUCKLAND',u,y-.946,.19,2.988,.524)
}

// The common room and sports hall form an almost continuous reflected
// screen over a dark concrete retaining wall alongside the motorway.
function court(f){
 const {w}=f,d=w*.79
 f.plate(0,w,27.89,39.152,-.037,plinth,22)
 f.plate(0,w,37.603,39.172,.027,charcoal)
 f.glass(0,d,39.094,floor,.041,0x2c3b3c,0,51,3,188)
 f.plate(d,w,39.094,floor,.169,clay,24)
 for(let i=0;i<3;i++){
   const x=d+2.396+i*4.387
   f.glass(x,x+1.873,39.084,50.215,.226,0x202120,5,1,4,41+i)
 }
 f.strip(0,w,floor-.223,floor+.132,-.064,.322,coping)
 if(f.far)return
 for(const x of [d*.384,d*.88]){
   f.strip(x-1.443,x+1.443,38.927,floor,-.02,.414,shadow)
   for(const k of [-1.305,1.305])f.strip(x+k-.105,x+k+.105,39.863,floor-.053,.356,.704,terracotta)
 }
 for(let i=0;i<43;i++){
   const x=(i+.012)*w/43
   f.plate(x,x+.086,27.98,37.572,.027,0x333736)
   if(i%3===2)f.plate(x,x+.624,37.951,38.081,.051,0x878480)
 }
 for(let i=0;i<=59;i++){
   const x=d*i/59
   f.plate(x-.043,x+.045,39.09,floor,.107,charcoal)
 }
 for(const y of [39.341,43.712,48.042])f.plate(0,d,y-.098,y+.015,.127,iron)
 for(let i=0;i<9;i++){
   const x=w-5.93+i*.541
   f.line([x,45.44,.212],[x+.971,47.834,.212],.073,0x633e39)
 }
 const end=w*.632,start=w*.409
 f.plate(start,end,33.231,38.875,.129,0x242724)
 for(const x of [start,end]){
   f.strip(x-.484,x+.484,32.334,39.321,.026,.834,0xa1a497)
 }
 if(f.coarse)return
 for(let i=0;i<27;i++){
   const y=34.161+i*.158
   f.plate(start,end,y,y+.068,.166,iron)
 }
 for(const h of [31.531,34.926])f.plate(0,w,h,h+.046,0,0x282926)
}
function entry(f,start,end,y,name,centre=(start+end)*.5){
 const w=end-start
 f.glass(start,end,y,floor,.017,0x273b42,16,Math.max(1,Math.round(w/2.817)),1,66)
 const n=Math.max(1,Math.round(w/1.546))
 for(let i=0;i<=n;i++){
   const x=start+i*w/n
   f.plate(x-.046,x+.046,y,floor,.093,charcoal)
 }
 f.plate(start,end,y+2.721,y+2.851,.092,charcoal)
 f.plate(start,end,y,y+.143,.086,coping)
 if(name){
   f.plate(centre-1.756,centre+1.756,y,y+2.846,.099,charcoal)
   f.glass(centre-1.667,centre+1.667,y+.096,y+2.679,.129,0x264147,16,2,1,518)
   f.strip(centre-.029,centre+.029,y+.09,y+2.69,.136,.199,iron)
   if(!f.coarse)for(const d of [-.139,.139]){
     f.line([centre+d,y+.759,.236],[centre+d,y+1.658,.236],.031,silver)
     for(const t of [.808,1.621])f.strip(centre+d-.023,centre+d+.023,y+t,y+t+.033,.14,.241,silver)
   }
 }
}
function road(b,e,f,pylon,north){
 const {w}=f
 const low=north?46.223:pylon?47.054:46.854
 const end=(x1,x2,v,d)=>{
   const x=(x1+x2)*.5,m=(d+v)*.5
   if(b.level<2)b.at(e.x,0,e.z,e.yaw,()=>{
     b.box(x,50.479,m,x2-x1,.171,d-v,0x393b39,'metal')
     if(!b.level){
       const number=Math.max(1,Math.round((x2-x1)/3.284))
       for(let j=0;j<number;j++){
         const u=x1+(x2-x1)*(j+.5)/number
         b.box(u,50.377,m,.198,.049,.214,0xe7dac4,'archLantern')
         const p=b.worldPoint(u,50.312,m)
         ;(b.canopyLights??=[]).push([p.x,p.z,p.y,p.y-46.93,e.yaw,.315])
       }
     }
   })
 }
 const a=pylon?2.812:2.873
 const d=north?.741:a
 if(!north){
   f.plate(0,w,37.284,47.261,-.034,plinth,22)
   if(pylon&&b.level<2)hallReception(b,e,low,floor)
   else entry(f,0,w,low,pylon,w-4.045)
   if(pylon&&!f.far){
     f.strip(w-6.059,w-2.028,46.614,47.084,-.052,.658,0x635f59)
     f.strip(w-5.757,w-2.329,47.079,47.089,.192,.628,0x373838)
     f.strip(w-6.059,w-2.028,47.038,47.086,.657,.669,zinc)
   }
   const canopy=pylon?w-8.1:0
   const x=pylon?-1.86:0
   f.strip(canopy,w,50.443,51.028,x,d,iron)
   end(canopy,w,0,d)
   if(pylon){
     f.name('Waipārūrū Hall',w-4.013,50.717,d+.017,3.383,.445)
     f.name('University of Auckland',w-1.394,50.716,d+.018,1.363,.172)
     f.name('35',w-.372,50.689,d+.019,.542,.449)
   }
 }else{
   f.plate(0,w,36.548,46.651,-.094,plinth,22)
   f.plate(0,w,low,floor,.013,brick,24)
   f.glass(.371,w-5.142,low+.39,floor-.641,.036,0x242f37,1,10,1,188)
   entry(f,w-5.142,w,low,true)
   f.strip(w-5.142,w,50.201,50.516,-.115,d,iron)
 }
 if(f.far)return
 for(let i=0;i<=Math.floor(w/3.581);i++){
   const x=pylon&&i===3?w-4.045:w*i/Math.floor(w/3.581)
   f.strip(x-.081,x+.081,low-.078,floor-.022,-.007,.167,zinc)
 }
}
function podiumFace(b,e,f,k,id){
 const {w}=f
 const north=id===northern
 if(id===podium&&k===0)return court(f)
 if(id===podium&&k===11||north&&k===0||id===southern&&k===14)return road(b,e,f,id===podium,north)
 // The underside of the tower wings and the inside of the dog-leg
 // retaining walls share a datum with the projecting podium.
 const solid=id===podium||north&&k>=6||id===southern&&(k===7||k===8)
 f.plate(0,w,28.67,floor-.662,-.14,solid?plinth:stone,22)
 if(!solid&&w>2.839)f.glass(0,w,43.634,floor,-.023,0x304044,1,Math.max(1,Math.round(w/1.858)),2,f.salt)
 else f.plate(0,w,45.704,floor,-.095,0x54565a)
 f.plate(0,w,floor-.447,floor+.069,.063,iron)
}

function roofPlane(b,points,h){
 const f=frame(b,[0,0,0],0)
 const tri=ShapeUtils.triangulateShape(points.map(([x,z])=>new Vector2(x,z)),[])
 const top=points.map(([x,z])=>[x,h,z])
 for(const [i,j,k] of tri)f.face(roof,top[k],top[j],top[i])
 for(let i=0;i<points.length;i++){
   const j=(i+1)%points.length
   const a=top[i],c=top[j]
   f.face(coping,[a[0],h-.162,a[2]],[c[0],h-.162,c[2]],c,a)
   if(!f.coarse)f.line(a,c,.059,zinc)
 }
}
function plant(b,north,h){
 const f=frame(b,datum,0)
 const box=(x,z,w,d,top)=>{
   const u=x-w*.5,v=z+d*.5
   f.box(x,h-.154,z,w,top-h+.154,d,0x34383b,0x414548)
   if(f.coarse)return
   for(let i=0;i<=w;i+=1.276)for(const a of [v,v-d]){
     f.line([u+i,h,a],[u+i,top+.037,a],.058,0x686966)
   }
   for(const a of [v,v-d])f.line([u,top+.061,a],[u+w,top+.061,a],.132,zinc)
 }
 if(north){
   box(84.272,7.57,26.716,7.572,102.578)
   box(78.362,5.25,15.24,4.452,102.872)
   f.box(75.871,102.838,4.968,4.113,.794,1.982,stone,silver)
   f.mast(76.37,103.449,5.44,5.48,zinc)
 }else{
   box(25.054,5.002,24.109,7.443,95.366)
   box(16.944,17.381,7.007,17.981,95.649)
   f.box(16.888,95.642,12.449,2.427,1.016,4.117,stone,silver)
 }
 // Outdoor fans follow the two grids in the 15 cm vertical photography.
 const axis=north?-.346:0
 const c=Math.cos(-datum[2]),s=Math.sin(-datum[2])
 const u=north?64.611:6.352,v=north?12.944:4.84
 const fan=frame(b,[datum[0]+c*u+s*v,datum[1]-s*u+c*v,datum[2]+axis],0)
 const n=north?3:4
 for(let j=0;j<3;j++){
   const l=(j-1)*3.31,d=n*1.202
   fan.box(l,h+.053,0,2.436,1.35,d,0x89908b,0xc6cbc8)
   fan.box(l,h+.084,0,2.529,.096,d+.138,charcoal)
   if(!fan.coarse)for(let k=0;k<n;k++)for(const a of [-.531,.531]){
     const y=h+1.419,z=1.202*(k-(n-1)*.5)
     const p=i=>[l+a+.435*Math.sin(i*Math.PI/5),y,z+.435*Math.cos(i*Math.PI/5)]
     for(let i=0;i<10;i++)fan.face(0x363a3a,[l+a,y,z],p(i),p(i+1))
   }
 }
 for(const k of [-1,1]){
   const d=north?2.581:3.231
   fan.line([-5.134,h+.81,k*d],[5.134,h+.81,k*d],.108,white)
   if(!fan.far)for(let i=0;i<6;i++)fan.line([i*2-5,h,k*d],[i*2-5,h+.823,k*d],.067,zinc)
 }
}
export function hallBuilding(b,m){
 const {id,r,s}=m
 if(id!==southern&&id!==northern&&id!==podium)return false
 const north=id===northern
 const h=id===podium?floor:north?99.362:92.132
 const ring=corners(r[1],s)
 edges(ring).forEach((e,k)=>{
   const f=wall(b,e,71+k*31)
   podiumFace(b,e,f,k,id)
   if(id!==podium)topFacade(f,k,north,h)
 })
 roofPlane(b,ring,h+.069)
 if(id!==podium)plant(b,north,h)
 return true
}
