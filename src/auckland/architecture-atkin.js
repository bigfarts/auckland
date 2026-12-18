// The Kilala corner projects over the public pavement. Independent LINZ
// canopy and building owners keep their silhouettes through the walk cut.
import {frame,word} from './architecture-frame.js'
import {
  atkinFront,atkinCanopy,atkinRear,atkinPoint,atkinAxes,north,join
} from './architecture-atkin-plan.js'
import {atkinDeck} from './architecture-atkin-deck.js'
import {atkinSouthShops,atkinNorthShops} from './architecture-atkin-shops.js'

const trim=0xc7c5b9,plaster=0xdddacf,iron=0x323437
const interior=0x8a8c83,zinc=0x929690
const frameCol=0x444444,white=0xf6f0e0

function northRoof(f){
  const rear=join+.121,a=3.947
  const slopes=[[1.437,8.696],[7.438,10.053],[13.326,8.864],[18.389,9.451]]
  for(let j=1;j<slopes.length;j++){
    const [l,y]=slopes[j-1],[r,h]=slopes[j]
    const roof=[0xb4b5ad,0x94908d,0xc9c8c5][j-1]
    const left=[l,y,a],right=[r,h,a],x=[l,y,rear],z=[r,h,rear]
    f.face(roof,left,x,z,right,27)
    f.face(trim,[l,8.119,rear],[r,8.119,rear],z,x,22)
    f.face(plaster,[r,7.982,a],[l,7.982,a],left,right,22)
    if(!f.coarse){
      f.line(x,z,.149,0xcfcfc3,.145)
      for(let i=1;i<6;i++){
        const u=l+(r-l)*i/6,v=y+(h-y)*i/6+.022
        f.line([u,v,a],[u,v,rear],.035,0x969892,.067)
      }
    }
  }
  f.line([7.438,10.089,a-.12],[7.438,10.089,rear+.085],.134,0xb9b8ae,.226)
  f.box(1.555,8.582,8.591,.227,.664,10.291,trim)
  f.box(18.414,8.553,8.436,.25,1.061,10.342,plaster)
  // The canopy above the upper deck is lower than the gable behind.
  f.box(7.791,8.046,2.488,12.692,.153,3.152,plaster,0xb6b5aa,true)
  f.box(15.493,8.002,2.737,4.002,.18,2.476,plaster)
  for(const [x,z,y,h,w] of [[6.384,12.496,9.493,1.427,.361],[1.974,13.147,8.69,1.935,.292],
    [17.241,7.866,9.127,2.358,.453],[3.399,13.289,8.779,1.189,.258]]){
    f.box(x,y,z,w,h,w,zinc)
    if(!f.coarse){
      f.box(x,y+h,z,w*.863,.288,w*.863,iron)
      f.box(x,y+h+.285,z,w*1.389,.048,w*1.389,zinc)
    }
  }
  if(f.coarse)return
  // Short patches of exposed oxidised iron visible in the roof survey.
  for(const [x,z,w,d] of [[1.845,10.74,1.27,2.19],[2.114,9.327,.981,1.56],[3.046,12.382,2.63,.473]]){
    const y=x=>8.712+(x-1.437)*.22611
    f.face(0x9d7769,[x,y(x),z],[x,y(x),z+d],[x+w,y(x+w),z+d],[x+w,y(x+w),z],27)
  }
}
function rearFront(b,f){
  const [l,,r]=north
  const rear=join
  // Serve the first floor directly from the roof court.
  const left=l[0],right=r[0]
  f.face(trim,[left,5.917,rear],[right,5.917,rear],[right,8.432,rear],[left,8.432,rear],22)
  f.box(11.106,6.012,rear+.112,1.471,2.309,.207,iron)
  f.glass(0x2b393a,16,1,1,[10.526,6.162,rear+.224],[11.687,6.162,rear+.224],
    [11.687,8.188,rear+.224],[10.526,8.188,rear+.224],51)
  for(const [x,y,w,h]of [[4.491,6.768,3.763,1.201],[8.01,6.948,2.873,.963],[15.151,6.668,3.271,1.661]]){
    const a=x-w/2,d=x+w/2,z=rear+.065
    f.glass(0x354349,16,3,1,[a,y,z],[d,y,z],[d,y+h,z],[a,y+h,z])
    if(f.coarse)continue
    f.box(x,y-.062,z,w+.092,.083,.234,trim)
    for(let i=0;i<4;i++)f.box(a+w*i/3,y,z,.063,h,.114,frameCol)
  }
  if(f.far)return
  f.box(11.117,8.334,13.937,1.965,.132,1.019,0x636461)
  f.box(11.106,7.687,rear+.235,1.22,.064,.077,iron)
  f.box(10.692,6.974,rear+.269,.039,.415,.048,trim)
  f.box(11.117,6.071,13.803,1.211,.094,.319,0xe7e4d6)
  f.box(16.805,6.031,14.082,1.184,1.485,.883,0x8d887c)
  f.box(16.805,7.477,14.082,1.243,.059,.926,0xb6b4a8)
  for(let i=0;i<7;i++)f.box(16.788,6.321+.087*i,14.547,.893,.051,.056,0x616560)
  if(!b.level){
    for(const x of [1.793,6.529,9.631,17.934])f.line([x,6.088,rear+.151],[x,8.817,rear+.151],.093,0x74736c)
    const [X,Z]=atkinPoint(11.037,rear+.306)
    b.at(X,0,Z,-atkinAxes[2],()=>{
      b.label('35',0,7.897,0,.169,.132,white,0,'vinyl')
      b.box(-.665,7.258,.13,.117,.177,.067,0x404140)
    })
  }
}
function upperRoom(b,f){
  const [left,rear,knee,angle]=north
  // The flat outer parapet stands in front of a pitched iron roof.
  const x=left[0],r=knee[0],z=1.032,p=4.116
  f.face(0xb0aaa1,[x,1.96,z],[x,1.96,rear[1]],[x,8.881,rear[1]],[x,8.881,z],22)
  f.face(0xbdb5a7,[r,5.487,join],[r,5.487,angle[1]],[r,9.481,angle[1]],[r,9.481,join],22)
  f.face(0xbab3a7,[x,5.484,join],[x,5.484,left[1]],[r,5.484,angle[1]],[r,5.484,join])
  f.face(0x979287,[x,5.616,z],[x,5.616,p],[r,5.616,p],[16.957,5.616,z])
  f.box(7.611,5.507,1.536,12.126,.167,1.059,interior)
  f.box(7.513,8.151,3.697,12.579,.781,.257,plaster)
  f.box(r-.728,8.111,3.543,1.858,.736,.314,trim)
  f.box(13.4,5.527,2.597,.25,2.738,3.165,plaster)
  f.box(1.708,5.469,2.635,.254,2.659,3.246,trim)
  const aperture=([l,h],[u,a],salt)=>{
    const y=5.662,t=8.023,w=Math.hypot(u-l,a-h)
    const count=Math.max(1,Math.round(w/1.154))
    f.glass(0x34383a,16,count,1,[u,y,a],[l,y,h],[l,t,h],[u,t,a],salt)
    if(f.coarse)return
    for(let i=0;i<=count;i++)f.box(l+(u-l)*i/count,y-.074,h+(a-h)*i/count,.073,2.511,.079,frameCol)
  }
  aperture([x,p],[13.279,p],1)
  aperture([13.551,p],[r,p],5)
  aperture([16.982,1.702],[18.517,3.656],7)
  const pane=1.193
  f.glass(0x293035,16,7,1,[13.243,5.761,pane],[1.83,5.761,pane],[1.83,7.977,pane],[13.243,7.977,pane],5)
  for(let i=0;i<=6;i++){
    const u=1.822+1.917*i
    f.box(u,5.72,pane,.099,2.447,.088,iron)
  }
  if(!f.coarse)for(const h of [5.773,6.53,7.94])f.box(7.541,h,pane,11.553,.053,.121,iron)
  frontParapet(b,f)
}
function frontParapet(b,f){
  const points=[[1.345,9.019],[2.033,9.084],[2.615,9.243],[2.969,9.584],[4.51,9.584],
    [4.844,9.802],[5.011,10.354],[9.863,10.354],[10.03,9.814],[10.451,9.623],
    [11.584,9.623],[11.836,9.244],[12.312,9.129],[13.508,8.968]]
  const z=3.487
  for(let i=1;i<points.length;i++){
    const [l,a]=points[i-1],[r,d]=points[i]
    f.face(plaster,[r,8.346,z],[l,8.346,z],[l,a,z],[r,d,z],22)
    f.face(trim,[l,8.346,z+.168],[r,8.346,z+.168],[r,d,z+.168],[l,a,z+.168],22)
    f.line([l,a,z+.071],[r,d,z+.071],.078,iron,.231)
  }
  if(f.far)return
  word(f,'KILALA',[7.398,9.228,z-.021],.926,4.217,0x372e2d)
  if(b.level<2){
    const [X,Z]=atkinPoint(7.422,z-.045)
    b.at(X,0,Z,Math.PI-atkinAxes[2],()=>{
      b.label('bar  &  kitchen',0,9.018,.024,2.659,.326,0x4b3b34,0,'vinyl')
      for(const u of [-2.485,2.485]){
        b.pipe([u,10.259,.071],[u,10.292,.936],.021,iron,'metal',.021,6,false)
        b.box(u,10.26,.953,.156,.086,.103,iron)
        b.box(u,10.215,.946,.113,.021,.085,0xfff3da,'archLantern')
      }
    })
  }
}
function veranda(b,f){
  const eave=[[7.642,-2.969],[18.174,-2.946],[23.801,1.412],[23.713,14.081]]
  const returns=[[7.642,1.638],[16.693,1.638],[18.347,3.697],[18.347,14.081]]
  function rim(a,d){
    f.face(iron,[a[0],5.393,a[1]],[d[0],5.393,d[1]],[d[0],5.978,d[1]],[a[0],5.978,a[1]])
    f.line([a[0],5.985,a[1]],[d[0],5.985,d[1]],.064,0x606668,.095)
  }
  for(let i=1;i<eave.length;i++){
    const a=eave[i-1],d=eave[i],q=returns[i-1],r=returns[i]
    const at=([u,v],y)=>[u,y,v]
    f.face(white,at(a,5.809),at(q,5.809),at(r,5.809),at(d,5.809),27)
    f.face(0xb2b0a6,at(a,5.457),at(d,5.457),at(r,5.457),at(q,5.457))
    rim(d,a)
    if(i===1)rim(a,q)
    if(i===3)rim(r,d)
    if(f.coarse)continue
    const n=Math.ceil(Math.hypot(d[0]-a[0],d[1]-a[1])/2.016)
    for(let j=0;j<n;j++){
      const t=j/n
      const p=[a[0]+t*(d[0]-a[0]),5.465,a[1]+t*(d[1]-a[1])]
      const h=[q[0]+t*(r[0]-q[0]),5.465,q[1]+t*(r[1]-q[1])]
      f.line(p,h,.099,0x676b6b,.082)
      const x=(p[0]+h[0])*.5,z=(p[2]+h[2])*.5
      const [X,Z]=atkinPoint(x,z)
      b.at(X,0,Z,-atkinAxes[2]+Math.atan2(p[2]-h[2],h[0]-p[0]),()=>{
        b.box(0,5.389,0,.781,.056,.183,0x85898b)
        b.box(0,5.355,0,.669,.023,.136,0xf5ead6,'archLantern')
        ;(b.canopyLights??=[]).push([X,Z,5.322,5.212-b.ground(X,Z),-atkinAxes[2],.447])
      })
    }
  }
  for(const [u,v]of [[7.829,-1.539],[18.148,-1.107],[22.926,1.987],[23.104,7.88],[23.035,13.735]]){
    f.box(u,1.987,v,.135,3.502,.154,iron)
    if(f.far)continue
    const [X,Z]=atkinPoint(u,v)
    b.hit(X,Z,.144,.143,-atkinAxes[2])
    f.box(u,5.267,v,.256,.195,.223,0x474842)
    f.box(u,2.116,v,.19,.579,.211,0x767772)
  }
  f.box(20.859,5.657,14.067,5.714,.163,.132,0x606669)
  if(b.level<2){
    const [x,z]=atkinPoint(23.775,7.761)
    b.at(x,0,z,Math.PI*.5-atkinAxes[2]+.007,()=>{
      b.box(0,5.692,.044,6.321,.485,.076,0x322a29)
      b.label('Auckland Fried Chicken',0,5.695,.091,5.829,.388,0xece2d1,0x322a29,'shopfront')
      for(const sign of [-1,1])b.box(sign*3.06,5.682,.107,.045,.417,.026,0xb03729)
    })
  }
}
export function atkinCorner(b,id){
  if(id!==atkinRear&&id!==atkinCanopy&&id!==atkinFront)return false
  const f=frame(b,atkinAxes,0)
  if(id===atkinRear){
    atkinDeck(b,f)
    atkinSouthShops(b,f)
  }else if(id===atkinCanopy)veranda(b,f)
  else{
    upperRoom(b,f)
    northRoof(f)
    rearFront(b,f)
    atkinNorthShops(b,f)
  }
  return true
}
