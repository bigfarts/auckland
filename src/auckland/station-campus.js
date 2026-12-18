import {stationStrip} from './night-lamps-strips.js'
import {ShapeUtils,Vector2} from '../../vendor/three/three.module.js'
import {stationInterior} from './station-chambers.js'
import {sign} from './station-furniture.js'
import {stationLetters} from './station-entrance-details.js'
import {owns} from './station-eastern-kit.js'
import {manukau as s,mitAtrium} from './station-manukau-access.js'

// MIT Manukau and the rail interchange share a single envelope.
// The diamond braces pass outside the sun louvres all the way to the
// entry canopy. The taller central ridge is the roof of the atrium.
const at=(b,u,v)=>owns(b,s,u,v)
const bone=0xe6e2d9,iron=0x303536,charcoal=0x1d2123
const grey=0x8b9495,glass=0x4c616d,silver=0xb6bdba
const timber=0x915e3a,sand=0xbc976b,amber=0xffeed4
const base=34.592,step=4.016,roof=base+step*5
const outer=[
  [53.615,-24.452],[131.915,-24.632],[116.227,59.417],[97.253,56.441],
  [102.532,27.187],[93.934,27.187],[93.934,35.847],[56.757,35.954],
  [56.688,-3.733],[53.616,-3.733]
]
const voidEdge=[[65.241,-3.652],[106.247,-3.652],[102.443,16.977],[65.241,16.977]]
const crown=[[59.327,-10.32],[121.212,-10.32],[116.018,20.242],[59.327,20.242]]
const poly=a=>a.map(([u,v])=>new Vector2(u,v))
function ring(outline,hole){
  const p=[...outline,...hole]
  return ShapeUtils.triangulateShape(poly(outline),[poly(hole)]).map(t=>t.map(i=>p[i]))
}
const decks=ring(outer,voidEdge),stage=ring(crown,voidEdge)
function plates(b,triangles,y,color,top,id='pierFace'){
  for(const p of triangles){
    const [[x,z],[u,v],[l,r]]=p
    if(!at(b,(x+u+l)/3,(z+v+r)/3))continue
    const flip=((u-x)*(r-z)-(l-x)*(v-z)>0)===top
    const q=flip?[p[2],p[1],p[0]]:p
    b.face(id,color,...q.map(([u,v])=>[u,y,v]),null,q.flatMap(([u,v])=>[u*.51,v*.51]))
  }
}
function onEdge(b,a,c,n,build){
  const [l,r]=a,[u,v]=c,dx=u-l,dz=v-r
  const yaw=Math.atan2(-dz,dx),w=Math.hypot(dx,dz)/n
  for(let i=0;i<n;i++){
    const t=(i+.5)/n,x=l+dx*t,z=r+dz*t
    if(at(b,x,z))b.at(x,0,z,yaw,()=>build(w,i))
  }
}
function curtain(b,l,r,a,c,z,columns,floors,key,colour=glass){
  const u=512,v=128*key
  b.face('urbanGlass',colour,[l,a,z],[r,a,z],[r,c,z],[l,c,z],
    [u,v,u+columns,v,u+columns,v+floors,u,v+floors],[.791,.791,.96,.96])
}
function diamonds(b,w,side){
  const h=roof-base,r=w*.5
  const angle=(x,y,u,v)=>{
    b.line(x,y,1.287,u,v,1.287,.463,.423,bone,'paint')
    if(b.level===2)return
    b.line(x,y,1.522,u,v,1.522,.322,.059,0xf4efe4,'metal')
    if(!b.level)b.line(x,y,1.063,u,v,1.063,.509,.054,silver,'metal')
  }
  const joint=base+h*.5
  for(const d of [-1,1]){
    angle(0,base+.082,d*r,joint)
    angle(d*r,joint,0,roof-.13)
  }
  b.box(0,base+.122,1.273,.829,.311,.578,bone,'metal')
  b.box(r,joint,1.301,.661,.705,.485,bone,'metal')
  if(b.level<2){
    for(const z of [1.579,1.007]){
      b.box(r,joint,z,.578,.513,.057,0xbabbb5,'metal')
      if(!b.level)for(let k of [-1,1])for(let t of [-1,1]){
        b.box(r+k*.171,joint+t*.183,z+.043,.063,.063,.041,iron,'metal')
      }
    }
    for(let j=0;j<5;j++){
      const y=base+j*step
      b.box(0,y+.214,.617,w,.157,.637,iron,'metal')
      b.box(0,y+.372,.879,w,.064,.077,silver,'metal')
      const n=b.level===1?5:9
      for(let k=1;k<=n;k++){
        if(j===0&&k<n*.57)continue
        const top=y+.416+(step-.421)*(k-.51)/n
        b.box(0,top,.883,w,b.level?.134:.082,.318,charcoal,'metal')
        if(!b.level)b.box(0,top+.046,1.021,w,.023,.051,steelGrey,'metal')
      }
      if(!b.level)for(let x of [-1,0,1]){
        const u=x*w*.316
        b.box(u,y+step*.5,.796,.072,step,.268,iron,'metal')
      }
    }
  }
  // Repeated white steel columns at the actual structural grid.
  const y=side===1?28.74:28.531
  b.box(0,(base+y)*.5,1.176,.718,base-y+.843,.71,0xc0bcb3,'pierFace')
  b.box(0,base-.13,1.277,.916,.418,.936,iron,'metal')
  if(b.level<2)b.box(0,y+.25,1.18,.787,.763,.783,0x77736d,'pierFace')
}
const steelGrey=0x585f61
function blockLetter(b,text,x,y,z,w,h){
  sign(b,'letters',text,0,x,y-.023,z,w,h)
  sign(b,'letters',text,1,x,y,z+.052,w,h)
}
function campusName(b,z){
  b.box(0,44.346,z,6.18,18.866,.31,0x222e34,'metal')
  blockLetter(b,'MANUKAU',0,46.41,z+.201,4.995,.972)
  blockLetter(b,'INSTITUTE OF',0,45.287,z+.201,5.35,.922)
  blockLetter(b,'TECHNOLOGY',0,44.164,z+.201,5.39,.964)
  blockLetter(b,'Te Whare Takiura',0,42.872,z+.201,4.454,.538)
  blockLetter(b,'o Manukau',0,42.228,z+.201,3.579,.537)
}
function campusPerimeter(b){
  // Return of the corner verandah over the Davies Avenue doors.
  if(at(b,133.918,-26.497)){
    b.at(131.915,base-.269,-24.632,-.004,()=>{
      b.box(2.47,0,-2.389,5.202,.206,5.051,iron,'metal')
      b.box(2.453,-.127,-2.274,5.117,.077,4.815,timber,'paint')
      b.box(2.441,-.017,-4.881,5.454,.379,.233,charcoal,'metal')
      b.box(4.964,-.022,-2.374,.237,.391,5.126,charcoal,'metal')
    })
  }
  const bays=[9,10,2,4,1,1,5,5,1,3]
  for(let j=0;j<outer.length;j++){
    const a=outer[(j+1)%outer.length],c=outer[j]
    onEdge(b,a,c,bays[j],(w,i)=>{
      const r=w*.5,braced=j===0||j===1,west=j===7
      const panel=j===1&&i===7
      const clear=west&&i<2
      const colour=braced?0x46525a:0x687b84
      if(clear){
        ribbonPanel(b,w,base,roof,-.125)
      }else curtain(b,-r,r,base,roof,0,4,5,19*i+j+104,colour)
      if(west&&(i===2||i===4)){
        b.box(0,(roof+base)*.5,.148,w,roof-base,.271,0xcfcfca,'pierFace')
        if(i===4)campusName(b,.351)
      }else if(panel)campusName(b,.207)
      else if(braced)diamonds(b,w,j)
      const depth=braced?1.576:.247
      b.box(0,roof+.073,depth*.5-.166,w,.426,depth+.604,iron,'metal')
      b.box(0,roof+.326,depth*.5-.157,w,.074,depth+.656,grey,'metal')
      for(let k=0;k<5;k++){
        b.box(0,base+step*k,.144,w,.284,.396,k===0?iron:steelGrey,'metal')
        if(!b.level)b.box(0,base+step*k+.13,.369,w,.083,.068,silver,'metal')
      }
      if(b.level<2)for(let k=0;k<4;k++){
        const x=w*(k*.25-.5)
        b.box(x,(base+roof)*.5,.082,.109,roof-base,.143,iron,'metal')
      }
      if(braced){
        const z=2.346
        b.box(0,base-.265,z,w,.148,5.162,iron,'metal')
        b.box(0,base-.184,z,w,.081,5.358,0x495255,'metal')
        b.box(0,base-.372,z,w-.188,.073,4.862,timber,'paint')
        b.box(0,base-.288,z+2.556,w,.384,.253,charcoal,'metal')
        b.box(-r,base-.39,z,.189,.483,5.294,charcoal,'metal')
        if(b.level<2)for(const q of [-.27,.27]){
          stationStrip(b,q*w,base-.464,z+.418,.117,.137,.662,amber,29.064)
          if(!b.level)b.box(q*w,base-.411,z+.418,.197,.129,4.077,charcoal,'metal')
        }
        if(j===1&&i===8)stationLetters(b,'MANUKAU STATION',w*.467,base+.661,z+2.67,0,15.221,1.186)
      }
      // Service, workshop and theatre elevations below the offices.
      if((j===1&&i<=5)||j>=2&&j<=6||j===9){
        const y=j===1?28.681:29.226
        const kind=j===1||j===6
        if(kind)curtain(b,-r,r,y,base,-.096,3,1,36*i+j)
        else b.box(0,(y+base)*.5-.211,-.039,w,base-y+.496,.29,0x797975,'pierFace')
        if(b.level<2)for(const d of [-1,1])b.box(d*(r-.175),(y+base)*.5,.034,.356,base-y+.271,.267,iron,'metal')
      }
    })
  }
}

function ribbonPanel(b,w,y,h,z){
  b.face('stationGlass',0x69909b,[-w*.5,y,z],[w*.5,y,z],[w*.5,h,z],[-w*.5,h,z],[0,0,w,0,w,h-y,0,h-y])
  const n=Math.max(2,Math.round(w/1.391))
  for(let i=0;i<n;i++){
    const x=(i/n-.5)*w
    b.box(x,(y+h)*.5,z,.109,h-y,.099,iron,'metal')
    if(!b.level)b.box(x,(y+h)*.5,z+.065,.034,h-y,.051,silver,'metal')
  }
}

function lantern(b){
  const eave=59.858,ridge=60.963
  const z=[-10.324,4.942,20.246],u=[121.211,118.583,116.018]
  for(let j=0;j<4;j++){
    onEdge(b,crown[(j+1)%4],crown[j],j%2===0?6:3,w=>{
      ribbonPanel(b,w,roof+.17,eave,.003)
      b.box(0,eave+.034,0,w,.319,.251,iron,'metal')
      b.box(0,roof+.272,0,w,.291,.356,grey,'metal')
      const y=(roof+eave)*.5
      for(const d of [-1,1])b.line(0,y,.047,d*w*.5,eave-.083,.047,.143,.136,iron,'metal')
    })
  }
  for(let j=0;j<2;j++){
    const x=59.281,v=z[j],end=z[j+1],n=9
    const y=j?ridge:eave,h=j?eave:ridge
    for(let i=0;i<n;i++){
      const a=x+(u[j]-x)*i/n,l=x+(u[j+1]-x)*i/n
      const c=a+(u[j]-x)/n,r=l+(u[j+1]-x)/n
      if(!at(b,(a+r)*.5,(v+end)*.5))continue
      b.face('roof',0xb5b7b2,[a,y,v],[l,h,end],[r,h,end],[c,y,v])
      b.face('paint',0x776c5d,[a,y-.112,v],[c,y-.112,v],[r,h-.112,end],[l,h-.112,end])
      b.line(a,y-.264,v,l,h-.264,end,.337,.202,iron,'metal')
      b.line(a,eave-.612,v,l,eave-.612,end,.297,.154,iron,'metal')
      b.line(a,roof+.859,v,l,roof+.859,end,.311,.211,iron,'metal')
      b.line(a,j?roof+.857:eave-.489,v,l,j?eave-.489:roof+.857,end,.174,.194,iron,'metal')
      b.box(a,(roof+eave)*.5,v,.226,eave-roof,.247,charcoal,'metal')
      if(!b.level){
        for(let k=1;k<9;k++){
          const t=k/9
          b.line(a+(c-a)*t,y+.026,v,l+(r-l)*t,h+.026,end,.049,.039,0xa6acae,'metal')
        }
      }
    }
  }
  if(at(b,59.28,4.95))b.face('pierFace',silver,[59.281,eave,z[0]],[59.281,eave,z[2]],[59.281,ridge,z[1]])
  if(at(b,118.583,4.95))b.face('pierFace',silver,[u[2],eave,z[2]],[u[0],eave,z[0]],[u[1],ridge,z[1]])
  for(const [u,v,w,d] of [[72.27,26.173,24.13,7.736],[117.111,-17.414,12.226,5.423],[85.628,-17.316,13.337,6.316]]){
    if(!at(b,u,v))continue
    b.box(u,roof+1.111,v,w,2.399,d,grey,'metal')
    b.box(u,roof+2.447,v,w+.282,.223,d+.282,silver,'metal')
    for(let k of [-1,1])for(let i=0;i<8;i++){
      b.box(u,roof+.357+i*.228,v+k*d*.5,w-.188,.114,.217,steelGrey,'metal')
    }
  }
}

function gallery(b){
  for(let j=0;j<4;j++)onEdge(b,voidEdge[j],voidEdge[(j+1)%4],j%2?3:5,(w,i)=>{
    const r=w*.5
    const core=j%2===0&&i===2?2.326:0
    for(let k=0;k<5;k++){
      const h=base+k*step
      const z=core+(k%3===2&&j%2===1?.627:.042)
      const x=r-.153
      b.box(0,h-.198,z-1.126,w,.398,2.264,0x865535,'paint')
      b.box(0,h-.189,z,w,.421,.144,charcoal,'metal')
      b.box(0,h-.424,z-.982,w,.137,2.08,timber,'paint')
      b.box(0,h+1.117,z-.091,w,.092,.072,charcoal,'metal')
      b.box(0,h+.179,z-.097,w,.135,.103,iron,'metal')
      if(j!==3){
        b.box(0,h+step*.5,-2.833,w,step,.114,0x424a4a,'metal')
        b.box(0,h+step*.45,-2.723,w-.207,2.714,.151,0x27313a,'metal')
        b.box(0,h+2.97,-2.611,w-.329,.036,.149,0xc6c5ae,'metal')
        b.box(0,h+.416,-2.649,w,.651,.152,0x4e4030,'paint')
        if(b.level<2)for(let q of [-.27,0,.27])b.box(q*w,h+1.634,-2.616,.077,2.728,.113,iron,'metal')
      }
      if(b.level===2)continue
      b.face('screenGlass',0x7aa099,[-x,h+.125,z],[x,h+.125,z],[x,h+1.114,z],[-x,h+1.114,z])
      for(let a=0;a<4;a++){
        const u=w*(a/4-.5)
        b.box(u,h+.604,z,.063,1.217,.077,iron,'metal')
        if(!b.level)b.box(u,h+.703,z+.052,.029,.838,.077,silver,'metal')
      }
      for(const d of [-1,1]){
        const u=d*r*.55
        b.box(u,h-.513,z-1.042,.236,.064,1.965,charcoal,'metal')
        b.box(u,h-.552,z-.713,.141,.037,.161,amber,'stationLight')
        if(!b.level){
          b.box(u,h-.552,z-1.535,.141,.037,.161,amber,'stationLight')
          b.box(u,h+.198,z+.087,.122,.145,.036,steelGrey,'metal')
        }
      }
    }
    if(i===0||j%2===0)b.box(-r,44.582,-1.69,.267,21.065,.287,charcoal,'metal')
  })
}

function lobbyCeilings(b){
  for(const [u,v,n,w,d] of [
    [116.111,-4.218,6,20.02,30.014],[80.223,-14.443,13,48.628,20.025],
    [80.916,25.962,12,48.261,17.147],[60.532,6.919,3,8.936,21.064]
  ]){
    for(let i=0;i<n;i++){
      const x=u+w*((i+.5)/n-.5)
      if(!at(b,x,v))continue
      const y=base-.493
      b.face('stationLining',sand,[x-w*.5/n,y,v-d*.5],[x+w*.5/n,y,v-d*.5],
        [x+w*.5/n,y,v+d*.5],[x-w*.5/n,y,v+d*.5],[0,0,w/n,0,w/n,d,0,d])
      b.box(x-w*.5/n,y-.031,v,.232,.116,d,charcoal,'metal')
      if(b.level===2)continue
      for(let j=1;j<d/2.441;j++){
        const z=v-d*.5+2.441*j
        b.pipe([x-w*.5/n,y-.105,z],[x-w*.5/n,y-.082,z],.098,amber,'stationLight',.092,8)
      }
    }
  }
  for(const [u,v] of [[78.228,-12.298],[78.397,22.47],[94.802,-12.103],[94.509,24.648],[63.735,17.486]]){
    if(!at(b,u,v))continue
    b.pipe([u,29.925,v],[u,34.798,v],.349,0x30383c,'metal',.35,b.level?8:18)
  }
  if(at(b,85.41,6.3)){
    // Paired lift cores and glazed lift indicators face the atrium.
    for(const side of [-1,1]){
      const v=side>0?-8.141:19.342
      b.at(85.539,mitAtrium,v,side===1?0:Math.PI,()=>{
        b.box(0,1.786,-1.377,15.917,4.448,2.75,0xbab4a8,'paint')
        for(const x of [-5.216,0,5.216]){
          b.box(x,1.298,.104,2.946,2.643,.199,0x28292b,'metal')
          for(const d of [-1,1])b.box(x+d*.501,1.233,.189,.977,2.463,.131,grey,'metal')
          b.box(x,2.791,.158,.443,.211,.084,0x293331,'metal')
          b.box(x,2.786,.211,.109,.104,.031,amber,'stationLight')
        }
        b.box(0,3.017,.549,15.811,.179,1.254,timber,'paint')
      })
    }
  }
  if(at(b,65.618,21.448)){
    b.at(65.213,mitAtrium,20.122,Math.PI,()=>{
      b.box(0,1.793,-2.382,16.676,4.432,4.602,0x665342,'paint')
      b.box(0,1.773,.063,15.877,2.792,.309,0x2b3331,'metal')
      b.box(0,.498,.372,15.849,.997,.858,0x90765e,'paint')
      b.box(0,1.007,.471,15.974,.125,.963,0xd7cabc,'paint')
      sign(b,'name','Café',0,0,2.668,.264,2.904,.648)
    })
  }
}

export function campus(b){
  if(Math.hypot(b.cx-s.x,b.cz-s.z)>157+b.size*.71)return
  b.at(s.x,0,s.z,s.yaw,()=>{
    campusPerimeter(b)
    plates(b,decks,roof,0x83827b,true,'roof')
    plates(b,decks,base-.097,0x85837d,false)
    plates(b,stage,roof+.075,0x99938c,true)
    lantern(b)
    const inside=stationInterior(b)
    gallery(inside)
    lobbyCeilings(inside)
  })
}
