import * as T from '../../vendor/three/three.module.js'
import {V,PI,TAU,clamp,mix,shade,withSeed,rand} from '../mesh.js'
import {deckSurface} from './chipseal.js'
import {deckInk} from './terrain-lanes.js'
import {rainMaterials} from './rain-tags.js'
import {lightCrossing,spanSun,crossingTransport} from './harbour-light.js'
import {laneArrows} from './night-lamps-signals.js'
import {regionalSun} from './daylight.js'
import {crossBracing,junctionPlate} from './bridge-steel.js'
import {pattern,windTime} from '../materials.js'
import {home,toVilla} from './archive.js'
import {SpanBuild} from './span-grid.js'
import {archSection,bridgeMaps,parapets,division,speedRing,lampSites,overhead,verge} from './harbour-fittings.js'
import {flare,startE,startS,sinA,cosA,crest,pier,bend,slope,level,bridgeCoordinate} from './crossing.js'

// Harbour Bridge. The central truss, cantilevered box girders and their
// supports are separate pieces. Coordinates below are running metres north
// from the Westhaven end, metres right (east), and NZVD2016 elevation.
const iron=0x818983,shadow=0x47524f,rail=0x767d7a,flange=0x888f89
function point(s,r,y){
  if(s<1389)return V(r,y,-s)
  const m=slope(s)
  const lateral=r/Math.hypot(1,m)
  return V(bend(s)+lateral,y,-s+m*lateral)
}
const p=(s,r,h=0)=>point(s,r,level(s,r)+h)
const angle=s=>-Math.atan(slope(s))
const arch=s=>64.463-.000642*(s-crest)**2
function beam(b,a,c,h,w,col=iron,id='paint',profile=false){
  const d=c.clone().sub(a),len=d.length()
  if(len<.001)return
  const y=Math.atan2(-d.z,d.x),z=Math.asin(clamp(d.y/len,-1,1))
  b.at((a.x+c.x)/2,(a.y+c.y)/2,(a.z+c.z)/2,y,()=>{
    if(profile){
      const thick=clamp(h*.083,.034,.071)
      b.box(0,0,0,len+.017,h-1.6*thick,w*.44,shade(col,.817),id)
      for(const o of [-1,1])b.box(0,o*(h-thick)/2,0,len+.023,thick,w,col,id)
    }else b.box(0,0,0,len+.008,h,w,col,id)
  },0,z)
}
function leg(b,s,a,r,c,t,h,w,colour=iron,extrude=false){
  beam(b,point(s,r,a),point(s,t,c),h,w,colour,'paint',extrude)
}

// Hammerhead piers. Lifeline rails, bearings, salt line and panel joints
// remain discrete on the south and north waterfront approaches.
function support(b,s,top,j){
  const x=point(s,0,0)
  const thick=j===0||j===7?3.92:3.3
  const width=j===0||j===7?13.4:11.38
  const collar=top-7.46
  b.at(x.x,0,x.z,angle(s),()=>{
    const end=Math.max(collar,2)
    // One continuous shaft. The submerged footing stands proud of the
    // concrete and the cast lifts read as weathered joints in the shader.
    const skirt=Math.min(1.427,end-.4)
    b.box(0,(skirt-5.38)*.5,0,width*2+.78,skirt+5.38,thick*2+.72,0x8b836e,'pierFace',.871)
    b.box(0,(skirt+end)*.5,0,width*2-.13,end-skirt,thick*2,0x979489,'pierFace',.921)
    b.box(0,skirt+.024,0,width*2+.04,.091,thick*2+.15,0x756d62,'pierFace')
    const a=end-.23,c=top-3
    b.box(0,a,0,width*2+.379,.74,thick*2+.44,0xbeb7a5,'pierFace',.65)
    b.box(0,(c+top)/2,0,34.48,top-c,thick*2+.14,0xc0bdac,'pierFace',.68)
    b.box(0,top+.082,0,34.71,.247,thick*2+.38,0xb6b4a8,'pierFace')
    for(const sign of [-1,1]){
      const r=sign*(thick+.07)
      b.face('pierFace',0xb1ab9f,[-width*sign,a,r],[width*sign,a,r],[17.23*sign,c,r],[-17.23*sign,c,r],null,[.87,.82,.68,.71])
      b.face('pierFace',0xaaa494,[width*sign,a,r],[width*sign,a,-r],[17.23*sign,c,-r],[17.23*sign,c,r],null,[.84,.84,.67,.67])
      for(const w of [-14,-7,0,7,14]){
        b.box(w,top+.363,r*.58,1.45,.41,1.67,0x5a574d)
        b.box(w,top+.658,r*.58,1.323,.207,1.455,0x373938)
      }
      if(top<12)continue
      // Edge access rail round the bearing shelf.
      b.pipe([-17.21,top+1.1,r],[17.21,top+1.1,r],.032,iron,'paint',.032,5)
      for(let j=-8;j<=8;j++)b.box(2.125*j,top+.621,r,.056,1.019,.067,rail)
    }
  })
}
function girderDepth(s){
  const d=Math.abs(Math.abs(s-crest)-121.92)
  // Rising curve at the navigation span and the two haunches beside it.
  return 2.773-.78*clamp(1-Math.abs(s-crest)/125,0,1)+4.865*Math.max(0,1-d/62)**2
}
function underside(s){
  const d=Math.abs(s-crest),deck=level(s)
  if(d<=121.92)return deck-2.224-14.71*(d/121.92)**4
  const main=d-121.92
  if(main<177)return deck-16.937+7.84*Math.sin(PI*main/350)**.91
  const f=clamp((s-86)/337,0,1)
  return deck-(7.13+2.86*f)
}
function archFrame(b,s,t,j){
  const a=arch(s),h=arch(t),over=j>=0&&j<26
  const side=7.365
  const high=j>0&&j<25
  for(const sideSign of [-1,1]){
    const r=side*sideSign
    const low=p(s,r,-.8),cap=point(s,r,a)
    const next=point(t,r,h)
    beam(b,cap,next,.817,.88,flange,'paint',true)
    beam(b,point(s,r,a-.075),point(t,r,h-.075),.573,.916,0x868f88)
    const joint=point(s,r,a-.39),foot=p(t,r,-.552)
    if(j%2===0)crossBracing(b,low,cap,joint,foot)
    else crossBracing(b,low,cap,low,point(t,r,h-.39))
    if(j!==-3)junctionPlate(b,r,a,s)
    if(j!==-3)b.box(r,level(s)+.914,-s,.925,1.694,1.19,iron)
    const sign=sideSign
    const q=point(s,r+sign*.038,a+.888),e=point(t,r+sign*.038,h+.888)
    b.pipe(q,e,.034,0x8a8b86,'paint',.034,6)
    for(let o=0;o<6;o++){
      const m=q.clone().lerp(e,o/6)
      b.pipe(m.clone().add(V(0,-.634,0)),m,.021,iron,'paint',.021,5)
    }
    // Open lattice bracing over the four central lanes.
    if(over)beam(b,point(s,r,a-.34),point(t,-r,h-.34),.201,.174,shadow)
  }
  if(!over&&j!==26)return
  if(!high){
    leg(b,s,a-.582,-7.45,a-.582,7.45,.903,.681,iron,true)
  }else{
    for(const f of [-.973,-.058])leg(b,s,a+f,-7.32,a+f,7.32,.123,.287,iron)
    for(let step=0;step<18;step++){
      const x=-7.314+step*.812
      const even=step%2===0
      leg(b,s,a-(even?.954:.092),x,a-(even?.092:.954),x+.817,.089,.126,rail)
    }
  }
  if(!j||j===26){
    for(const sign of [-1,1]){
      const r=side*sign
      leg(b,s,a-3.03,r,a-.68,r*.712,.417,.46,iron,true)
    }
  }
}
function truss(b,left,right,panels){
  for(let k=0;k<panels;k++){
    const s=mix(left,right,k/panels),t=mix(left,right,(k+1)/panels)
    const h=underside(s),next=underside(t)
    const rise=level(s)-h
    const widen=u=>u>pier[4]&&u<pier[7]?7.29:4.967
    const r=widen(s),q=widen(t)
    for(const o of [-1,1]){
      const a=point(s,o*r,h),c=point(t,o*q,next)
      const d=p(s,o*r,-1.194),e=p(t,o*q,-1.194)
      beam(b,a,c,.482,.726,0x777b78)
      beam(b,a,d,.501,.515,0x818683)
      const foot=k%2===0?a:c,top=k%2===0?e:d
      if(Math.abs(s-crest)>48)beam(b,foot,top,.464,.523,0x747975,'paint',true)
      if(rise>6){
        const cross=d.clone().lerp(a,.519)
        beam(b,cross,k%2===0?e:c,.187,.201,shadow)
      }
      beam(b,a.clone().add(V(0,.17,0)),point(t,-o*q,next+.17),.159,.157,shadow)
      if(rise>6.34){
        const offset=o*.76
        const run=a.clone().add(V(offset,.117,0)),to=c.clone().add(V(offset,.117,0))
        beam(b,run,to,.092,.953,0x575e58)
        for(const y of [.49,1.021])beam(b,run.clone().add(V(o*.39,y,0)),to.clone().add(V(o*.39,y,0)),.043,.04,iron)

      }
    }
    // Open lower chords braced to the two service walks. Centre and
    // diagonal lacing are visible through the floor from both shores.
    if(rise>5.41){
      const n=Math.ceil(2*r/.584)
      for(const y of [h-.191,h+.198])leg(b,s,y,-r,y,r,.066,.318,rail)
      for(let j=0;j<n;j++){
        const x=r*(2*j/n-1),x2=r*(2*(j+1)/n-1)
        const v=j%2?.178:-.178
        leg(b,s,h+v,x,h-v,x2,.064,.151,iron)
      }
      const A=point(s,0,h+.007),B=point(t,0,next+.007)
      beam(b,A,B,.319,.387,rail)
      for(const o of [-1,1]){
        const q0=point(s,r*o,h),q1=p(s,-6.681*o,-1.07)
        if(k%2===0||rise>9.1){
          const m=q0.clone().lerp(q1,.49)
          beam(b,q0,q1,.186,.158,iron)
          leg(b,s,m.y,-r,m.y,r,.112,.177,shadow)
        }
        b.box(q0.x,q0.y,q0.z,.647,.713,.978,0x727b78)
        b.box(q0.x,q0.y+.33,q0.z,.861,.103,1.167,0x808885)
        // Cross tie, risers and brackets for the inspection walkway.
        leg(b,s,h-.03,r*o,h-.03,(r+1.296)*o,.212,.186,rail)
        beam(b,point(s,(r+.762)*o,h+.188),point(t,(q+.762)*o,next+.188),.072,.971,0x73787a)
        beam(b,point(s,(r+1.156)*o,h+.721),point(t,(q+1.156)*o,next+.721),.041,.048,rail)
        const at=u=>point(mix(s,t,u),(mix(r,q,u)+1.157)*o,mix(h,next,u)+.288)
        for(let j=1;j<=6;j++){
          const f=at(j/6)
          b.box(f.x,f.y+.435,f.z,.055,.981,.051,rail)
        }
      }
    }else leg(b,s,h,-r,h,r,.31,.44,shadow)
    for(const x of [-6.48,-4.391,-1.81,1.83,4.393,6.48]){
      beam(b,p(s,x,-1.214),p(t,x,-1.214),.417,.189,0x565c5e,'paint',true)
    }
    for(const o of [-1,1]){
      const x=5.562*o
      b.pipe(p(s,x,-1.629),p(t,x,-1.629),.131,0x737774,'paint',.131,6,false)
      b.pipe(p(s,x,-1.629),p(s+.313,x,-1.629),.192,0x444a4b,'paint',.192,8,false)
      leg(b,s,level(s)-1.842,x-.289,level(s)-1.842,x+.289,.052,.164,rail)
    }
    leg(b,s,level(s)-1.17,-16.4,level(s)-1.17,16.4,.437,.46,0x888b85)
    if(k%4===0&&rise>5)for(const sign of [-1,1])leg(b,s,h,sign*r,level(s)-2.45,sign*15.886,.341,.427,shadow)
  }
}

function deck(b,s,t){
  const top=(l,r,id='bridgeSurf',col=0xe1e3e3,h=0,f=l,g=r)=>{
    const tile=b.mat[id].userData.tile||1
    b.face(id,col,p(s,l,h),p(s,r,h),p(t,g,h),p(t,f,h),
      [l/tile,s/tile,r/tile,s/tile,g/tile,t/tile,f/tile,t/tile])
  }
  top(-7.673,0)
  top(0,7.673)
  for(const sign of [-1,1]){
    const outer=sign*(17.476+flare(s,sign)),end=sign*(17.476+flare(t,sign)),inner=sign*7.665
    top(Math.min(inner,outer),Math.max(inner,outer),'bridgeSurf',0xd3d7da,0,Math.min(inner,end),Math.max(inner,end))
    const edge=o=>sign*o
    const cap=girderDepth(s),after=girderDepth(t)
    const band=(outside,a,c,d,e,f,g,web,col)=>{
      const points=[p(s,a,d),p(s,c,e),p(t,c===outer?end:c,g),p(t,a===outer?end:a,f)]
      if(outside)points.reverse()
      // On the outer web encode the vector to the bottom edge of the
      // overhang at the same local Z. This also follows the bank, bend
      // and flared ends. Negative U distinguishes these from plain steel.
      let uv
      if(web){
        const start=p(s,outer,-.47),stop=p(t,end,-.47)
        uv=[]
        for(const v of points){
          const w=(v.z-start.z)/(stop.z-start.z)
          uv.push(mix(start.x,stop.x,w)-v.x-8,mix(start.y,stop.y,w)-v.y)
        }
      }
      b.face('bridgeBox',col,...points,uv,[.79,.983,.992,.745])
    }
    band(sign>0,edge(16.33),edge(16.57),-cap,-.479,-after,-.479,1,0x80847d)
    band(sign>0,edge(8.12),edge(16.33),-cap,-cap,-after,-after,0,0x555959)
    band(sign>0,edge(7.91),edge(8.12),-.478,-cap,-.48,-after,0,0x858781)
    band(sign>0,outer,outer,-.47,.118,-.47,.118,0,0x989b94)
    band(sign>0,edge(7.62),outer,-.447,-.465,-.447,-.465,0,0x717874)
    beam(b,p(s,edge(16.57),-cap+.053),p(t,edge(16.57),-after+.053),.137,.71,iron)
    parapets(b,p,beam,s,t,sign)
    division(b,p,beam,s,t,sign)
    if(!archSection(s)){
      top(Math.min(edge(6.289),edge(8.419)),Math.max(edge(6.289),edge(8.419)),'bridgeSurf',0xe79265,.004)
    }
    for(const r of [6.219,8.512])top(edge(r)-.057,edge(r)+.057,'stripe',0xbabbb2,.012)
    const border=outer-.996*sign,far=end-.996*sign
    top(border-.067,border+.067,'stripe',0xcecdbd,.012,far-.067,far+.067)
    if(sign===1&&s<67){
      const gap=Math.max(0,(37-s)*.042)
      const next=Math.max(0,(37-t)*.042)
      if(s<37||Math.round(s/3.125)%2===0)top(16.023,16.169,'stripe',0xeae9e4,.018)
      if(gap)top(16.073+gap,16.219+gap,'stripe',0xe6e6dd,.018,16.073+next,16.219+next)
    }
    if(sign<0&&s<58&&Math.floor(s/3.125)%3===0)top(-16.13,-16.01,'stripe',0xeae8e0,.012)
    if(Math.floor(s/3.125)%3===0)for(const r of [3.16,12.356]){
      top(edge(r)-.057,edge(r)+.057,'stripe',0xd1d0c5,.012)
    }
    if(Math.floor(s/3.125)%3===1){
      const v=p(s,edge(3.16),.019)
      b.at(v.x,v.y,v.z,angle(s),()=>b.box(0,0,0,.101,.026,.117,0xededdb))
    }
  }
  b.face('bridgeBox',0x4f5656,p(s,-7.67,-1.02),p(t,-7.67,-1.02),p(t,7.67,-1.02),p(s,7.67,-1.02))
}
function roadside(b,s,t){
  const near=[0xaba998,0xbab8ad,0x9d9c92,0xc3c1b6]
  for(let i=0;i<3;i++){
    const a=mix(s,t,(i+.5)/3)
    const block=(t-s)/3-.038
    const loc=p(a,0)
    b.at(loc.x,loc.y,loc.z,angle(a),()=>{
      const colour=near[Math.floor(rand(0,near.length))]
      b.box(0,.133,0,.558,.233,block,colour,'pierFace',.41)
      b.box(0,.627,0,.253,.424,block,colour,'pierFace',.81)
      b.box(0,.844,0,.408,.079,block+.021,0xbbbcb8)
      for(const sign of [-1,1]){
        b.face('pierFace',colour,[sign*.277,.231,-block*.5],[sign*.125,.468,-block*.5],[sign*.125,.468,block*.5],[sign*.277,.231,block*.5],null,[.73,.95,.95,.76])
        b.box(0,.361,block*.5,.342,.296,.041,0x535654)
      }
      if(!i)b.box(0,.91,0,.136,.081,.158,0xe7c162)
    })
  }
  for(const o of [-1,1]){
    parapets(b,p,beam,s,t,o,true)
    division(b,p,beam,s,t,o,true)
  }
}
function lamp(b,s,side){
  const base=p(s,verge(s,side)+side*.28)
  b.at(base.x,base.y,base.z,angle(s),()=>{
    const grey=0x9ba5a8
    b.box(0,.654,0,.416,1.32,.458,0x868883,'metal')
    b.pipe([0,.612,0],[0,9.5,0],.114,grey,'metal',.062,10)
    b.pipe([0,.417,0],[0,3.422,0],.131,0xa1a7a6,'metal',.118,10)
    for(const y of [1.136,3.428])b.pipe([0,y,0],[0,y+.074,0],.139,0x898e8c,'metal',.134,10)
    b.box(-side*.12,1.746,0,.024,.506,.137,0x747f7e)
    const arc=i=>[-side*1.742*(1-Math.cos(i*PI/20)),9.5+1.742*Math.sin(i*PI/20),0]
    for(let j=0;j<10;j++)b.pipe(arc(j),arc(j+1),.066,grey,'metal',.066,8)
    b.box(-side*2,11.21,0,.852,.154,.353,0x555861,'metal')
    b.box(-side*2,11.131,0,.736,.061,.276,0xe4e4d1)
  })
}
function gantry(b,s,index){
  const y=level(s)
  const signals=[-4.61,-1.51,1.61,4.71]
  for(const r of [-7.381,7.381]){
    beam(b,p(s,r),p(s,r,6.751),.357,.498,0x7f8787,'paint',true)
    const q=p(s,r,.5)
    b.box(q.x,q.y+.48,q.z,.798,1.861,1.53,0x8b897f,'pierFace')
  }
  for(const h of [5.798,6.59])leg(b,s,y+h,-7.643,y+h,7.643,.18,.71,0x646764)
  for(let j=0;j<17;j++){
    const u=-7.35+j*.86
    leg(b,s,y+(j%2?5.78:6.59),u,y+(j%2?6.59:5.78),u+.86,.079,.116,rail)
  }
  for(const r of signals){
    const q=point(s,r,y+6.117)
    b.at(q.x,q.y,q.z,angle(s),()=>{
      b.box(0,0,0,1.071,1.071,.937,0x242528)
      b.box(0,.566,0,1.216,.08,1.694,0x191d20)
      for(const sign of [-1,1]){
        const h=sign*.482
        if(sign*r<0){
          for(const o of [-1,1])b.beam(0,-.284,.261*o,.037,h,.109,.068,0xffffff,'greenSignal')
          b.box(0,.092,h,.107,.524,.073,0xffffff,'greenSignal')
        }else for(const o of [-1,1])b.beam(o*.244,-.244,-o*.244,.244,h,.093,.052,0xffffff,'redSignal')
      }
    })
  }
}
function abutments(b){
  for(let j=0;j<8;j++){
    const s=pier[j],anchor=j===0||j===7
    const top=Math.max(6.181,underside(s)-1.561)
    support(b,s,top,j)
    for(const o of [-1,1]){
      const width=anchor?4.219:3.353
      const upper=level(s)-girderDepth(s)
      const steel=0x858b86
      for(const d of [-width*.61,width*.61]){
        const a=point(s+d,15.85*o,top+.589),c=point(s+d,15.85*o,upper)
        b.box(a.x,a.y-.279,a.z,1.358,.388,1.279,shadow)
        b.box(a.x,a.y-.057,a.z,1.489,.109,1.495,iron)
        beam(b,a,c,.863,.69,steel,'paint',true)
        if(!anchor)beam(b,point(s+d,6.8*o,top+.491),c,.427,.52,iron)
      }
      leg(b,s,top+.732,6.7*o,top+.732,16.81*o,.437,width*1.766,iron)
      if(j===5||j===6){
        for(const k of [-1,1]){
          const a=point(s,15.165*o,top+1.12),end=s+k*26
          beam(b,a,p(end,15.165*o,-girderDepth(end)),.803,.791,steel,'paint',true)
        }
      }
    }
  }
  for(const [from,to,count] of [[0,pier[0],5],[pier[7],1356,12],[1356,1597,16]]){
    for(let j=1;j<count+(count===12?1:0);j++){
      const s=mix(from,to,j/count)
      const loc=point(s,0,0)
      const modern=s>1355,colour=modern?0xaaa897:0x8d9087
      // Keep the original column centres and the width of each cap.
      // On the north approach seat its top against both bottom flanges.
      const west=level(s,-16.33),east=level(s,16.33),north=s>pier[7]
      const bank=north?(east-west)/32.66:0
      const factor=Math.hypot(1,bank)
      const y=north?(west+east)/2-girderDepth(s)+.019:level(s)-2.594
      b.at(loc.x,0,loc.z,angle(s),()=>{
        if(north){
          b.at(0,y-.5155*factor,0,0,()=>{
            b.box(0,0,0,33.71*factor,1.031,1.63,colour,'pierFace')
          },0,Math.atan(bank))
        }else b.box(0,y-.52,0,33.71,1.031,1.63,colour,'pierFace')
        for(const r of [-13,-4.676,4.676,13]){
          const baseY=-3.07
          const span=y-1-baseY+bank*r+Math.abs(bank)*.815
          b.box(r,baseY+span*.5,0,modern?1.63:.789,span,1.028,colour,'pierFace')
          if(!modern)b.beam(r,y-5.8,r-Math.sign(r)*3.53,y-.987,0,.431,.581,iron)
        }
      })
    }
  }
}

export function flagMaterial(){
  const map=pattern(512,256,(g,w,h)=>{
    g.fillStyle='#01275b';g.fillRect(0,0,w,h)
    g.save();g.beginPath();g.rect(0,0,256,128);g.clip()
    const line=(a,b,c,d,t,ink)=>{
      g.lineWidth=t;g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.strokeStyle=ink;g.stroke()
    }
    for(const [t,ink] of [[25,'#fff'],[11,'#c40f35']]){
      line(0,0,256,128,t,ink)
      line(256,0,0,128,t,ink)
    }
    for(const [t,ink] of [[43,'#fff'],[25,'#c40f35']]){
      line(128,0,128,128,t,ink)
      line(0,64,256,64,t,ink)
    }
    g.restore()
    for(const [x,y,r] of [[384,47,17],[321,109,17],[439,95,15],[384,208,20]]){
      g.beginPath()
      for(let i=0;i<10;i++){
        const a=PI*i/5,d=r*(i%2?.381:1)
        g.lineTo(x+Math.sin(a)*d,y-Math.cos(a)*d)
      }
      g.closePath()
      g.fillStyle='#d61037';g.fill()
      g.strokeStyle='#fff';g.lineWidth=3;g.stroke()
    }
  })
  map.wrapS=map.wrapT=T.ClampToEdgeWrapping
  const cloth=new T.MeshLambertMaterial({side:T.DoubleSide,map})
  cloth.customProgramCacheKey=()=> 'Bridge flags'
  cloth.onBeforeCompile=shader=>{
    shader.uniforms.flagTime=windTime
  }
  return cloth
}
function flags(b){
  for(const side of [-1,1]){
    const s=crest,r=side*7.36
    const h=arch(s)
    b.pipe([r,h-.6,-s],[r,h+8.7,-s],.123,0x7d827f,'paint',.088,12)
    b.pipe([r,h+8.653,-s],[r,h+8.798,-s],.143,0xc6c6ad,'paint',.107,10)
    b.pipe([r,h+.219,-s],[r,h+1.164,-s],.241,0x575b5a,'paint',.166,12)
    for(const o of [-1,1])b.pipe([r,h+2.73,-s],[r,h+.447,-s+o*1.373],.055,0x626963,'paint',.066,6)
    b.pipe([r-.17,h+1.07,-s],[r-.109,h+8.65,-s],.013,0x858988,'paint',.013,4)
    const W=24,H=9
    for(let j=0;j<W;j++)for(let k=0;k<H;k++){
      const v=(a,c)=>{
        const x=a/W,y=c/H
        // The flag flies approximately east, across the bridge axis.
        const ripple=x*(.218*Math.sin(7.37*x+y*1.766)+.128*Math.sin(16.21*x-y*.626))
        return [r+.064+x*3.77+.672*ripple,h+6.093+2.463*y-.553*x-.134*Math.sin(x*PI),-s-.039-3.407*x+.74*ripple]
      }
      b.face('pennant',0xffffff,v(j,k),v(j+1,k),v(j+1,k+1),v(j,k+1),
        [j/W,k/H,(j+1)/W,k/H,(j+1)/W,(k+1)/H,j/W,(k+1)/H])
    }
  }
}
function buildCrossing(shared,u){
  const mat=Object.create(shared)
  mat.paint=new T.MeshLambertMaterial({color:new T.Color(.621,.663,.66),vertexColors:true})
  mat.pierFace=new T.MeshLambertMaterial({color:new T.Color(1.12,1.12,1.1),
    map:shared.pierFace.map,vertexColors:true,side:T.DoubleSide})
  mat.pierFace.userData.tile=3.81
  mat.bridgeBox=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,color:new T.Color(.668,.697,.678)})
  mat.greenSignal=new T.MeshBasicMaterial({color:new T.Color(.071,2.54,.669)})
  mat.redSignal=new T.MeshBasicMaterial({color:new T.Color(3.64,.05,.012)})
  laneArrows(mat)
  mat.pennant=flagMaterial()
  mat.bridgeSurf=deckSurface(mat)
  bridgeMaps(mat)
  for(const k of ['bridgeBox','bridgeSurf','bridgeGuide','bridgeWire','pennant','paint','pierFace']){
    regionalSun(mat[k],mat.overview)
    lightCrossing(mat[k],u,k==='pierFace'?'concrete':k==='bridgeBox'||k==='paint'?'steel':'coating')
  }
  rainMaterials({road:mat.bridgeSurf})
  return crossingGeometry(mat)
}
// The offline transport pass calls this same builder, including the
// small beams hidden by distance culling during normal play.
export function crossingGeometry(mat){
  const group=new T.Group()
  group.name='Waitematā · Auckland Harbour Bridge'
  const b=new SpanBuild(group,mat)
  const spans=[]
  const flush=(s,limit=Infinity)=>{
    const first=group.children.length
    b.flush('Harbour crossing',limit)
    const nodes=group.children.slice(first)
    spans.push({s,nodes,limit})
    for(const node of nodes)node.matrixAutoUpdate=false
  }
  withSeed(19590530,()=>{
    abutments(b)
    flush(800)
    for(let i=0;i<7;i++){
      truss(b,pier[i],pier[i+1],[10,10,10,10,16,20,16][i])
      flush((pier[i]+pier[i+1])/2)
    }
    const rib=12.19
    for(let i=-16;i<16;i++)archFrame(b,crest+i*rib,crest+(i+1)*rib,i+13)
    flags(b)
    flush(crest)
    for(let segment=0;segment<16;segment++){
      const begin=segment*100,end=Math.min(1597,begin+100)
      for(let s=begin;s<end;s+=3.125)deck(b,s,Math.min(s+3.125,end))
      deckInk(b)
      for(const side of [-1,1]){
        for(const site of lampSites[+(side===1)])if(site>=begin&&site<end)lamp(b,site,side)
      }
      if(segment===9){
        overhead(b,p,beam,crest+rib*10,0)
        speedRing(b,p,990.73,17.197,1)
        speedRing(b,p,990.73,7.497,1)
      }
      if(segment===6)overhead(b,p,beam,crest-rib*9,1)
      if(segment===3)overhead(b,p,beam,351.68,2)
      if(segment===7)overhead(b,p,beam,crest-4*rib,3)
      if(segment===12)overhead(b,p,beam,1220.83,4)
      if(segment===8){
        speedRing(b,p,798.78,-17.197,-1)
        speedRing(b,p,798.78,-7.375,-1)
      }
      if(segment%3===0||segment===8)gantry(b,begin+18,segment)
      flush(begin+50)
      for(let s=begin;s<end;s+=3.125)roadside(b,s,Math.min(s+3.125,end))
      flush(begin+50,381)
    }
  })
  const [x,z]=toVilla(startE,startS)
  group.position.set(x,-home.alt,z)
  group.rotation.y=-home.angle-Math.atan2(sinA,cosA)
  group.updateMatrixWorld(true)
  const cull=(x,z)=>{
    const [s,r]=bridgeCoordinate(x,z)
    for(const {s:a,nodes,limit} of spans){
      // Keep the continuous rail and the separate posts through a
      // complete side view of the main span. Do not drop a 100 m run
      // of fittings half way across the field of view.
      const active=Math.hypot(a-s,r)<limit*1.854
      for(const n of nodes)n.visible=active
    }
  }
  return {group,cull}
}
export function harbour(view,mat){
  const illuminate=spanSun(view,mat.plantQuality)
  let crossing
  return (x,z)=>{
    const distance=Math.hypot(x+250,z+3040)
    if(!crossing&&distance<15200){
      const t=performance.now()
      crossing=buildCrossing(mat,view.spanLight)
      view.scene.add(crossing.group)
      view.info.bridge=Math.round(performance.now()-t)
    }
    if(!crossing)return
    if(distance<5250&&!crossing.depth){
      crossing.depth=illuminate(crossing.group)
      crossing.light=crossingTransport(view,crossing.group).catch(e=>console.warn('Bridge illumination unavailable',e))
    }
    crossing.group.visible=distance<17000
    if(crossing.group.visible)crossing.cull(x,z)
  }
}
