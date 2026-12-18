// The original Science block, 301, predates its larger neighbour to the
// south. There are three runs of scoria shelves, with two exposed stair
// cores and red sheet-metal fascias. The unequal spans are surveyed.
// https://www.auckland.ac.nz/en/science/about-the-faculty/our-faculty/locations-and-maps.html
// https://cdn.architecturenow.co.nz/articles/social-pathways-university-of-auckland-science-centre-architectus/
import {roof,rectangle,walls,elevation,entrance,silver,steel,slate,black,ivory} from './university-science-parts.js'

const l=-71.104,r=-1.053,a=-59.786,b=-43.158
const oxide=0x873628,red=0x9d4939,pale=0xb8b7ad,scoria=0x785349
const brown=0x6b5047,weathered=0x7d766b
const podium=50.317,apron=45.06,head=77.454,crown=80.732
export const block301=(u,v,radius)=>u>l-radius&&u<r+radius&&v>a-radius&&v<b+.86+radius

function lobby(f){
  const ring=rectangle(l,a,r,b+.853)
  const [s,e,n,w]=walls(f,ring)
  for(const side of [s,w]){
    side.panel(0,side.w,37.177,podium,0,brown,22)
    side.pane(.216,side.w-.219,45.771,podium-.315,.019,0x365361,Math.round(side.w/2.136),1,1,48)
  }
  n.panel(0,n.w,39.481,podium,.021,0x826050,22)
  for(const [i,j] of [[.614,15.738],[25.787,43.498],[52.41,n.w-1.31]]){
    n.pane(i,j,46.988,49.789,.057,0x435057,Math.round((j-i)/2),1,1,44)
    if(!f.coarse)n.posts(i,j,46.977,49.778,Math.round((j-i)/2),.104,.117,pale)
  }
  // The entrance returns past the narrow glass link into 302.
  const facade=elevation(f,[r,-37.877],[r,a])
  const q=facade.w
  facade.panel(0,q,40.47,apron,0,weathered)
  facade.pane(0,7.539,apron,49.618,0,0x374852,4,1,24,114)
  entrance(f,facade,7.539,13.195,apron,49.625,'Science Centre   301')
  facade.pane(13.195,q,apron,49.618,0,0x374652,5,1,24,114)
  facade.panel(0,q,49.617,podium,0,brown,22)
  if(!f.coarse){
    facade.posts(0,7.539,apron,49.619,4,.104,.085,slate)
    facade.posts(13.195,q,apron,49.619,5,.104,.083,slate)
    for(const p of [1.852,6.742,14.112,19.344])f.light(.051,49.569,-37.882-p,.104,1.622,apron)
    facade.bar(0,46.274,7.476,46.274,.122,.087,silver)
    facade.bar(13.191,46.274,q,46.274,.122,.088,silver)
    facade.sign(16.949,48.017,.151,3.107,.669,'Science   301')
  }
  f.box(-35.729,49.694,-51.418,71.483,.621,18.411,brown,0x83786f,true)
  f.box(-22.575,49.615,-40.278,45.566,.697,5.147,scoria,weathered,true)
  roof(f,ring,podium,0x746963)
}

function stripWindows(f,e,bays){
  const width=e.w
  const bottom=51.252
  e.panel(0,width,podium-.01,bottom,0,brown,22)
  e.pane(0,width,bottom,head,0,0x564e4e,bays*2,8,1,132)
  e.panel(0,width,head,79.924,.021,oxide,25)
  if(f.far)return
  for(let i=0;i<=bays;i++){
    const u=i*width/bays
    e.panel(u-.114,u+.114,podium,head,.046,pale,22)
    if(i&&i<bays)e.panel(u-.043,u+.043,podium,head,.071,ivory)
    if(f.coarse)continue
    for(let j=0;j<8;j++){
      const y=51.227+j*3.348
      f.face(weathered,e.at(u-.126,y-.183,.132),e.at(u-.126,y+.366,1.054),
        e.at(u-.126,y+.571,1.054),e.at(u-.126,y+.571,.133),22)
      f.face(0xa29f95,e.at(u+.122,y-.181,.139),e.at(u+.122,y+.571,.14),
        e.at(u+.122,y+.571,1.051),e.at(u+.122,y+.372,1.052),22)
      e.panel(u-.124,u+.122,y+.375,y+.585,1.056,pale)
      f.face(weathered,e.at(u-.124,y-.183,.124),e.at(u+.124,y-.183,.124),
        e.at(u+.124,y+.376,1.055),e.at(u-.124,y+.376,1.055),22)
    }
  }
  if(!f.coarse){
    for(let i=0;i<8;i++){
      const y=51.431+i*3.349
      e.panel(0,width,y+1.563,y+1.631,.052,steel)
      e.panel(0,width,y+1.643,y+1.784,.054,0x777065)
    }
    for(let p=.085;p<width;p+=.224)e.panel(p,p+.033,head+.141,crown-.066,.959,0x6d3029)
  }
}

function labs(f,left,right,bays){
  const shell=rectangle(left,a,right,b)
  const [s,e,n,w]=walls(f,shell)
  for(const edge of [s,n])stripWindows(f,edge,bays)
  if(left===l)stripWindows(f,w,5)
  if(right===r)stripWindows(f,e,5)
  const x=(left+right)*.5,z=(a+b)*.5
  const span=right-left
  // Each edge is a deep ledge with a weathered terracotta face. Awning
  // brackets are drawn separately to retain the scalloped shadow line.
  for(let i=0;i<8;i++){
    const y=51.224+3.348*i
    f.box(x,y-.548,z,span+1.842,.593,b-a+1.864,scoria,brown,true)
    if(!f.coarse)f.box(x,y-.042,z,span+1.856,.093,b-a+1.878,0x58443c,0x58443c)
  }
  f.box(x,head,z,span+1.885,crown-head-.077,b-a+1.885,red,0x925043,true)
  f.box(x,crown-.116,z,span+1.986,.104,b-a+1.992,oxide,0x8e5045)
  f.box(x,crown-.04,z,span-.082,.08,b-a-.048,steel,0x928e83)
}
function core(f,u){
  const plan=rectangle(u-4.551,-58.637,u+4.551,-43.874)
  const [south,east,north,west]=walls(f,plan)
  const y=82.212
  for(const e of [north,south]){
    e.panel(0,e.w,49.892,y,.018,0x8b8377,22)
    e.pane(2.66,5.985,50.27,81.361,.04,0x353c40,2,9,1,24)
    if(!f.far)for(let i=0;i<9;i++){
      const h=51.079+i*3.388
      e.panel(0,e.w,h,h+.085,.048,0x625e57)
      if(!f.coarse)e.panel(2.593,6.078,h+.083,h+.355,.096,0xb2a99a)
    }
    for(const p of [1.085,7.939])e.bar(p,50.169,p,84.954,.159,.489,0x91897d,.422)
  }
  for(const e of [east,west])e.panel(0,e.w,50.212,y,0,weathered,22)
  roof(f,plan,y,steel)
  for(const p of [u-3.891,u+3.872]){
    f.box(p,80.434,-51.249,1.131,3.845,14.698,0x8c8276,0x888378)
    f.box(p,84.239,-51.244,1.276,.617,14.78,slate,0x767c7d)
    if(!f.far){
      for(let j=0;j<6;j++)f.box(p,84.841,-57.661+2.529*j,1.18,.234,.302,0x929896)
    }
  }
}

function link(f){
  // The 302 connection passes behind the easternmost run of windows,
  // visible on edge from Symonds Street as a blue glazed slot.
  const ring=rectangle(-46.266,-43.216,-15.67,-37.789)
  const [,e,,w]=walls(f,ring)
  for(const side of [e,w]){
    side.pane(0,side.w,podium,77.395,0,0x4f7990,3,8,0,18)
    if(!f.far){
      side.posts(.035,side.w-.035,podium,77.498,3,.06,.064,black)
      for(let i=1;i<8;i++){
        const y=50.713+i*3.35
        side.panel(0,side.w,y-.076,y+.058,.064,black)
      }
    }
  }
  roof(f,ring,77.548,0x67747b)
  if(!f.coarse)for(let j=0;j<11;j++)f.box(-45.818+j*2.913,77.504,-40.476,.103,.129,5.589,black)
}
export function science301(f){
  lobby(f)
  labs(f,l,-54.382,5)
  labs(f,-45.664,-26.864,6)
  labs(f,-17.781,r,5)
  core(f,-49.921)
  core(f,-22.298)
  link(f)
}
