// Engineering 405. The old building outline and median roof miss both
// stair cores and the laboratories above the first two storeys. Floor,
// louvre and plant elevations are from BA32_1000_3704, NZ24_Auckland.
// Reference elevations and photographs:
// https://www.thermosash.co.nz/project-gallery/education/university-of-auckland-engineering-405/
// https://cdn.architecturenow.co.nz/articles/of-lollies-and-eloquent-eyebrows/
// https://www.auckland.ac.nz/en/engineering/about-the-faculty/facilities/building-programme.html
import {elevation,rectangle,walls,roof,entrance,slate,steel,zinc,ivory,black,silver} from './university-science-parts.js'

const x0=76.23,x1=103.915,a=-158.437,b=-66.886
const top=78.286,sill=46.644
const ink=0x172130,grey=0x989999,pearl=0xbbb7af,blue=0x3c697d,glint=0x4d7e97
const vents=0x596065

// Each blade is a sloped metal surface with a folded front lip.
// These are measured gradients in percent, one per storey. Fit the
// laser returns in a 2.5 m strip at the tip of each louvre, compensated
// for its 0.572 fall, against a 1.4215 m repeat at the fixed right pin.
// The central bays differ in width on either side of the atrium.
const angles=[
  [-7,-5,0,4,2,-3,-3,-2],[-7,-1,11,17,13,9,1,-4],
  [-2,9,21,26,26,18,8,-1],[5,18,34,42,35,26,13,-1],
  [10,22,44,53,47,33,19,3],[14,26,49,68,52,33,19,12],
  [13,28,47,59,50,33,20,2],[6,20,36,44,39,31,13,2],
  [3,11,22,29,29,22,10,0],[-5,3,13,17,16,10,1,-3],
  [-5,-5,1,5,3,2,-1,-5],[-4,-5,-8,-17,-19,-11,1,4],
  [-3,-17,-24,-31,-32,-24,-15,-2],[-11,-25,-35,-44,-44,-34,-22,-8],
  [-13,-27,-38,-53,-56,-41,-25,-12],[-9,-25,-33,-45,-48,-39,-24,-16],
  [-4,-10,-19,-25,-28,-24,-16,-5],[9,8,4,-1,-1,0,2,1],
  [18,22,21,19,17,13,12,10],[26,33,38,37,33,26,23,11],
  [32,41,50,51,45,35,31,11],[40,49,60,60,52,36,23,7],
  [40,51,73,70,51,29,11,5,-2],[40,51,69,66,43,16,-7,-18,-27],
  [36,45,53,53,36,7,-20,-25,-16],[30,38,46,46,26,4,-24,-27,-18],
  [23,31,36,37,22,3,-13,-20,-25],[19,23,28,28,23,7,-6,-12,-17],
  [8,13,18,20,19,10,1,-2,5]
]
const middle=[-123.65,-119.35,-115.05,-111.43,-108.26,-104.80]
const centre=i=>i<11?-156.73+3*i:i<17?middle[i-11]:-101.26+3*(i-17)
const plinth=p=>Math.min(sill,42.315+Math.max(0,p-9.231)*.352)
function blade(f,e,r,y,slope,w){
  const width=w/Math.hypot(1,slope)
  const l=r-width,h=y+slope*width
  const edgeA=e.at(l,h-.172,.907),edgeB=e.at(r,y-.172,.907)
  // Asymmetric bracket on the hinge side, stainless lip and underside
  // left individually shaded. At a distance retain the metal edge only.
  const nearA=e.at(l,h+.264,.145),nearB=e.at(r,y+.264,.145)
  if(!f.coarse){
    f.face(0x777e80,edgeA,edgeB,nearB,nearA,25)
    f.face(0x2c3640,nearA,nearB,edgeB,edgeA,25)
  }
  const t=f.coarse?.175:.089
  f.face(0xd1d4d6,e.at(l,h-.172-t,.907),e.at(r,y-.172-t,.907),edgeB,edgeA,25)
}
function fins(f,e){
  e.pane(0,e.w,42.144,top,0,glint,59,8,0,71)
  for(let j=0;j<8;j++){
    const y=top-4.2645*j
    if(!f.far)e.panel(0,e.w,y-.085,y,.017,ink)
  }
  if(f.far)return
  for(let i=0;i<angles.length;i++){
    const p=b-centre(i),knots=angles[i]
    const width=i>=11&&i<=16?2.194:1.946
    const r=p+.961
    const bottom=plinth(p),left=p-width*.521
    e.panel(r-.065,r+.046,bottom,top,.028,ink)
    e.panel(left-.012,left+.063,bottom,top,.028,ink)
    if(!f.coarse)e.panel(r+.059,r+.531,bottom,top,.025,0x396472)
    for(let j=0;j<=24;j++){
      const y=77.423-1.4215*j
      if(y<bottom+.27)break
      const k=Math.floor(j/3),fraction=j/3-k
      const g=(knots[k]*(1-fraction)+(knots[k+1]??knots[k])*fraction)/100
      blade(f,e,r,y,g,width)
    }
  }
}

function east(f,e){
  fins(f,e)
  const wall=0xbebcb2
  // The service street falls about six metres along the base, while
  // the dark, double-height laboratory remains on the level.
  const strip=(l,r,yl,yr,tl,tr,d,col,mode=18)=>{
    f.face(col,e.at(l,yl,d),e.at(r,yr,d),e.at(r,tr,d),e.at(l,tl,d),mode)
  }
  const shoulder=p=>Math.max(34.946,39.058-.053*p)
  for(const [l,r] of [[0,9.231],[9.231,21.529],[21.529,e.w]]){
    const topL=plinth(l),topR=plinth(r)
    const lowL=shoulder(l),lowR=shoulder(r)
    strip(l,r,26.19,26.19,lowL,lowR,.114,wall,22)
    f.glass(0x284451,1,Math.round((r-l)/1.544),2,
      e.at(l,lowL,.065),e.at(r,lowR,.065),e.at(r,topR,.065),e.at(l,topL,.065),33)
    strip(l,r,topL-.079,topR-.079,topL+.116,topR+.116,.152,ink)
    strip(l,r,lowL-.141,lowR-.141,lowL,lowR,.165,ivory)
    if(!f.coarse){
      for(let p=l+.234;p<r;p+=.458){
        const bevel=p+.063
        e.panel(p,bevel,28.17,shoulder(p)-.144,.133,0x999a92)
      }
    }
  }
  for(const [l,r,base] of [[1.971,12.916,36.68],[14.06,15.51,35.844],[21.502,26.334,35.54],
    [33.833,47.576,33.894],[50.881,56.859,33.038],[61.849,71.815,32.261],
    [77.403,78.953,30.51],[82.959,89.024,30.693]]){
    const y=base-.233,t=base+1.85
    e.panel(l-.108,r+.108,y-.089,t+.102,.155,ink)
    e.pane(l,r,y,t,.166,0x273c43,Math.ceil((r-l)/1.27),1,1,63)
    if(!f.coarse)e.panel(l-.119,r+.118,y-.089,y,.245,slate)
  }
  if(!f.coarse){
    e.posts(0,e.w,35.014,42.153,59,.109,.037,ink,.037)
    e.sign(80.244,33.325,.188,1.322,.402,'405',ink)
  }
}

function stairTower(f,north){
  const low=north?29.17:42.572
  const v0=north?-164.168:b-.06,v1=north?a+.016:-62.428
  const l=83.812,r=94.216
  const ring=rectangle(l,v0,r,v1)
  const [s,e,n,w]=walls(f,ring)
  const front=north?n:s
  const high=79.18
  for(const edge of [front,e,w]){
    edge.panel(0,edge.w,low,high,0,0x96938e,25)
    if(!f.coarse)for(let p=.474;p<edge.w;p+=.472)edge.panel(p,p+.021,low,high,.015,0x585b5d)
  }
  roof(f,ring,high,zinc)
  if(!north){
    // The upper flights cantilever over the path to Architecture.
    roof(f,ring,low,slate,true)
    const plinth=rectangle(l,v0,r,-64.212)
    for(const edge of walls(f,plinth).slice(0,2))edge.panel(0,edge.w,34.584,low,.038,pearl,22)
    const gate=elevation(f,[l,v0],[l,-64.212])
    gate.pane(0,gate.w,38.86,low,0,ink,2,1,1)
    gate.panel(0,gate.w,35.773,38.86,0,slate)
  }
  const at=(p,y,d)=>front.at(north?p:front.w-p,y,d)
  for(let j=0;j<(north?10:8);j++){
    const y=72.557-j*4.277
    const h=.894,span=3.092,end=7.041
    if(y<low+.33)break
    // The stair glazing folds around the return and then follows the
    // stair flight. The thin matching joints run in the opposite pitch.
    e.pane(0,e.w,y,y+h,.041,blue,3,1,0,j+41)
    front.pane(north?0:front.w-span,north?span:front.w,y,y+h,.045,blue,2,1,0,j+31)
    const face=(edge,tint,below,above,d)=>{
      const points=[at(span,y+below,d),at(end,y+2.138+below,d),at(end,y+2.138+above,d),at(span,y+above,d)]
      if(!north)points.reverse()
      if(edge)f.glass(tint,0,2,1,...points,j+36)
      else f.face(tint,...points)
    }
    face(false,ink,-.056,h+.054,.038)
    face(true,blue,0,h,.047)
    if(!f.coarse){
      const p=front.at(0,y,.045),q=front.at(front.w,y,.045)
      f.strip(p,q,.037,slate,front.n)
      f.strip(at(span,y,.061),at(end,y-2.138,.061),.053,slate,front.n)
      f.strip(at(end,y+2.138+h,.061),at(end+1.548,y+2.138+.026,.061),.063,ink,front.n)
    }
  }
  w.pane(.96,w.w-.651,low+4.279,high-1.656,.034,ink,1,10,1,22)
  if(north){
    front.panel(0,front.w,27.13,34.598,.075,0xc8c5bb,22)
    entrance(f,front,6.315,front.w,32.249,35.893,'405')
  }
}

const shade=[0x903127,0xdd6e2c,0xa5411f,0x8b2e21,0xf9bb2b]
function west(f,e){
  const wallY=79.11
  e.panel(0,e.w,31.67,wallY,0,pearl,25)
  e.panel(0,e.w,wallY-.136,wallY,.062,slate)
  for(let i=0;i<=4;i++){
    const like=i===0||i===4,p=8.589+i*18.586,gap=2.048
    f.box(x0-.226,41.721,a+p,1.622,38.831,gap*2,0xc4c0b7,pearl,true)
    for(const side of [-1,1]){
      const u=p+side*1.882
      e.panel(u-.138,u+.138,46.032,80.429,1.067,ink)
      e.panel(u-.076,u+.076,46.209,80.42,1.079,0x9cb1b0)
    }
    if(like){
      const end=i===0?0:p+gap,k=i===0?p-gap:e.w
      e.panel(end+.83,k-.902,48.29,77.316,.019,vents,26)
      if(!f.far)e.posts(end+.834,k-.901,48.29,77.316,4,.048,.061,pearl)
    }
    if(i===4)continue
    const start=p+gap,stop=p+18.586-gap
    for(let row=0;row<7;row++){
      const y=73.671-4.271*row,t=y+2.625
      e.panel(start,stop,y-1.39,y-1.335,.024,slate)
      for(let k=0;k<4;k++){
        const u=start+2.107+k*3.431
        const col=shade[(k*(i+1)+i*2+row*3+(row>>1))%shade.length]
        e.panel(u-.858,u+.858,y-.061,t+.064,.032,ink)
        e.pane(u-.779,u+.719,y,t,.048,0x33434a,1,1,1,row+i*8+k)
        e.panel(u-.756,u+.129,y+.035,t-.041,.073,col,25)
        if(f.coarse)continue
        // Bent vertical return with a shelf on the sunny side.
        f.face(col,e.at(u-.037,y,.069),e.at(u+.572,y,.598),
          e.at(u+.572,t,.598),e.at(u-.037,t,.069),25)
        const roofY=t-.394
        const plate=[e.at(u-.788,roofY,.024),e.at(u+.407,roofY,.024),
          e.at(u+.633,roofY,.821),e.at(u-.788,roofY,.821)]
        f.face(0x272a2a,...plate)
        f.face(steel,...plate.reverse(),25)
      }
    }
    if(!f.coarse)for(let q=start+.564;q<stop;q+=.541)e.panel(q,q+.016,49.28,wallY,.034,0x6a6c6b)
  }
}
function headwall(f,e,north){
  const w=e.w
  const l=north?0:w-9.699,r=north?9.699:w
  e.panel(0,w,26.882,top,-.092,pearl,25)
  e.pane(l,r,north?34.946:38.54,top,0,glint,6,north?10:9,0,44)
  if(north){
    e.panel(l,r,26.898,34.948,.113,0xc8c7bd,22)
    e.pane(.617,4.07,30.616,32.737,.139,ink,3,1,1)
    e.pane(0,r,34.946,sill,.077,0x2c444d,6,2,1)
    e.panel(0,r,sill-.074,sill+.064,.113,ink)
    if(!f.far)for(let i=0;i<3;i++){
      for(let j=0;j<22;j++){
        const y=77.423-1.4215*j
        if(j>=5&&j<10||j>=15&&j<19)continue
        blade(f,e,i*3+2.429,y,-.042,1.973)
      }
    }
  }
  const u=north?w-7.5:0
  e.panel(u+.916,u+4.91,42.849,77.254,.047,vents,26)
  if(!f.coarse){
    e.posts(u+.916,u+4.91,42.849,77.254,4,.081,.063,pearl)
    for(let j=0;j<9;j++){
      const y=42.886+4.264*j
      e.panel(u,u+7.5,y,y+.051,.094,slate)
    }
  }
}

function plant(f){
  // Two separated plant decks with four paired air intakes at the south
  // end. The rows of narrow stacks sit on the long western penthouse.
  f.box(86.65,77.512,-113.343,6.17,2.762,94.36,0xa3a7a5,zinc)
  f.box(84.961,77.565,-112.954,10.694,3.318,75.993,0x888e8e,zinc)
  f.box(94.328,77.55,-115.216,10.79,4.151,29.81,0x858b8a,zinc)
  f.box(94.677,77.538,-91.043,6.224,1.447,20.484,slate)
  for(const v of [-98.06,-94.14,-89.006,-85.053]){
    f.box(94.829,78.93,v,4.499,2.425,3.021,slate,steel)
    if(!f.coarse)f.placed(94.829,v,0,()=>{
      for(const u of [-1.122,1.122]){
        f.b.pipe([u,81.252,0],[u,82.86,0],.907,silver,'metal',1.128,11)
        f.b.pipe([u,82.86,0],[u,82.87,0],.906,slate,'metal',.906,11)
      }
    })
  }
  if(f.far)return
  for(const v of [-146.44,-142.18,-137.48,-133.275,-128.96,-125.46,-120.77,-104.12,-100.62,-93.53,-89.184,-85.712,-81.312]){
    for(let i=0;i<2;i++){
      const u=83.753+i*2.937
      if(f.coarse)f.box(u,80.82,v,.631,4.008,1.381,steel)
      else for(const sign of [-1,1]){
        const z=v+.692*sign
        f.line([u,80.792,z],[u,84.781,z],.408,steel)
        f.box(u,84.312,z,.489,.553,.489,zinc,slate)
      }
    }
  }
}

export function engineering405(f){
  const plan=rectangle(x0,a,x1,b)
  const [s,e,n,w]=walls(f,plan)
  east(f,e)
  west(f,w)
  for(const end of [true,false]){
    headwall(f,end?n:s,end)
    stairTower(f,end)
  }
  roof(f,plan,77.566,0x898a84)
  for(const edge of [s,e,n,w])edge.panel(0,edge.w,77.558,top,-.107,slate)
  plant(f)
}
