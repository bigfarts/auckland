// Harbour Hockey. The two turfs on opposite sides of the clubhouse
// have different elevations. Use a single survey datum on both.
import {frame} from './architecture-frame.js'
import {hockeyAxis,hockeyPoint,isHockeyCentre,centreWall} from './architecture-hockey-centre-plan.js'
import {hockeyRoof,hockeyCanopy} from './architecture-hockey-canopy.js'
import {solid,terraces} from './architecture-hockey-terraces.js'

const graphite=0x343d41,cap=0x525b5c,claret=0x922536,concrete=0x999d9a,aluminium=0xc0c3bd
const low=31.12,deck=36.72
const [north,south,east,west]=centreWall

function undercroft(b,f){
  f.box((north+south)/2,low,(east+west)/2,south-north,deck-low,west-east,
    concrete,0xb0b0aa)
  // The dark recessed strip under the smaller bank is backed by the
  // change-room wall. Leave the two end passages and east apron open.
  f.box(11.86,33.22,-34.19,39.95,2.58,3.42,0x565d5d)
  solid(b,11.86,-34.19,39.95,3.42)
  if(f.far)return
  for(const [l,r,z,y,h] of [
    [-19.12,-10.04,east-.023,32.55,1.54],[4.01,33.68,east-.023,32.56,1.48],
    [43.46,47.17,east-.023,32.58,1.46],[-19.2,-8.99,west+.023,34.18,2.18],
    [32.113,47.28,west+.023,34.22,2.13]
  ]){
    const [a,d]=z<-40?[r,l]:[l,r]
    f.glass(0x39464a,0,Math.ceil((r-l)/1.38),1,[a,y,z],[d,y,z],[d,y+h,z],[a,y+h,z])
  }
  if(!f.coarse){
    // Close the return at the two exposed ends of the plate.
    for(const z of [-48.19,-45.77,-42.22]){
      f.box(north-.044,33,z,.102,2.56,1.955,graphite)
      f.glass(0x202c32,0,2,1,[north-.099,33.21,z-.82],[north-.099,33.21,z+.82],
        [north-.099,35.43,z+.82],[north-.099,35.43,z-.82])
    }
    f.box(north-.136,35.55,-44.78,.273,.112,9.09,cap)
    f.box(north-.084,33.22,-39.24,.17,3.16,3.76,claret)
    for(let i=0;i<=22;i++){
      const x=-8.1+i*39.93/22
      f.box(x,33.37,-32.418,.056,2.37,.054,iron)
    }
    for(const y of [34.46,35.57])f.box(11.865,y,-32.41,39.94,.041,.042,iron)
  }
}

const iron=0x7a8282
function lounge(f){
  // Central lounge behind a tall clerestory and the lower end bays.
  // The head follows the rise and two short transitions in the roof.
  for(const dir of [-1,1]){
    const z=dir<0?-48.31:-36.37
    const root=dir<0?0x303f45:0x293b42
    const a=6.26+.095*(z+34.5)/.416,b=32.97-.095*(z+34.5)/.416
    const stations=[-17.34,a,6.26,32.97,b,47.37]
    for(let j=0;j+1<stations.length;j++){
      const l=stations[j],r=stations[j+1]
      const [u,v]=dir>0?[l,r]:[r,l]
      const up=hockeyRoof(u,z)-.816,down=hockeyRoof(v,z)-.816
      const n=Math.max(1,Math.round((r-l)/2.064))
      const joint=Math.min(up,down,39.817)-.155
      f.glass(root,0,n,1,[u,deck,z],[v,deck,z],[v,joint,z],[u,joint,z],j+2)
      f.face(graphite,[u,joint,z],[v,joint,z],[v,down,z],[u,up,z])
      if(dir<0&&Math.min(up,down)>40.55)f.glass(0x4c5c5e,0,n,1,
        [u,39.89,z-.034],[v,39.89,z-.034],[v,down-.214,z-.034],[u,up-.214,z-.034])
      if(!f.coarse){
        for(let t=0;t<n;t++){
          const x=l+(r-l)*t/n
          f.box(x,deck,z+dir*.035,.054,joint-deck,.086,graphite)
        }
        f.box((l+r)*.5,38.49,z+dir*.06,r-l,.048,.103,graphite)
      }
    }
    f.box(15.015,39.103,z+dir*.061,64.8,.263,.159,claret)
    f.box(15.015,deck-.097,z+dir*.065,64.8,.163,.173,cap)
    for(const x of [-17.32,-16.37,31.17,47.25])f.box(x,deck,z+dir*.065,.263,2.47,.211,claret)
  }
  for(const [x,l,r]of [[-17.34,-48.31,-36.37],[47.37,-36.37,-48.31]]){
    f.glass(0x3e4c51,0,7,1,[x,deck,l],[x,deck,r],[x,39.29,r],[x,39.29,l])
    f.face(cap,[x,39.29,l],[x,39.29,r],[x,hockeyRoof(x,r)-.81,r],[x,hockeyRoof(x,l)-.81,l])
  }
  // Recessed entrance on the green. Return the red steel fascia
  // onto the upper glazing, with a dark framed pair of doors below.
  f.box(-18.61,deck-.078,-37.508,2.79,3.053,4.19,claret)
  f.glass(0x354448,0,2,1,[-20.014,deck,-38.05],[-20.014,deck,-35.89],
    [-20.014,39.07,-35.89],[-20.014,39.07,-38.05])
  if(!f.coarse){
    for(const v of [-38.059,-36.97,-35.881])f.box(-20.04,deck,v,.108,2.365,.071,graphite)
    for(const v of [-37.082,-36.858])f.box(-20.132,deck+.943,v,.056,.463,.029,aluminium)
  }
}

function supports(b,f){
  // Raking outside legs at the short ends. The bases and the
  // ordinary columns are the ground obstacles, not the roof edge.
  for(const [u,v,x,w]of [[-22.04,-50.65,-24.82,-51.73],[-25.18,-34.71,-27.55,-34.12],
    [51.94,-50.42,55.33,-52.79],[47.89,-35.26,50.32,-33.31]]){
    f.line([u,31.03,v],[x,hockeyRoof(x,w)-.799,w],.336,graphite)
    const foot=u+(x-u)*.26,outer=v+(w-v)*.26
    solid(b,(foot+u)*.5,(outer+v)*.5,.34+Math.abs(foot-u),.34+Math.abs(outer-v))
  }
  for(const u of [-21.1,-11.41,-5.61,2.38,10.35,17.86,25.6,33.37,40.98,49.56]){
    f.line([u,31.46,-52.65],[u,34.28,-52.65],.31,concrete)
    solid(b,u,-52.65,.317,.317)
  }
  for(const u of [-20.97,-12.01,34.91,40.49]){
    f.line([u,33.12,-33.86],[u,deck-.197,-33.86],.282,concrete)
    solid(b,u,-33.86,.286,.286)
  }
}

function greeting(b){
  const v=-42.71,run=3.35/19.05,u=-25.28-(v+53.55)*run
  const [x,z]=hockeyPoint(u,v),a=-hockeyAxis[2]-Math.PI*.5-Math.atan(run)
  const rise=-.0785/Math.hypot(1,run)
  b.at(x,0,z,a,()=>{
    b.label('Nau Mai, Haere Mai. Welcome to the National Hockey Centre',0,hockeyRoof(u,v)-.379,.036,
      15.683,.692,0xe6e6e2,0x394040,'vinyl',rise)
  })
}

export function hockeyCentre(b,r){
  if(!isHockeyCentre(r))return false
  const f=frame(b,hockeyAxis,0)
  hockeyCanopy(f)
  if(!f.coarse)greeting(b)
  undercroft(b,f)
  lounge(f)
  terraces(b,f)
  supports(b,f)
  return true
}
