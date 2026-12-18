import {stations,groundPoint} from './station-index.js'
import {entranceSign,exitSign,ticketGates,beacon} from './station-entrance-details.js'
import {guard} from './station-passages.js'

const [te]=stations.get('Te Waihorotiu'),[ka]=stations.get('Karanga-a-Hape')
const owned=(b,s,x,z)=>b.covers(...groundPoint(s,x,z))
const grey=0xadafae,bone=0xc1bab0,silver=0xc7c8c6,pale=0xd6d0c5
const dark=0x24303b,iron=0x52616c,blue=0x102c44,wood=0xae8354
const warm=0xffebd0,glazing=0x779499

function glassWall(b,l,r,y,h,z,w=1.751){
  const n=Math.max(1,Math.round((r-l)/w))
  b.face('screenGlass',glazing,[l,y,z],[r,y,z],[r,h,z],[l,h,z])
  for(let j=0;j<=n;j++)b.box(l+(r-l)*j/n,(y+h)*.5,z,.098,h-y,.126,dark,'metal')
  b.box((l+r)*.5,y+.058,z,r-l,.122,.155,dark,'metal')
  if(h-y>2.991)b.box((l+r)*.5,y+2.865,z,r-l,.113,.157,iron,'metal')
  b.box((l+r)*.5,y+(h-y)*.378,z,r-l,.089,.061,0xaebdbc)
}
function front(b,x,l,r,y,h){
  b.at(x,0,0,-Math.PI/2,()=>glassWall(b,l,r,y,h,0))
}
function panels(b,x,y,z,w,h,d,col){
  b.box(x,y+h*.5,z,w,h,d,col,'pierFace',.711)
  if(!b.level){
    const count=Math.max(1,Math.round(h/.646))
    for(let j=1;j<count;j++)b.box(x,y+h*j/count,z,w+.018,.019,d+.017,iron)
  }
}

// Te Waihorotiu's vented screen is built over the tall ground-floor
// entrance. The layered fins and inset glazing cast their own shadows.
function veil(b,x,z,y,w,yaw,seed){
  b.at(x,y,z,yaw,()=>{
    const h=14.93
    b.box(0,h*.5,-.531,w,h,.238,0x364552,'metal')
    const n=b.level===2?12:b.level?29:60
    const pitch=w/n
    for(let j=0;j<n;j++){
      const u=(j+.5)*pitch-w*.5
      const fold=(j+seed)%23
      const path=fold<5?3:fold<9?1:fold<16?5:fold<20?2:4
      const y1=.177+path*1.472
      const tint=j%3===0?grey:j%3===1?0x879098:silver
      b.box(u,h*.5,-.243,pitch*.103,h,.424,iron,'metal')
      b.box(u,y1*.5,.096,pitch*.539,y1,.073,tint,'metal')
      b.box(u,(y1+h+3.261)*.5,.071,pitch*.333,h-y1-3.261,.164,tint,'metal')
      if(!b.level){
        b.box(u+pitch*.289,h*.5,-.084,pitch*.041,h,.338,0x546675,'metal')
        b.box(u,y1+.25,.234,pitch*.992,.199,.135,pale,'metal')
        b.box(u+.117,y1+1.71,.161,.076,2.801,.073,pale,'metal')
        b.box(u,y1+3.182,.218,pitch*.983,.181,.193,pale,'metal')
      }
    }
    for(let k=0;k<=4;k++)b.box(0,h*k/4,-.194,w,.157,.431,iron,'metal')
    b.box(0,-.015,0,w,.339,.623,dark,'metal')
    b.box(0,h+.337,-.1,w+.036,.481,.816,iron,'metal')
  })
}

function wellesley(b){
  const y=22.443,h=7.112
  b.at(138.341,y,-32.805,0,()=>{
    // Ground floor public openings on Wellesley St and Mayoral Dr.
    glassWall(b,-16.808,-14.093,-.628,h,-16.295)
    glassWall(b,-7.064,16.843,-.817,h,-16.295)
    glassWall(b,-16.852,-3.884,1.071,h,16.436)
    glassWall(b,3.872,16.845,1.088,h,16.436)
    front(b,-16.827,-16.392,16.41,-.744,h)
    front(b,16.867,-16.392,16.41,-.384,h)
    for(let i=0;i<5;i++)for(let d of [-1,1]){
      const u=-16.446+i*8.221
      if(i===2&&d>0)continue
      b.box(u,3.344,d*15.991,.427,7.632,.588,dark,'metal')
    }
    for(const v of [-12.748,11.842]){
      panels(b,11.37,-.354,v,6.438,h+.41,6.336,bone)
      b.box(11.363,4.746,v,6.761,.155,6.674,0x846f5f,'metal')
    }
    b.box(0,h+.287,0,34.168,.774,33.331,grey,'pierFace')
    b.box(0,h+15.215,0,34.2,.416,33.61,grey,'metal')
    for(const d of [-1,1]){
      veil(b,0,d*16.634,h+.307,34.026,d>0?0:Math.PI,7+d)
      veil(b,d*16.986,0,h+.307,33.497,d*Math.PI/2,19-d)
    }
    // The undulating lower line of the timber rods follows the course
    // of Waihorotiu. The daylight grille beyond overhangs the footpath.
    if(b.level<2){
      for(let k=0;k<47;k++){
        const x=-16.32+k*.697
        const down=.5+.369*(1+Math.cos(x*.682))
        b.box(x,h-down*.5,-16.577,.135,down,6.934,wood,'paint',.848)
      }
      for(let j=0;j<52;j++){
        const v=-12.606+j*.439
        for(let d of [-1,1]){
          const x=d<0?-8.78:3.277
          const H=.301+.402*(1+Math.sin(v*.741+d*1.329))
          b.box(x,h-H*.5,v,11.821,H,.092,d<0?wood:0xb58a5a,'paint',.739)
        }
      }
      for(let x of [-13.417,-4.801,4.28])b.box(x,h-1.166,-3.497,.087,.091,19.341,warm,'stationLight')
      ticketGates(b,-10.52,.096,-7.981,0,5)
    }
    entranceSign(b,te.title,-10.094,4.732,-16.811,Math.PI,6.839)
    entranceSign(b,te.title,0,5.637,16.58,0,6.771)
    exitSign(b,'Wellesley Street',-10.61,3.872,-4.418,0,-1,3.684)
    beacon(b,-14.916,-.438,-17.017,Math.PI)
  })
}
function albert(b){
  // Recessed Albert Street doors and the shallow Victoria Street stair
  // have different grades despite sharing the same underground landing.
  if(owned(b,te,-106.2,31.54)){
    b.at(-106.157,26.475,32.504,-Math.PI/2,()=>{
      b.box(0,4.874,0,30.083,.482,6.518,0x928c80,'pierFace')
      b.box(0,4.582,-.312,29.886,.128,6.611,pale)
      b.box(0,2.221,2.919,29.942,5.015,.278,bone,'pierFace')
      glassWall(b,-14.767,2.756,-.387,4.489,-2.997)
      glassWall(b,7.378,14.772,-.119,4.488,-2.997)
      for(const u of [-14.691,-6.044,2.921,7.165,14.621]){
        b.box(u,2.257,-2.913,.444,4.719,.499,dark,'metal')
      }
      if(!b.level)for(let i=0;i<72;i++){
        b.box(-14.61+i*.411,4.517,-.074,.067,.394,5.764,wood)
      }
      entranceSign(b,te.title,5.012,3.689,-3.236,Math.PI,4.445)
      b.box(0,1.072,2.779,29.859,.146,.212,0x997251)
    })
  }
  if(owned(b,te,-106.38,-16.51)){
    for(const d of [-1,1]){
      const u=-106.337+2.196*d
      b.box(u,19.36,-14.854,.366,.643,7.605,grey,'pierFace')
      b.box(u,19.728,-14.806,.418,.126,7.729,silver,'metal')
      b.line(u,19.93,-18.527,u,19.93,-11.063,.068,.072,silver,'metal')
    }
    b.box(-106.348,19.148,-10.984,4.731,1.325,.331,grey,'pierFace')
    beacon(b,-103.542,19.113,-18.247,Math.PI)
  }
}

// The two street pavilions are rotated independently of the running
// tunnels. Their entrance axes follow the Beresford / Mercury frontages.
function beresford(b){
  b.at(-75.953,64.121,4.939,Math.atan2(-.855,-.519),()=>{
    const span=31.825
    b.box(span*.5,6.431,0,span+.371,.673,13.814,0x634e43,'metal')
    b.box(span*.5,6.016,0,span-.139,.188,13.146,wood)
    for(const sign of [-1,1]){
      glassWall(b,0,span,-.536,6.116,sign*6.578)
      for(let i=0;i<6;i++){
        const x=span*i/5
        b.box(x,2.931,sign*6.421,.29,6.806,.286,dark,'metal')
      }
      b.box(span*.5,5.51,sign*6.702,span,1.236,.265,0x715345,'metal')
    }
    front(b,span,-6.646,6.646,-.697,6.045)
    front(b,0,-6.635,-2.271,-.427,5.944)
    front(b,0,2.306,6.634,-.427,5.944)
    entranceSign(b,ka.title,-.127,3.846,0,-Math.PI/2,6.243)
    beacon(b,-1.311,.06,3.547,-Math.PI/2)
    if(!b.level)for(let i=0;i<96;i++){
      const x=.184+i*.33
      const h=.123+.333*(1+Math.sin(x*.491))
      b.box(x,6.016-h*.5,0,.085,h,12.911,0xb98a56)
    }
  })
}
function mercury(b){
  b.at(83.416,57.436,-15.611,Math.atan2(-.948,-.317),()=>{
    const h=7.14,span=33.218
    b.box(16.322,h,0,34.311,.472,20.26,0x977051,'metal')
    b.box(16.41,h+.516,.5,33.267,.719,19.44,0x584235,'metal')
    for(const d of [-1,1]){
      panels(b,14.026,-.51,d*9.553,13.83,7.556,1.093,0x926f53)
      glassWall(b,.11,7.118,-.51,h,d*9.661)
      glassWall(b,20.866,span,-.51,h,d*9.661)
    }
    front(b,span,-9.622,9.622,-.67,h)
    front(b,0,-9.623,-3.497,-.504,h)
    front(b,0,3.488,9.637,-.504,h)
    for(let j=0;j<6;j++){
      const x=2.638+5.362*j
      for(const d of [-1,1]){
        const u=d*(2.162+1.11*(j%2))
        const height=h-.514-(j%3)*.173
        b.pipe([x,height-.061,u],[x,height+.074,u],2.61,0xc09b6b,'paint',2.412,b.level?8:16)
        if(!b.level){
          b.pipe([x,height-.115,u],[x,height-.056,u],.336,warm,'stationLight',.336,9)
          b.pipe([x,height,u],[x,h-.084,u],.554,wood,'metal',.672,11)
        }
      }
    }
    b.box(.828,5.247,0,1.871,.277,18.742,0x773e2d,'metal')
    entranceSign(b,ka.title,-.142,4.178,.1,-Math.PI/2,7.111)
    beacon(b,-.68,-.087,-4.328,-Math.PI/2)
  })
}

export function cityEntries(b){
  if(Math.abs(b.cx-te.x)<181&&Math.abs(b.cz-te.z)<221){
    b.at(te.x,0,te.z,te.yaw,()=>{
      if(owned(b,te,138.34,-32.8))wellesley(b)
      albert(b)
    })
  }
  if(Math.abs(b.cx-ka.x)<134&&Math.abs(b.cz-ka.z)<154){
    b.at(ka.x,0,ka.z,ka.yaw,()=>{
      if(owned(b,ka,-84.16,18.545))beresford(b)
      if(owned(b,ka,88.112,-2.845))mercury(b)
    })
  }
}
