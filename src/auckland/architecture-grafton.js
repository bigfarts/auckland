// The three-hinged reinforced-concrete arch at Grafton Gully. The scheme
// dimensions follow the City Engineer's published girder schedule. The
// modern ends, screen bays, markings and fixtures follow the current map.
import {deckLanes} from './terrain-lanes.js'
import {graftonLength as L,graftonFixtures,graftonGrade,graftonXY,kerb,step} from './architecture-grafton-plan.js'

const ft=.3048,unit=L/931,mid=553*unit,reach=157.5*unit,rise=84*ft
const sides=[-1,1],limestone=0xb5ad9c,stone=0xa1998b,shadow=0x7a756e,ledge=0xbfb6a5
const Y=u=>graftonGrade(u)+.052
const crown=Y(mid)-2.412
const point=(u,y,v)=>{
 const [x,z]=graftonXY(u,v)
 return [x,y,z]
}
const at=(u,h,v)=>point(u,Y(u)+h,v)
function owner(b,u){
 const [x,z]=graftonXY(u,0)
 if(b.level===3){b.cell(x,z);return true}
 return b.covers(x,z)
}
// Perimeter order is counter-clockwise facing down. The bundle stays
// in bridge coordinates, so both skyline and street builders agree.
function section(u,v,y,wide,deep,cut=0){
 const a=wide*.5,d=deep*.5
 return (cut?[[a,d-cut],[a-cut,d],[-a+cut,d],[-a,d-cut],[-a,-d+cut],[-a+cut,-d],
   [a-cut,-d],[a,-d+cut]]:[[a,d],[-a,d],[-a,-d],[a,-d]]).map(([x,z])=>point(u+x,y,v+z))
}
function join(b,a,c,col,top=false,mat='plaster',ao=1){
 for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length
   b.face(mat,col,a[j],a[i],c[i],c[j],null,ao===1?null:[ao,ao,1,1])
 }
 if(top)for(let i=1;i+2<c.length;i+=2)b.face(mat,col,c[i+2],c[i+1],c[i],c[0])
}
function block(b,u,v,y,h,w,d,col,mat='plaster'){
 join(b,section(u,v,y,w,d),section(u,v,y+h,w,d),col,true,mat)
}
// Sweep closed and open profiles along station, looking east. A profile
// ordered from low to high faces the south. A profile ordered from the
// south across to the north faces upwards.
function run(b,start,end,profile,colour,mat='plaster'){
 let a=null,d=null
 for(const [v,y,tone,id,ao=1] of profile){
   const p=point(start,y[0],v),q=point(end,y[1],v)
   if(a)b.face(id||mat,tone||colour,a,d,q,p,null,ao===1?null:[ao,ao,1,1])
   a=p;d=q
 }
}
function boxSpan(b,a,c,v,width,bottom,top,col,mat){
 const f=v+width*.5,r=v-width*.5
 run(b,a,c,[[r,bottom],[f,bottom,shadow],[f,top],[r,top],[r,bottom]],col,mat)
}
const skirt=(b,a,c,v,width,low,high,col,mat)=>boxSpan(b,a,c,v,width,[Y(a)+low,Y(c)+low],[Y(a)+high,Y(c)+high],col,mat)
const archY=u=>{
 const s=(u-mid)/reach
 const t=Math.abs(s)
 const d=(5.5+4.25*Math.sin(Math.PI*t)+.5*t)*ft*Math.hypot(1,2*s*rise/reach)
 const y=crown-rise*s*s
 return {low:y-d*.5,high:y+d*.5,half:(4+7*t/12)*ft*.5}
}
function arch(b){
 const count=b.level===3?48:96
 for(let i=0;i<count;i++){
   const u=mid+reach*(2*i/count-1),v=mid+reach*(2*(i+1)/count-1)
   if(!owner(b,(u+v)/2))continue
   const a=archY(u),c=archY(v)
   for(const sign of sides){
     const x=sign*3.223
     const q=(n,h,k,side)=>point(n,h[k],x+side*h.half)
     const A=q(u,a,'low',1),B=q(v,c,'low',1),C=q(v,c,'high',1),D=q(u,a,'high',1)
     const E=q(u,a,'low',-1),F=q(v,c,'low',-1),G=q(v,c,'high',-1),H=q(u,a,'high',-1)
     b.face('plaster',limestone,A,B,C,D,null,[.83,.83,1,1])
     b.face('plaster',limestone,F,E,H,G,null,[.83,.83,1,1])
     b.face('plaster',ledge,D,C,G,H)
     b.face('plaster',shadow,E,F,B,A)
     if(b.level<2)for(const k of sides){
       const d=x+k*(a.half+.012),e=x+k*(c.half+.012)
       const m=point(u,a.low,d),n=point(v,c.low,e),o=point(v,c.low+.092,e),p=point(u,a.low+.092,d)
       b.face('pierFace',stone,m,n,o,p)
     }
   }
 }
 // The spandrel columns narrow approaching the hinge. The last few
 // metres are carried directly on the reinforced crown.
 for(let i=1;i<16;i++){
   const u=mid+reach*(i-8)/8
   if(!owner(b,u))continue
   const y=Y(u),q=archY(u)
   for(const v of [-3.223,3.223]){
     if(y-1.18>q.high){
       const w=.518+Math.abs(i-8)*.042
       join(b,section(u,v,q.high-.56,w,1.041),section(u,v,y-.84,w*.86,.947),limestone)
       if(b.level<3)haunch(b,u,v,y-1.14,w*.86,.94,1.28,.703)
     }
   }
   if(Math.abs(i-8)>2){
     block(b,u,0,q.high-1.28,.927,1.031,5.58,stone)
     if(b.level<2)block(b,u,0,q.high-.398,.139,1.144,5.57,ledge)
   }
 }
 if(owner(b,mid))for(const v of [-3.223,3.223])block(b,mid,v,crown-.921,1.819,.148,1.302,shadow)
}
// Curved reinforced fillets rather than a square joint between columns
// and girders. Both the longitudinal girders and transverse ties use it.
function haunch(b,u,v,top,w,d,length,h){
 const n=b.level===0?6:3
 for(const s of sides){
   let p=null
   for(let j=0;j<=n;j++){
     const t=Math.PI*.5*j/n
     const x=u+s*(w*.5-.013+length*(1-Math.cos(t))),y=top-h*(1-Math.sin(t))
     const q=[point(x,y,v+d*.5),point(x,y,v-d*.5),point(x,top+.06,v-d*.5),point(x,top+.06,v+d*.5)]
     if(p){
       if(s>0){
         b.face('plaster',stone,p[0],q[0],q[3],p[3])
         b.face('plaster',stone,q[1],p[1],p[2],q[2])
         b.face('plaster',shadow,p[1],q[1],q[0],p[0])
       }else{
         b.face('plaster',stone,q[0],p[0],p[3],q[3])
         b.face('plaster',stone,p[1],q[1],q[2],p[2])
         b.face('plaster',shadow,p[0],q[0],q[1],p[1])
       }
     }
     p=q
   }
 }
}


// Surveyed openings accommodate Grafton Road, the two SH16 portals
// and the paths in the two cemeteries below the original 75 ft girders.
const bents=[
 [10.6,67.7],[22.1,66.1],[29.4,65.4],[36.6,63.3],[43.72,62.2],[52.25,61],
 [60,60],[67.6,59],[75.3,58],[83.22,56],[90.91,53],[101.5,48],[108,44],
 [224.6,43.7],[231.5,48],[246.35,50.8],[254.6,54.8],[269.46,57.8]
]
const yaw=-Math.atan2(404.15-229.8,1456.5-1233.7)
function foot(b,u,v,w,d){
 if(b.level<2)b.hit(...graftonXY(u,v),w,d,yaw)
}
function approaches(b){
 for(const [u,base] of bents){
   if(!owner(b,u))continue
   const y=Y(u),depth=u<40?1.447:u<108||u>250?1.998:2.265
   const w=u<108?.918:1.013
   for(const v of [-3.224,3.224]){
     join(b,section(u,v,base,w*1.18,1.1),section(u,v,y-.92,w,.94),limestone)
     foot(b,u,v,w*1.18,1.1)
     if(b.level<3)haunch(b,u,v,y-depth,w,.973,1.11,1.36)
     if(b.level<2)block(b,u,v,base,.916,w*1.37,1.27,stone)
   }
   const top=y-depth+.102
   block(b,u,0,top,depth-.526,w,5.73,stone)
   if(b.level<3){
     for(const v of sides){
       let f=null
       for(let j=0;j<=6;j++){
         const t=Math.PI*.5*j/6
         const a=v*(2.727-2.716*(1-Math.cos(t))),k=top-1.555*(1-Math.sin(t))
         const p=[point(u-w*.5,k,a),point(u+w*.5,k,a),point(u+w*.5,top+.008,a),point(u-w*.5,top+.008,a)]
         if(f){
           b.face('pierFace',stone,f[0],p[0],p[3],f[3])
           b.face('pierFace',stone,p[1],f[1],f[2],p[2])
           b.face('pierFace',shadow,f[0],f[1],p[1],p[0])
         }
         f=p
       }
     }
   }
 }
 for(const s of sides){
   const u=mid+s*166.5*unit
   if(!owner(b,u))continue
   const y=Y(u),middle=y-11.15,base=s<0?36:40
   const cut=b.level<3?.638:0
   // Deep, splayed solid abutments, with a moulded pair of engaged
   // shafts at either end to stiffen the springing.
   join(b,section(u,0,base,4.89,8.984,cut),section(u,0,middle-1.154,4.737,8.881,cut),stone)
   join(b,section(u,0,middle-1.154,4.821,8.946,cut),section(u,0,middle,4.203,7.985,cut),limestone,true)
   join(b,section(u,0,middle,3.924,7.723),section(u,0,y-1.14,3.688,7.243),limestone,true)
   foot(b,u,0,4.73,8.83)
   if(b.level<3){
     block(b,u,0,middle-1.291,.217,4.811,8.972,ledge)
     block(b,u,0,y-2.397,.295,4.132,7.55,ledge)
     for(const a of sides)for(const c of sides){
       const k=u+a*1.79,v=c*3.457
       for(const [h,g,r,t] of [[middle,.581,.736,.723],[middle+.581,.199,.618,.533],
         [middle+.774,6.9,.522,.441],[middle+7.657,.264,.461,.526],[middle+7.914,.699,.554,.714]]){
         b.pipe(point(k,h,v),point(k,h+g,v),r,ledge,'plaster',t,b.level?8:14)
       }
     }
   }
 }
 // Retaining faces meet the short ramp slabs at either end.
 for(const [u,base] of [[.133,68.68],[L+.377,59.5]])if(owner(b,u))block(b,u,0,base,Y(u)-base-.279,.702,10.282,stone)
 const limits=[0,10.6,22.1,29.4,36.6,43.72,52.25,60,67.6,75.3,83.22,90.91,101.5,
    108,386.5*unit,719.5*unit,224.6,231.5,246.35,254.6,269.46,L]
 for(let i=1;i<limits.length;i++){
   const m=limits[i-1],n=limits[i],open=n-m>80
   const depth=open?1.18:n<40?1.447:m<108||n>250?1.998:2.265
   const count=open?10:1
   for(let j=0;j<count;j++){
     const a=m+(n-m)*j/count,c=m+(n-m)*(j+1)/count
     if(!owner(b,(a+c)*.5))continue
     for(const v of [-3.224,0,3.224]){
       if(b.level===3&&v===0)continue
       skirt(b,a,c,v,.962,-depth,-.39,stone)
       if(!open&&b.level<2)skirt(b,a,c,v,1.092,-.827,-.733,shadow)
     }
   }
 }
}
function cantilever(b,u){
 const y=Y(u)
 for(const s of sides){
   const p=v=>[point(u-.077,y-.347,s*v),point(u+.077,y-.347,s*v)]
   const a=p(3.635),c=p(5.335)
   const d=a.map(([x,_,z])=>[x,y-.937,z]),e=c.map(([x,_,z])=>[x,y-.488,z])
   b.face('pierFace',stone,a[0],c[0],e[0],d[0])
   b.face('pierFace',stone,c[1],a[1],d[1],e[1])
   b.face('pierFace',shadow,d[0],d[1],e[1],e[0])
 }
}
const chalk=0xcfcdbc,yellow=0xe3b743
function deck(b,a,c){
 const far=b.level===3
 const h=Y(a),l=Y(c)
 const strip=(from,to,y,col,id,t=4.65,ao=1)=>{
   const uv=[from/t,a/t,from/t,c/t,to/t,c/t,to/t,a/t]
   b.face(id,col,point(a,h+y,from),point(c,l+y,from),point(c,l+y,to),point(a,h+y,to),uv,ao===1?null:[ao,ao,1,1])
 }
 strip(kerb,-kerb,0,far?0x666564:0xe7e5de,'bridgeRoad')
 if(!far)deckLanes(b,kerb,-kerb,kerb,2)
 strip(-5.499,5.499,-.359,shadow,'plaster')
 for(const s of sides){
   const v=s*kerb,m=s*5.499
   strip(s===1?m:v,s===1?v:m,step,far?0xaaa89f:0xbfbab0,'path',2.8,s===1?.66:.91)
   run(b,a,c,(s>0?[[m,[h-.36,l-.36]],[m,[h+step,l+step]]]:[[m,[h+step,l+step]],[m,[h-.36,l-.36]]]),limestone,'kerb')
   if(far)continue
   run(b,a,c,s<0?[[v,[h-.013,l-.013]],[v,[h+step,l+step]]]:[[v,[h+step,l+step]],[v,[h-.013,l-.013]]],0xb7b3a8,'kerb')
   strip(s*.134+.049,s*.134-.049,.007,yellow,'stripe',3.07)
   // Stone kerb, channel and concrete jointing.
   const t=v+s*.087
   strip(t+.082,t-.082,step+.004,0xcec8ba,'kerb',2.1)
   strip(v-s*.132+.115,v-s*.132-.115,.007,0x78726a,'kerb',1.7)
   if(b.level===0){
     const slot=(y,z,w,o)=>b.face('stripe',0x645e56,at(a,y,z),at(a+w,y,z),at(a+w,y,o),at(a,y,o))
     slot(step+.007,Math.max(m,v),.013,Math.min(m,v))
   }
   skirt(b,a,c,m,.107,-.284,-.172,ledge)
 }
 if(b.level<2)cantilever(b,a)
}


const iron=0x555b5d,steel=0x89908f,silver=0xb2b7b3
const axis=Math.atan2(404.15-229.8,1456.5-1233.7)
const normal=(s,t)=>({x:-Math.sin(axis)*s*Math.cos(t),y:Math.sin(t),z:Math.cos(axis)*s*Math.cos(t)})
// Rolled steel hoops with an inward-curving glass screen and exposed
// longitudinal capping rail. Profiles have smooth normals on the glass
// only, so a moving reflection slides over rather than steps at each rib.
function panel(u,s,t,r=0){
 return at(u,1.359+(1.849+r)*Math.sin(t),s*(3.757+(1.675+r)*Math.cos(t)))
}
function hoop(b,a,s,edge){
 const n=b.level===0?14:b.level===1?9:5
 const w=edge?.064:.04
 let last
 for(let i=0;i<=n;i++){
   const t=Math.PI*.5*i/n
   const row=[panel(a-w,s,t,-.067),panel(a+w,s,t,-.067),panel(a+w,s,t,.045),panel(a-w,s,t,.045)]
   if(last){
     const mask=b.level===0?4:2
     for(let j=0;j<4;j+=4/mask){
       const k=(j+1)%4
       b.face('pierFace',j===2?steel:j===0?iron:0x646e70,last[j],last[k],row[k],row[j])
     }
   }
   last=row
 }
 if(!b.level){
   for(const t of [.129,.749,1.365]){
     const u=a+(a===L?-.029:.029)
     b.pipe(panel(u,s,t,-.083),panel(u,s,t,-.062),.017,silver,'paint',.017,6)
   }
   b.face('pierFace',iron,...last)
 }
}
function screen(b,a,c,s,start,end){
 const n=b.level===0?14:b.level===1?9:5
 let p=panel(a,s,0),q=panel(c,s,0),m=normal(s,0)
 for(let j=1;j<=n;j++){
   const t=Math.PI*.5*j/n
   const r=panel(c,s,t),k=panel(a,s,t),o=normal(s,t)
   if(s>0)b.face('balustrade',0xb4dcdb,p,q,r,k,null,null,[m,m,o,o])
   else b.face('balustrade',0xb4dcdb,q,p,k,r,null,null,[m,m,o,o])
   p=k;q=r;m=o
 }
 hoop(b,a,s,start)
 if(end)hoop(b,c,s,true)
 if(b.level===0){
   // Stainless internal saddles and a dark elastomeric joint.
   for(const j of [.533,1.071]){
     const t=j+.0076
     b.face('pierFace',steel,panel(a,s,j,.006),panel(c,s,j,.006),panel(c,s,t,.006),panel(a,s,t,.006))
   }
   b.line(...at(a,3.234,s*3.764),...at(c,3.234,s*3.764),.031,.044,silver)
 }
 skirt(b,a,c,s*3.767,.136,3.121,3.218,steel,'paint')
}
function parapet(b,a,c,s,start,end){
 const v=5.405*s,open=c<=start
 if(b.level===3){
   b.face('paint',stone,at(a,.045,v),at(c,.045,v),at(c,.544,v),at(a,.544,v))
   b.face('paint',stone,at(a,.544,v),at(c,.544,v),at(c,.045,v),at(a,.045,v))
   b.line(...at(a,1.307,v),...at(c,1.307,v),.177,.24,ledge)
   if(!open){
     b.line(...at(a,3.167,s*3.77),...at(c,3.167,s*3.77),.125,.192,0x8d9a9b)
     b.line(...at(a,1.341,v),...at(a,2.748,s*4.938),.089,.089,steel)
     b.line(...at(a,2.748,s*4.938),...at(a,3.18,s*3.767),.089,.089,steel)
   }
   return
 }
 skirt(b,a,c,v,.204,step-.03,.449,0xc1bdb1)
 skirt(b,a,c,v,.258,1.267,1.384,0xbdbcb2)
 const u=a===0?.093:a
 block(b,u,v,Y(u)+.219,1.158,.135,.203,0xb4b6af,'paint')
 if(b.level===0){
   const t=s*5.329
   skirt(b,a,c,t,.025,1.219,1.274,0x737775,'paint')
   skirt(b,a,c,t,.044,.438,.461,0xa6a49b,'paint')
   block(b,u,5.26*s,Y(u)+.294,1.017,.088,.094,steel,'paint')
   if(!open)for(const side of [-1,1]){
     block(b,u,5.393*s+side*.112,Y(u)+1.222,.181,.173,.087,steel,'paint')
     for(const j of [-1,1]){
       const y=Y(u)+1.318
       b.pipe(point(u+j*.059,y,5.393*s+side*.148),point(u+j*.059,y,5.393*s+side*.173),.016,iron,'paint',.016,6,false)
     }
   }
 }
 const n=Math.max(2,Math.round((c-a)/(b.level===2?.368:.171)))
 const w=b.level===2?.103:.063,d=b.level?.041:.053
 for(let j=1;j<n;j++){
   const k=a+j*(c-a)/n,r=v+s*d,f=v-s*d
   const l=Y(k)+.447,h=Y(k)+1.275
   const id='pierFace',col=0xb5b6af
   b.face(id,col,point(k-w*.5,l,f),point(k+w*.5,l,f),point(k+w*.5,h,f),point(k-w*.5,h,f),null,[.83,.83,.69,.69])
   if(b.level===2)continue
   b.face(id,col,point(k+w*.5,l,r),point(k-w*.5,l,r),point(k-w*.5,h,r),point(k+w*.5,h,r),null,[.9,.9,.75,.75])
   for(const o of sides){
     const x=k+o*w*.5
     b.face(id,0x999c96,point(x,l,r),point(x,l,f),point(x,h,f),point(x,h,r),null,[.8,.8,.72,.72])
   }
 }
 if(!open)screen(b,a,c,s,a===start,c===end)
}
const bronze=0x46504b,patina=0x616a62,brass=0x73664d
function lamp(b,u,v,y){
 const base=Y(u)
 if(b.level>=2){
   b.line(...point(u,base+.197,v),...point(u,y-.19,v),.137,.139,bronze)
   block(b,u,v,y-.188,.405,.424,.428,0xb3aea2,'archLantern')
   block(b,u,v,y+.218,.151,.629,.629,bronze,'paint')
   return
 }
 const n=b.level===0?14:8
 block(b,u,v,base-.331,.351,1.177,.668,limestone)
 block(b,u,v,base,1.379,.61,.51,0xc2bdaf)
 block(b,u,v,base+1.318,.124,.781,.622,0xaca69d)
 const lathe=(a,g,r,t,col,mat='paint')=>b.pipe(point(u,a,v),point(u,g,v),r,col,mat,t,n,false)
 lathe(base+1.382,base+1.524,.191,.191,patina)
 lathe(base+1.515,base+1.691,.16,.102,bronze)
 lathe(base+1.665,y-.592,.107,.077,patina)
 lathe(y-.697,y-.619,.116,.125,brass)
 lathe(y-.642,y-.493,.127,.084,bronze)
 // Horseshoe bracket, spun hood and a rounded, opal lens.
 for(const s of sides){
   let p=point(u,y-.504,v)
   for(let j=1;j<=6;j++){
     const t=Math.PI*.5*j/6
     const q=point(u,y-.163-.341*Math.cos(t),v+s*.339*Math.sin(t))
     b.line(...p,...q,.038,.044,bronze)
     p=q
   }
   b.line(...p,...point(u,y+.244,v+s*.339),.041,.041,bronze)
 }
 lathe(y-.247,y-.225,.006,.112,0xaea995,'archLantern')
 lathe(y-.225,y-.165,.112,.173,0xb8b19e,'archLantern')
 lathe(y-.165,y-.101,.173,.196,0xcac1ad,'archLantern')
 lathe(y-.101,y+.196,.196,.207,0xc2bba6,'archLantern')
 lathe(y+.19,y+.219,.243,.262,brass)
 lathe(y+.218,y+.224,.228,.409,bronze)
 lathe(y+.219,y+.256,.409,.409,patina)
 lathe(y+.256,y+.608,.409,.031,bronze)
 lathe(y+.609,y+.683,.039,.027,brass)
 lathe(y+.681,y+.74,.027,.002,patina)
 if(!b.level){
   lathe(y+.242,y+.269,.409,.386,0x908b73)
   lathe(y+.557,y+.591,.095,.073,patina)
   for(const j of [-1,1])for(const k of [-1,1]){
     b.pipe(point(u+j*.136,base+1.433,v+k*.135),point(u+j*.136,base+1.495,v+k*.135),.026,bronze,'paint',.026,6)
   }
 }
}


// Green sharrow panels, measured in the current vertical photography.
function sharrow(b,u,d){
 const p=(a,c,h=.014)=>at(u+d*a,h,d*(c-1.87))
 const col=0xdbded4
 b.face('stripe',0x448264,p(-1.41,.647),p(1.41,.647),p(1.41,-.647),p(-1.41,-.647))
 const bar=(a,c,t,v,w=.076)=>{
   const r=w*.5/Math.hypot(t-a,v-c),x=(v-c)*r,z=(a-t)*r
   b.face('stripe',col,p(a-x,c-z,.019),p(t-x,v-z,.019),p(t+x,v+z,.019),p(a+x,c+z,.019))
 }
 for(const a of [.649,1.024]){
   bar(a-.202,-.462,a+.096,.037,.116)
   bar(a-.202,.462,a+.096,-.037,.116)
 }
 for(const a of [-.967,.029])for(let j=0;j<12;j++){
   const pt=q=>[a+.281*Math.sin(q*Math.PI/6),.231+.239*Math.cos(q*Math.PI/6)]
   bar(...pt(j),...pt(j+1),.066)
 }
 bar(-.943,.214,-.593,-.243)
 bar(-.943,.214,-.423,.214)
 bar(-.423,.214,-.18,-.204)
 bar(-.18,-.204,-.638,-.204)
 bar(-.423,.214,-.677,-.346)
 bar(-.821,-.343,-.52,-.343)
 bar(.029,.213,-.254,-.432)
 bar(-.337,-.426,-.146,-.426)
}
function speedBoard(b,u,v){
 const [x,z]=graftonXY(u,v)
 const y=Y(u)+step
 b.at(x,y,z,-Math.PI*.5-axis,()=>{
   b.pipe([0,-.033,0],[0,2.422,0],.033,0xaeaead,'metal',.031,8)
   b.pipe([0,2.213,.049],[0,2.213,.068],.312,0x848686,'metal',.312,b.level?14:22)
   b.label({type:'speed',msg:'30'},0,2.213,.071,.628,.628,0xefede0,0x19483b,'traffic')
   if(!b.level)for(const h of [2.128,2.309])b.box(0,h,.027,.346,.033,.047,steel,'metal')
 })
}
const stations=[0,10.61,20.4,31.65,...graftonFixtures.filter(([u,v])=>v<0).map(p=>p[0]),L]
export function graftonBridge(b){
 if(b.level!==3&&(b.cx<1193||b.cx>1500||b.cz<189||b.cz>446))return
 arch(b)
 approaches(b)
 for(let j=1;j<stations.length;j++){
   const a=stations[j-1],c=stations[j]
   const n=Math.max(2,Math.round((c-a)/(b.level===3?6.4:2.105)))
   for(let k=0;k<n;k++){
     const u=a+(c-a)*k/n,v=k+1===n?c:a+(c-a)*(k+1)/n
     if(!owner(b,(u+v)/2))continue
     deck(b,u,v)
     for(const sign of sides)parapet(b,u,v,sign,sign<0?31.65:20.4,L)
   }
 }
 for(const [u,v,y] of graftonFixtures)if(owner(b,u))lamp(b,u,v,y)
 if(b.level<2){
   if(owner(b,5.7))for(const s of sides)speedBoard(b,5.7,s*5.18)
   if(owner(b,50.2))sharrow(b,50.2,-1)
   for(const u of [111.1,213.74])if(owner(b,u))for(const d of sides)sharrow(b,u,d)
 }
}

// The short ramp ways fan out to the edges of the two cemetery paths.
// The inner edge follows the road even where the two original ways diverge.
export function graftonApron(b,segment){
 const east=segment.a.span.u<segment.b.span.u
 const a=(east?segment.a:segment.b).span,c=(east?segment.b:segment.a).span
 const road=segment.route.k<10
 const A=a.top+.052,B=c.top+.052
 const strip=(id,col,v,z,l,r,h=0)=>{
   const w=road?4.65:2.8
   b.face(id,col,point(a.u,A+h,v),point(c.u,B+h,z),point(c.u,B+h,r),point(a.u,A+h,l),
     [v/w,a.u/w,z/w,c.u/w,r/w,c.u/w,l/w,a.u/w])
 }
 const la=Math.min(a.outer,a.inner),ra=Math.max(a.outer,a.inner)
 const lc=Math.min(c.outer,c.inner),rc=Math.max(c.outer,c.inner)
 strip(road?'bridgeRoad':'path',road?0xe7e5de:0xc3bdb2,ra,rc,la,lc)
 if(road){
   deckLanes(b,kerb,-kerb,kerb,2)
   for(const s of sides){
     const x=(ra+la)*.5+s*.134,z=(rc+lc)*.5+s*.134
     strip('stripe',yellow,x+.049,z+.049,x-.049,z-.049,.007)
   }
 }else{
   const v=a.outer,w=c.outer,s=Math.sign(v)
   const x=a.inner+s*.087,z=c.inner+s*.087
   strip('kerb',0xcec8ba,x+.082,z+.082,x-.082,z-.082,.006)
   b.line(...point(a.u,A+.096,v),...point(c.u,B+.096,w),.214,.239,limestone,'plaster')
   for(const h of [.243,1.177])b.line(...point(a.u,A+h,v),...point(c.u,B+h,w),.104,.175,ledge,'paint')
   const n=Math.ceil((c.u-a.u)/.16)
   for(let j=0;j<n;j++){
     const f=j/n,u=a.u+(c.u-a.u)*f,y=A+(B-A)*f,vv=v+(w-v)*f
     block(b,u,vv,y+.181,.992,j%11?.067:.11,.103,0xb4b5ac,'paint')
   }
   if(segment.end){
     const p=segment.b.span
     block(b,p.u,p.outer,p.top,.147+1.184,.225,.238,ledge)
   }
 }
 for(const [l,r] of [[la,lc],[ra,rc]]){
   b.face('pierFace',stone,point(a.u,A,l),point(c.u,B,r),point(c.u,B-1.384,r),point(a.u,A-1.384,l))
 }
 strip('plaster',shadow,la,lc,ra,rc,-1.381)
}
