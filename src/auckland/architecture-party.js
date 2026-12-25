// Commercial fronts sharing one archived outline. The rear stays with
// the ordinary builder, including both courtyards and all roof plant.
// U runs left to right from Graham Street. V advances into the building.
import {meshSpan} from './streetscape-mesh-fence.js'
import {cornerCafe} from './architecture-party-cafe.js'
import {plateUV} from './architecture-plate.js'
import {courtNear} from './architecture-party-court.js'
import {elevationUV} from './architecture-elevation.js'
import {frame} from './architecture-frame.js'
import {facade} from './architecture-survey-wall.js'
import {axis,point,partyPlan} from './architecture-party-plan.js'

const ivory=0xecebe7,white=0xdadbd7,alloy=0xa4aaac,steel=0x727b7c
const glass=0x536772,smoke=0x35484f,ink=0x323336,slate=0x424448
const foot=19.9
const back=u=>25.022-.05134*u
const end=(u,run=.042)=>back(u)/(1+.05134*run)

function wall(b,u,v,t,d,body=ivory,course=.093){
  const [x,z]=point(u,v),[a,c]=point(t,d),w=Math.hypot(a-x,c-z)
  return facade(b,{x,z,w,nx:(z-c)/w,nz:(a-x)/w},{
    kind:4,base:22.22,frame:white,trim:alloy,body,material:'archBlock',course,salt:243
  })
}

// A strip shares one room behind its mullions. Recess the entire strip,
// including its sill, before inserting the aluminium joinery.
function strip(w,l,r,y,h,n,depth=.093,transom=0,sash=alloy,tone=glass,shop=false){
  w.window(l,r,y,h,{depth,insert:(a,c,low,top,z)=>{
    const p=w.pos,A=p(a,low,z),B=p(c,low,z),C=p(c,top,z),D=p(a,top,z)
    const count=shop?n:Math.max(1,Math.round((r-l)/1.54))
    if(w.far)return w.b.panel(tone,shop?16:0,count,1,A,B,C,D)
    if(shop&&w.b.level<2)w.b.face('balustrade',0x263133,A,B,C,D,plateUV)
    else{
      // Form 18 keeps the café visible on the coarser building.
      const tex=elevationUV(shop?18:0,shop?7:243+Math.round(y*7+l),1,count)
      w.b.face('urbanGlass',tone,A,B,C,D,tex,[.79,.79,.956,.956])
    }
    if(w.b.level>1)return
    for(let j=0;j<=n;j++){
      const x=l+(r-l)*j/n,d=shop?.014:.024
      w.band(x-d,x+d,y,h,z+.047,z-.002,sash,false,w.close&&!shop)
    }
    for(const t of [y+.026,h-.026,transom])if(t>y&&t<h)
      w.band(l,r,t-.025,t+.025,z+.049,z-.003,sash,false,w.close)
  }})
}

// Plain address numerals on the wall or lintel. No tenant branding.
function address(w,x,y,h,d,text){
  if(w.b.level>1)return
  for(const n of text){
    const path=n==='5'?[[.51,1],[.06,1],[.043,.54],[.37,.59],[.54,.462],[.54,.154],[.34,.023],[.073,.046],[0,.146]]:
      n==='7'?[[0,1],[.54,1],[.09,.019]]:n==='1'?[[.06,.78],[.32,1],[.32,0],[.1,0],[.54,0]]:
      n==='2'?[[.02,.8],[.13,.965],[.37,1],[.54,.88],[.53,.64],[.01,.02],[.57,.02]]:
      [[.08,.08],[.29,.025],[.47,.165],[.54,.49],[.5,.85],[.32,1],[.11,.95],[.01,.8],
        [.02,.59],[.19,.455],[.38,.48],[.53,.63]]
    for(let j=1;j<path.length;j++){
      const [a,p]=path[j-1],[c,q]=path[j]
      w.bar(x+a*h,y+p*h,x+c*h,y+q*h,d,.096*h,ink)
    }
    x+=h*.756
  }
}

// The three rows of aluminium blades are open across their full width.
// Their leading edges are the canopy outline, 1.3 m in front of the glass.
function shade(w,y,l,r){
  const {pos:p,b}=w
  w.band(l,r,y-.087,y+.017,1.315,1.264,steel)
  if(b.level>1){
    b.face('metal',alloy,p(l,y,1.288),p(r,y,1.288),p(r,y),p(l,y))
    return
  }
  for(let i=0;i<10;i++){
    const d=.092+i*.124
    b.face('paint',alloy,p(l,y+.025,d+.036),p(r,y+.025,d+.036),p(r,y-.015,d-.036),p(l,y-.015,d-.036))
    if(w.close)b.face('paint',steel,p(l,y-.008,d+.036),p(r,y-.008,d+.036),p(r,y+.025,d+.036),p(l,y+.025,d+.036))
  }
  for(let i=0;i<=16;i++){
    const t=l+(r-l)*i/16
    b.line(...p(t,y-.067,0),...p(t,y-.067,1.29),.045,.077,steel)
    if(y<31&&i%2===0)b.line(...p(t,y+.71,0),...p(t,y,1.253),.022,.024,alloy)
  }
}

function office(b,f){
  const l=1.45,r=12.45,a=end(l,.124),c=end(r)
  const top=31.77
  f.face(0xc7c9c6,[l,top,0],[r,top,0],[r+.042*c,31.72,-c],[l+.124*a,top,-a],27)
  const w=wall(b,0,0,r,0)
  // Two recessed masonry fields, a continuous cross rail and narrow caps.
  w.band(l,l+.263,25.19,32.2,0,-.122,ivory)
  w.band(r-.221,r,25.19,32.2,0,-.122,ivory)
  for(const y of [25.19,28.55]){
    const h=y>28?32.2:28.55
    w.fill(l+.263,r-.221,y,h,-.076)
    w.band(l+.263,r-.221,y,y+.143,0,-.083,white)
  }
  // Return the capping down the roof side of the parapet.
  w.band(l,r,32.064,32.2,.044,-.225,ivory)
  w.poly([[r,31.738],[l,31.738],[l,32.153],[r,32.153]],white,-.214,'paint')
  if(!f.coarse){
    // The amber panel is fixed to the recessed face. Keep the sign
    // tray, corner fasteners and fixings without historical branding.
    w.band(1.91,5.177,27.113,28.041,.018,-.089,0xd39c29)
    for(const x of [1.984,5.102])for(const y of [27.176,27.964])
      w.fill(x-.015,x+.015,y-.016,y+.016,.023,alloy,'paint')
  }
  w.band(l,r,31.69,32.09,-.149,-.225,white)
  address(w,l+.48,31.56,.343,.025,'21')
  w.fill(l,4.04,foot,22.015)
  strip(w,l,4.04,22.015,25.19,3,.072,0,steel,glass,true)
  w.fill(4.04,4.75,foot,25.19)
  w.fill(4.75,9.55,foot,22.17)
  strip(w,4.75,9.55,22.17,25.19,5,.271,0,steel,glass,true)
  w.fill(9.55,10.16,foot,25.19)
  w.fill(10.16,12.19,foot,22.22)
  strip(w,10.16,12.19,22.22,25.19,2,.145,0,white)
  w.fill(12.19,r,foot,25.19)
  if(!f.coarse){
    w.band(l,r,25.145,25.285,.03,-.28,ivory)
    // Perforated screen and a low toe wall protect the downhill corner.
    b.face('twine',ink,w.pos(l,22.01,.04),w.pos(4.04,22.01,.04),
      w.pos(4.04,23.16,.04),w.pos(l,23.16,.04),[0,32,2.59,32,2.59,33.15,0,33.15])
    w.fill(l,4.04,21.607,22.015,.043,0x77756a,'plaster')
    for(const x of [l,2.75,4.04])w.band(x-.026,x+.026,21.71,23.21,.077,.028,ink)
    for(const y of [21.99,23.154])w.band(l,4.04,y,y+.05,.077,.028,ink)
    w.band(r-.124,r-.022,21.79,31.91,.13,-.015,alloy)
  }
  const side=wall(b,l+.124*a,a,l,0),len=side.e.w
  side.fill(0,len,foot,22.375)
  strip(side,0,len,22.375,25.17,15,.047,0,steel,smoke,true)
  side.band(0,len,22.279,22.376,.021,-.071,ivory)
  side.fill(0,len,25.17,26.17)
  strip(side,0,len,26.17,28.237,24,.109,27.536,alloy,smoke)
  side.fill(0,len,28.237,29.293)
  strip(side,0,len,29.293,31.34,24,.109,30.658,alloy,smoke)
  side.fill(0,len,31.34,31.78)
  for(const y of [25.28,28.46,31.56])shade(side,y,.526,len-.342)
  const east=wall(b,r,0,r+.042*c,c,white,.188)
  east.fill(0,east.e.w,25.12,30.91)
  strip(east,0,east.e.w,30.91,31.54,23,.068,0,white,glass)
  east.fill(0,east.e.w,31.54,31.795)
  east.band(0,east.e.w,31.72,31.824,.104,-.105,alloy)
  if(!f.coarse){
    // Compressors on the high return, above the opposite gable.
    for(const x of [3.29,7.45,9.02]){
      east.band(x-.424,x+.424,29.49,30.077,.403,0,white)
      east.fill(x-.286,x+.202,29.54,30.01,.409,steel,'archScreen')
      for(let i=0;i<7;i++)east.fill(x-.285,x+.202,29.55+i*.067,29.573+i*.067,.416,alloy,'paint')
    }
  }
}

// Oblique rectangular roofs. The party walls advance at a different
// angle from the street. Clip each rake to the same rear contour.
const xyz=(u,v,h)=>[u+.042*v,h,-v]
function roof(f,l,m,r,y,h,t,col){
  const a=xyz(l,0,y),b=xyz(m,0,h),c=xyz(r,0,t)
  const d=xyz(l,end(l),y),e=xyz(m,end(m),h),g=xyz(r,end(r),t)
  f.face(col,a,b,e,d,27)
  f.face(col,b,c,g,e,27)
  if(f.coarse)return
  f.line(b,e,.151,white,.092)
  f.line(a,b,.067,alloy,.073)
  f.line(b,c,.067,alloy,.073)
  f.line(a,d,.146,steel,.072)
}

// The raised sheet over the centre and the separate east rake cover
// only part of the underlying roof. Both have exposed vertical returns.
function monitor(f){
  const l=15.73,r=22.88,d=16.94,lip=.824
  const left=u=>20.716+.458*u,right=u=>38.499-.461*u
  const high=v=>30.689+.0496*v
  const p=(u,v)=>xyz(u,v,high(v))
  const end=(u,v)=>xyz(u,v,27.54)
  f.face(0xe1ded5,p(l,-lip),p(r,-lip),p(r,d),p(l,d),27)
  f.face(0x848a8c,end(l,0),end(r,0),end(r,-lip),end(l,-lip))
  for(const [u,s] of [[l,left(l)],[r,right(r)]]){
    const a=u===l?0:-lip,c=u===l?-lip:0
    const t=u===l?d:0,g=u===l?0:d
    f.face(white,end(u,a),end(u,c),p(u,c),p(u,a),25)
    f.face(white,xyz(u,t,s-.06),xyz(u,g,s-.06),p(u,g),p(u,t),25)
    if(!f.coarse)f.line(p(u,-lip),p(u,d),.091,alloy)
  }
  f.face(white,xyz(r,d,right(r)),xyz(l,d,left(l)),p(l,d),p(r,d),25)
  f.face(0xaeb4b7,end(l,-lip),end(r,-lip),p(r,-lip),p(l,-lip),25)
  if(!f.coarse){
    for(const u of [l,(l+r)*.5,r])f.box(u,27.517,lip+.023,.083,3.186,.062,white)
    for(const y of [27.52,30.63])f.box((l+r)*.5,y,lip+.026,r-l,.051,.071,alloy)
    for(let i=1;i<36;i++){
      const h=27.536+i*.086
      f.strip([l,h,lip+.013],[r,h,lip+.013],.032,i%2?0x838d93:0x90979a,[0,0,1])
      f.strip([l,h+.028,lip+.014],[r,h+.028,lip+.014],.013,white,[0,0,1])
    }
  }
  const t=2.16,b=8.72,w=26.11
  const q=(u,v)=>xyz(u,v,20.594+.4324*u)
  f.face(white,q(r,t),q(w,t),q(w,b),q(r,b),27)
  for(const v of [t,b]){
    f.face(alloy,xyz(r,v,right(r)),xyz(w,v,right(w)),q(w,v),q(r,v),25)
    if(!f.coarse)for(let u=r;u<w;u+=.115)
      f.strip(xyz(u,v-.013,right(u)),q(u,v-.013),.046,steel,[0,0,1])
  }
  f.face(alloy,xyz(w,t,right(w)),xyz(w,b,right(w)),q(w,b),q(w,t),25)
}

function portal(f,w){
  const l=17.39,r=21.68,d=3.8,h=24.73
  w.window(l,r,foot,h,{depth:d,open:true})
  // The private vehicle aisle has only a short measured entrance.
  // Stop at its back plane. Left jamb and stair are visible beyond it.
  w.fill(l,r,foot,h,-d,0x303537,'paint')
  w.fill(l+1.27,r,22.296,h,-d+.028,0x444a4c,'metal')
  if(w.close)for(let i=0;i<35;i++){
    const y=22.32+i*.07
    w.fill(l+1.27,r,y,y+.016,-d+.034,0x5a6264,'paint')
  }
  if(!f.coarse){
    for(const x of [l+.103,r-.103]){
      const a=x<19?-3.73:-.173,c=x<19?-.173:-3.73
      f.glass(0x4a5c61,0,3,1,[x,22.23,a],[x,22.23,c],[x,h,c],[x,h,a],43)
      for(const v of [.23,1.52,2.87])f.box(x,22.202,-v,.192,2.524,.091,white)
      f.box(x,22.24,-1.854,.196,.112,3.572,white)
    }
    w.band(l+1.038,l+1.387,21.969,h,-d+.153,-d,white)
    for(let j=0;j<12;j++){
      const t=22.367+j*.182
      w.fill(l+.13,l+1.037,t,t+.161,-d+.081,slate,'paint')
      w.fill(l+.13,l+1.037,t+.163,t+.182,-d+.106,alloy,'paint')
    }
    for(const x of [l+.107,r-.107])w.band(x-.087,x+.087,22.279,h,.037,-.118,white)
  }
  w.band(l,r,h,25.718,.113,-.088,0xd9d9d8)
  address(w,19.31,25.082,.307,.144,'19')
  if(!f.coarse){
    for(const y of [22.925,24.84,25.08]){
      w.fill(r+.01,r+.451,y,y+.026,.062,slate,'paint')
    }
  }
}

function conversion(b,f){
  const w=wall(b,0,0,26.35,0,ink,.112)
  const l=12.45,m=19.354,r=26.35,y=26.419,h=29.581,t=26.369
  roof(f,l,m,r,y,h,t,0xddd8cc)
  const top=x=>x<m?y+(h-y)*(x-l)/(m-l):h+(t-h)*(x-m)/(r-m)
  function rake(a,c,v){
    if(a<m&&c>m){rake(a,m,v);rake(m,c,v);return}
    w.poly([[a,v],[c,v],[c,top(c)],[a,top(a)]])
  }
  w.fill(l,r,25.718,26.036)
  // Small upper lights and three wider central bays. The upper strip
  // sits in the rake, while the vehicle lintel is square to the street.
  const openings=[[14.933,16.369,26.718,1],[17.39,21.741,27.072,3],[22.031,23.759,26.759,2]]
  // Build the actual wall between lights rather than overlaying panes.
  let a=l
  for(const [left,right,head,n] of openings){
    rake(a,left,26.036)
    rake(left,right,head)
    strip(w,left,right,26.036,head,n,.126,0,white)
    a=right
  }
  rake(a,r,26.036)
  w.fill(l,13.304,foot,25.718)
  w.fill(13.304,16.474,foot,22.965)
  strip(w,13.304,16.474,22.965,24.388,4,.104,23.66,alloy)
  w.fill(13.304,16.474,24.388,25.718)
  w.fill(16.474,17.39,foot,25.718)
  w.fill(21.68,22.156,foot,25.718,.04,alloy,'metal')
  w.fill(22.156,25.647,foot,22.29)
  strip(w,22.156,25.647,22.29,24.394,5,.132,0,white)
  w.fill(22.156,25.647,24.394,25.028)
  strip(w,22.156,25.647,25.028,25.718,2,.131,0,alloy)
  w.fill(25.647,r,foot,25.718)
  if(!f.coarse){
    // Diffuse translucent privacy film over the lower glazing.
    for(let j=0;j<5;j++){
      const x=22.172+j*.698
      w.fill(x+.028,x+.638,22.39,24.283,-.117,j%2?0x9ea9ae:0xa7b1b5,'paint')
    }
    // Recessed translucent panes and independent directory rails.
    for(let j=0;j<4;j++){
      const x=13.304+j*.7925
      w.fill(x+.017,x+.767,23.049,24.357,-.095,j%2?0x99a9b2:0xa5b6be,'paint')
    }
    for(const [x,d] of [[12.73,.438],[16.63,.631]]){
      w.band(x,x+d,23.047,24.436,.024,-.013,0xc7caca)
      for(const h of [23.192,23.579,23.968,24.272])
        w.band(x-.012,x+d+.012,h,h+.031,.051,.012,steel)
    }
    w.band(13.164,16.599,24.388,25.048,.076,-.016,0x282b2d)
    w.band(22.132,25.67,24.394,25.017,.079,-.014,0x282b2d)
  }
  portal(f,w)
  monitor(f)
}

// The pair of low gables have matching canopies in the scan. The
// visible west jamb constrains the grille. Repeat it across the pair.
function store(b,f,l,m,r,peak,u){
  const lower=l<32?26.369:26.46
  roof(f,l,m,r,lower,peak,26.46,0xe1dfd9)
  const w=wall(b,0,0,r,0,ink,.141)
  w.poly([[l,25.74],[m,25.74],[m,peak],[l,lower]])
  w.poly([[m,25.74],[r,25.74],[r,26.46],[m,peak]])
  const a=l+.37,c=r-.36
  w.fill(l,a,foot,25.74)
  w.fill(c,r,foot,25.74)
  for(const [p,q,n] of [[a,u-1.1,3],[u-1.1,u+1.1,2],[u+1.1,c,3]]){
    const sill=n===2?22.29:22.454
    w.fill(p,q,foot,sill)
    strip(w,p,q,sill,25.74,n,.124,24.57,steel,smoke)
    if(n===3&&!f.coarse)for(const y of [23.21,23.88,25.13])
      w.fill(p,q,y,y+.032,-.081,alloy,'paint')
  }
  f.box(u,25.028,.695,3.308,.122,1.47,slate,steel,true)
  if(!f.coarse){
    for(const x of [u-1.46,u+1.46])f.line([x,25.82,.037],[x,25.164,1.322],.024,alloy)
    for(const x of [u-.069,u+.069])w.bar(x,23.13,x,23.51,-.037,.031,white)
  }
}

// Occupancy is separate from the building centre. Keep the ground
// fixtures in the district containing their own surveyed coordinates.
export function partyBoundary(b){
  if(!courtNear(b))return
  const [x,z]=point(3.11,-4.36)
  if(b.covers(x,z)){
    // The front directory faces the Graham Street approach. Preserve
    // the address numbers without recording or advertising tenants.
    const a=wall(b,2.91,-3.79,3.31,-4.93)
    const l=a.e.w
    a.band(0,l,21.793,23.488,.076,-.077,white)
    a.poly([[l,21.798],[0,21.798],[0,23.488],[l,23.488]],alloy,-.077,'paint')
    for(let i=0;i<4;i++){
      const y=23.177-i*.267
      a.band(.21,l-.036,y,y+.213,.093,.069,i%2?steel:alloy)
      address(a,.029,y+.078,.11,.092,String(15+2*i))
    }
    b.hit(x,z,1.206,.168,Math.atan2(a.e.nx,a.e.nz))
  }
  // A narrow divider and the lower change of level separate the two
  // independent parking aisles. End both runs at the service corner.
  for(const [u,v,t,d,top,slope] of [[8.47,14.79,40.06,14.39,23.04,.013],
    [40.06,14.39,43.26,.25,22.85,-.015]]){
    const [x,z]=point(u,-v),[tx,tz]=point(t,-d)
    const width=Math.hypot(tx-x,tz-z)
    if(!b.covers((tx+x)*.5,(tz+z)*.5))continue
    b.at(x,0,z,Math.atan2(z-tz,tx-x),()=>{
      const ground=q=>top+slope*q
      b.face('archBlock',0x94958d,[0,21,-.104],[width,21,-.104],
        [width,ground(width),-.104],[0,top,-.104],[0,0,width,0,width,ground(width)-21,0,top-21])
      b.face('plaster',0x93938e,[width,21,.104],[0,21,.104],
        [0,top,.104],[width,ground(width),.104])
      b.line(0,top,0,width,ground(width),0,.102,.243,0xadb0ab)
      meshSpan(b,{ground},0,width,1.096,false)
    })
  }
}

export function partyFront(b,row){
  const rear=partyPlan(row)
  if(!rear)return row
  const f=frame(b,axis,0)
  office(b,f)
  cornerCafe(b)
  conversion(b,f)
  store(b,f,26.35,31.25,36.35,28.334,31.06)
  store(b,f,36.35,41.268,46.91,28.348,41.175)
  equipment(f)
  return rear
}

// The zinc exhaust follows the diagonal across the western office.
// Rectangular rooflights sit on the actual flanking rake. The laser
// constrains the ducts and ventilators, the 7.5 cm survey the glazing.
function equipment(f){
  f.line([4.618,32.311,-24.64],[9.956,32.311,-18.494],.791,alloy,.609)
  for(const [u,v,y,h,w,d] of [
    [9.48,2.58,31.71,32.111,1.19,1.067],[7.55,12.78,31.736,32.598,.53,.924],
    [5.952,13.597,31.74,32.564,.492,.849],[9.6,22.86,31.69,32.23,.488,.741],
    [28.57,16.42,26.69,28.923,.657,2.366],[38.91,17.06,26.82,28.307,.535,1.076],
    [44.486,3.358,26.918,28.227,.724,.615],[36.074,5.276,26.484,27.849,.521,1.054]
  ]){
    f.box(u,y,-v,w,h-y,d,alloy,white)
    if(!f.coarse){
      f.box(u,h-.037,-v,w+.071,.044,d+.067,steel,white)
      if(h-y>.454)for(let k=0;k<4;k++)
        f.box(u,h-.116-.069*k,-v+d*.5,w-.152,.034,.018,steel)
    }
  }
  if(f.coarse)return
  // Local U at the front eave, centre stations, ridge U, ridge
  // elevation, pitch and the colour of the observed panels.
  for(const [u,stations,m,h,s,tone] of [
    [13.81,[5.21,9.97,14.75,18.04],19.354,29.581,.458,0x747573],
    [24.91,[9.46,14.26],19.354,29.581,.46,0x8b918f],
    [28.7,[5.37,11.64,17.95],31.25,28.334,.364,0x929797],
    [33.75,[5.24,11.54,17.85],31.25,28.334,.371,0xb0b2ae],
    [38.56,[1.82,8.07,14.44],41.268,28.348,.365,0x8f9291],
    [44.04,[1.72,7.99],41.268,28.348,.335,0xa2a39f]
  ])for(const v of stations){
    const plane=(x,z,height)=>xyz(x,z,h-s*Math.abs(x-m)+height)
    const panel=(col,w,d,t)=>f.face(col,plane(u-w,v-d,t),plane(u+w,v-d,t),
      plane(u+w,v+d,t),plane(u-w,v+d,t),25)
    panel(steel,.542,.497,.063)
    panel(tone,.473,.428,.079)
  }
}
