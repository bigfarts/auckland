import {stations,localPoint,groundPoint} from './station-index.js'
import {headwall,ease,seatExit} from './terrain-headwall.js'

// The Manukau Branch enters a common two-track box below Lambie Drive.
// A bare-earth interpolation placed the slip road on a downward slope
// into the box and the adjacent path on the tracks. Follow the upper
// LiDAR returns across both and carry the lower profile independently.
const station=stations.get('Manukau')[0]
const mix=(a,b,t)=>a+(b-a)*t
export const lambieTunnel=id=>id===1396810350||id===1041894054
export const lambieSoffit=5.811
export function lambieExit(fw){
  seatExit(fw,598204514,11,[25.498,25.521,25.553,25.572,25.588])
  seatExit(fw,598204491,8,[25.588,25.599,25.602,25.598,25.578,25.543,25.493,25.444])
}

// Metres in the station frame. The two old retaining polylines turn
// across the tunnel at its east opening. Keep the surveyed sidewalls
// and terminate on the walls of the station's own platform excavation.
const east=[
  // u, outer edges, ballast, levels behind the wall caps
  [-176.24,-.736,12.633,19.222,25.783,25.701],
  [-169.6,-.488,12.974,19.311,26.193,25.81],
  [-155.1,-.382,13.133,19.446,26.284,25.951],
  [-132.4,-.176,13.265,19.68,26.633,26.147],
  [-111.2,.047,13.297,19.917,26.749,26.237],
  [-92.78,.189,13.326,20.121,26.994,26.591],
  [-88.5,-3.284,15.055,20.181,27.168,27.168]
]
const edge=(row,k)=>[...groundPoint(station,row[0],row[k]),row[k+3],row[3]-.148]
export function lambieWall(s,path){
  const x=10797.4-s.x,z=15547.6-s.z
  // The closed outline of the platform cut (OSM 931253226) crosses
  // both running lines. Manukau station supplies both inner walls.
  if(path.length===14&&Math.abs(s.x+path[0]*.1-10929.6)+Math.abs(s.z+path[1]*.1-15495)<.048)return true
  return Math.abs(path[0]*.1-x)+Math.abs(path[1]*.1-z)<.048||
    Math.abs(path.at(-2)*.1-x)+Math.abs(path.at(-1)*.1-z)<.048
}
export function lambieBanks(put){
  headwall(put,east.map(r=>edge(r,1)).reverse())
  headwall(put,east.map(r=>edge(r,2)))
  // The return on the west side supports the edge of the motorway.
  headwall(put,[
    [...groundPoint(station,-257.1,23.742),24.966,19.827,0],
    [...groundPoint(station,-247.6,21.462),25.137,19.14],
    [...groundPoint(station,-238.3,19.968),25.264,18.998],
    [...groundPoint(station,-232.1,18.57),25.347,18.969]
  ],false)
}

const mouths=[
  {x:10751.275,z:15579.05,tx:-.871577,tz:.490259,y:19.085,rim:25.288},
  {x:10801.90,z:15552.475,tx:.936103,tz:-.351727,y:19.235,rim:25.471}
]
const outward=(p,x,z)=>(x-p.x)*p.tx+(z-p.z)*p.tz
const side=(p,x,z)=>(x-p.x)*p.tz-(z-p.z)*p.tx

export function lambieGrade(x,z,h){
  if(x<10726||x>10891||z<15498||z>15600)return h
  const [u,v]=localPoint(station,x,z)
  if(u< -175.7&&u> -239.17&&v> -8&&v<28){
    const rise=25.32+.019*(v-5)+.0017*(u+208)+.078*ease((v-8)/12)
    const road=Math.max(25.244,Math.min(25.779,rise))
    const cover=ease((u+239.17)/5.22)*ease((v+8)/5.9)*ease((28-v)/6.5)
    h=mix(h,road,cover)
  }
  if(u>east[0][0]&&u<east.at(-1)[0]){
    let i=1
    while(east[i][0]<u)i++
    const a=east[i-1],c=east[i],t=(u-a[0])/(c[0]-a[0])
    const at=k=>mix(a[k],c[k],t)
    const l=at(1),r=at(2)
    if(v>l&&v<r)h=at(3)-.151
    else{
      const distance=Math.max(l-v,v-r)
      h=mix(h,at(v<l?4:5),ease((5.4-distance)/3.62))
    }
  }
  // Hold the formation below the invert on the exterior side of each
  // portal. The change of level is entirely within the concrete collar.
  for(const p of mouths){
    const d=Math.abs(side(p,x,z)),l=outward(p,x,z)
    if(d>7.24||l< -8||l>11.97)continue
    const w=ease((7.24-d)/1.753)*ease((11.97-l)/4.48)*ease((l+8)/3.75)
    const target=mix(p.rim,p.y-.176,ease((l+2.667)/2.775))
    h=mix(h,target,w)
  }
  return h
}

export const atLambie=(x,z,r)=>x>10713-r&&x<10894+r&&z>15508-r&&z<15608+r
export function lambiePaving(g){
  g.save()
  // Common ballast bed through the open cut. In the switch between
  // the two masks the default ground colour would be grass.
  g.save()
  g.transform(station.tx,station.tz,-station.tz,station.tx,station.x,station.z)
  g.fillStyle='#005600'
  g.beginPath()
  for(const [u,a] of east)g.lineTo(u,a)
  for(let i=east.length-1;i>=0;i--)g.lineTo(east[i][0],east[i][2])
  g.closePath()
  g.fill()
  g.restore()
  g.globalCompositeOperation='destination-out'
  g.fillStyle='#000'
  for(const p of mouths){
    g.beginPath()
    for(const [u,d] of [[-4.383,-5.81],[-4.383,5.81],[3.827,5.81],[3.827,-5.81]]){
      g.lineTo(p.x+d*p.tz+u*p.tx,p.z-d*p.tx+u*p.tz)
    }
    g.closePath()
    g.fill()
  }
  g.restore()
}

// The LINZ polygon on the west face (4140388) is this headwall.
// Anchor one collar per portal to the outer end of the southern track.
export function lambieFront(b,e){
  if(e.id!==1396810350)return
  for(const p of mouths){
    const end=p.tx<0?e.a:e.b
    if(Math.hypot(end.x-p.x,end.z-p.z)>2.4||!b.covers(p.x,p.z))continue
    const {x,z,tx,tz,y,rim}=p
    b.at(x,y,z,Math.atan2(tx,tz),()=>{
      const w=5.437,t=lambieSoffit,h=rim-y,foot=-.189
      const col=0xb3afa3,seal=0x636057
      b.box(0,(t+h)*.5,-2.365,12.848,h-t,5.789,col,'pierFace',.62)
      b.box(0,h-.049,.461,13.053,.267,.367,0xd6d1c5,'pierFace',.82)
      b.box(0,foot-.195,2.108,11.92,.392,5.394,0x76736b,'stationStone')
      for(const s of [-1,1]){
        const d=s*w,a=s*(w-.716)
        b.box(d+s*.486,(h+foot)*.5,-2.096,.978,h-foot,5.293,col,'pierFace',.49)
        b.box(s*5.138,.009,2.145,1.786,.427,4.89,0xaaa798,'stationStone',.53)
        b.box(s*4.311,.228,2.145,.112,.016,4.89,0xbc9b39)
        b.face('stationStone',col,[d,t-.711,.533],[a,t,.533],[d,t,.533])
        b.line(d,foot,.573,d,t-.711,.573,.156,.155,0xaaa899,'pierFace')
        b.line(d,t-.711,.573,a,t,.573,.155,.155,0xaaa899,'pierFace')
        // Tie the roof plate and maintenance shelves back to the bank.
        const u=4.986
        const at=(d,z,h)=>[s*d,h,z]
        const back=Math.min(h,Math.max(.66,b.ground(x+s*6.4*tz+u*tx,z-s*6.4*tx+u*tz)-y+.201))
        for(const v of [w+.056,w+.78]){
          b.face('pierFace',col,at(v,.496,foot),at(v,u,foot),at(v,u,back),at(v,.496,h),null,[.343,.343,1,1])
        }
        b.face('pierFace',col,at(w+.056,u,foot),at(w+.78,u,foot),at(w+.78,u,back),at(w+.056,u,back))
        b.face('pierFace',col,at(w+.056,.496,h),at(w+.056,u,back),at(w+.78,u,back),at(w+.78,.496,h))
        b.face('pierFace',col,at(4.19,4.56,-.345),at(w+.163,4.56,-.345),
          at(w+.163,4.56,Math.min(back,1.186)),at(4.19,4.56,.216))
        if(b.level===2)continue
        for(const h of [1.113,.571])b.line(s*5.028,h,.233,s*5.028,h,4.421,.064,.068,0x8b8f8d,'metal')
        for(const u of [.324,2.309,4.369])b.box(s*5.028,.674,u,.064,.972,.073,0x828784,'metal')
        for(let j=0;j<5;j++){
          const f=.673+j*1.102
          b.box(d+s*.46,f,.562,.075,.075,.031,seal,'metal')
        }
      }
      b.box(0,t,.573,9.452,.143,.149,0xa5a395,'pierFace',.63)
      if(!b.level){
        for(let j=-5;j<=5;j++)b.box(j*1.137,h+.046,.649,.018,.142,.025,seal,'metal')
        for(const d of [-2.11,2.11])b.box(d,t-.064,-1.172,1.032,.053,.109,0xffeec5,'stationLight')
      }
    })
  }
}
