// ASB North Wharf. Roof form, plant, stepped yard and building axes use
// the 1 m surface and BA32 1000 3502. The photos show three yellow viewing
// boxes through the shade veil and the mixed finish of the eastern fins.
// https://www.thermosash.co.nz/project-gallery/office/asb-north-wharf/
// https://www.kiwiproperty.com/properties/office/asb-north-wharf
// https://www.bvn.com.au/project/asb-north-wharf/
// https://www.atc.co.nz/asb-waterfront-theatre
// https://architecturenow.co.nz/articles/cedar-crucible-asb-waterfront-theatre/
import {frame,word} from './architecture-frame.js'
import {asbTrees} from './vegetation-quay.js'
import {wharfSites} from './architecture-wharf-plans.js'
const tau=2*Math.PI
const ash=0x888787,whitePanel=0xb1b2ae,gun=0x333838,offwhite=0xd2d1ca,slate=0x484848
const silver=0xb4b8b9,steel=0x929b9c,brass=0xb89765,light=0xc3c2b9
const yellow=0xffac04,ochre=0xba790c,deep=0x244654,cool=0x3d5a66,black=0x222728
const here=(b,datum,draw)=>{
  if(b.level===3)return
  const [x,z,t]=wharfSites[3954672]
  b.at(x,datum,z,-t,draw)
}
function glass(f,a,p,y,h,colour=cool,floors=1,pitch=1.447,form=0,salt=9){
  const [x,z]=a,[u,v]=p,n=Math.max(1,Math.round(Math.hypot(x-u,z-v)/pitch))
  f.glass(colour,form,n,floors,[x,y,z],[u,y,v],[u,h,v],[x,h,z],salt)
}
function roof(f,x,z,u,v,h,col){
  f.face(col,[x,h,v],[u,h,v],[u,h,z],[x,h,z],27)
}
function vent(f,x,z,y,w,d,h){
  f.box(x,y-.084,z,w,h+.084,d,steel,silver)
  const n=3
  for(let i=0;i<n;i++){
    const k=z+(i-1)*d*.323
    f.box(x,y+h-.014,k,w*.871,.067,d*.294,ash,gun)
    if(!f.coarse){
      f.box(x,y+h+.027,k,w*.847,.059,.093,silver)
      f.box(x,y+h+.054,k,.108,.036,d*.314,silver)
    }
  }
}
function plant(f){
  // Three twin condensers sit on lowered plinths inside the south-west
  // parapet. The mesh screen around the roof hides the equipment below.
  roof(f,4.445,12.046,67.302,46.926,25.459,0xa6a7a4)
  for(const x of [4.584,67.245])f.box(x,25.349,29.362,.308,.987,35.22,steel,silver)
  for(const z of [12.169,46.802])f.box(35.886,25.357,z,62.897,.934,.249,steel,silver)
  roof(f,6.913,13.013,66.718,34.087,26.079,0xc2c0b8)
  roof(f,7.241,34.753,31.244,46.735,26.013,0x969d9f)
  roof(f,46.688,34.813,67.008,46.677,26.007,0x979b9b)
  f.box(37.711,25.4,34.371,59.014,.714,.467,steel)
  f.box(6.102,25.362,29.386,2.665,.594,34.47,0x6a7170,0x464e4d)
  f.box(4.812,13.027,29.359,.513,12.986,34.836,slate,steel)
  f.box(38.891,25.359,39.553,14.311,.298,10.724,0x616664,gun)
  for(const x of [34.371,38.844,43.112]){
    if(f.coarse)f.box(x,25.581,39.941,3.401,1.485,6.616,steel,0x626768)
    else for(const d of [-1,1])vent(f,x+.844*d,39.941,25.587,1.534,6.624,1.435)
  }
  for(const z of [17.461,21.628])vent(f,13.217,z,26.035,1.123,3.011,1.081)
  if(f.coarse)return
  for(const x of [21.286,44.861])f.box(x,26.049,23.544,.139,.141,20.749,steel)
  for(const z of [19.982,30.738,34.955])f.box(36.522,26.056,z,59.781,.125,.167,steel)
  for(const x of [25.375,48.374]){
    f.box(x,25.815,36.802,.218,.428,7.775,steel)
    f.box(x,26.117,36.115,.514,.309,1.421,ash)
  }
  for(const [x,z]of [[8.811,21.466],[11.221,22.111],[10.424,24.093],[63.774,34.567],[30.379,34.117]])
    f.box(x,26.076,z,.978,.855,1.414,silver,steel)
  for(const [x,z]of [[7.977,23.694],[7.977,14.862],[51.274,35.246],[61.919,35.051]])
    f.box(x,25.399,z,2.698,1.145,2.842,whitePanel,light)
}
// These reveals cut the screen at its seams. The glazing is set well
// behind the shadow box and has its own railing and stainless handrail.
const reveals=[
  [1.112,10.445,16.751,25.174,-2.009],
  [26.588,34.444,7.473,14.717,-.643],
  [53.319,65.758,15.331,18.835,-.481]
]
function opening(f,[a,c,y,t,z]){
  const x=(a+c)*.5,d=3.566-z,w=c-a
  f.box(x,y,z+d*.5,w,.326,d,ochre,yellow,true)
  f.box(x,t-.319,z+d*.5,w,.319,d,yellow,yellow,true)
  for(const u of [a,c])f.box(u,y,z+d*.5,.367,t-y,d,yellow,yellow,true)
  f.box(x,y-.008,z,w+.354,.362,.094,yellow)
  if(f.coarse)return
  glass(f,[c,3.438],[a,3.438],y+.319,t-.309,0x625937,1,1.337,1)
  for(const u of [a+.241,c-.241]){
    for(let i=0;i<4;i++){
      const v=z+d*(.124+.25*i)
      f.box(u,y+.341,v,.041,t-y-.694,.043,0xd3971b)
    }
  }
  for(const h of [y+.454,y+1.463])f.box(x,h,z+.394,w-.343,.064,.062,steel)
  const n=Math.ceil(w/1.631)
  for(let i=1;i<n;i++)f.box(a+w*i/n,y+.438,z+.397,.043,1.029,.047,steel)
}
function sails(b,f,datum){
  const l=.742,r=65.984,z=1.279
  // Split the zinc fabric around each reveal to keep the views through.
  const breaks=[4.748,7.473,14.717,15.331,16.751,18.835,25.174]
  const draw=(a,c,y,t)=>{
    if(c-a<.082)return
    if(f.far)f.face(0x44575d,[c,y,z],[a,y,z],[a,t,z],[c,t,z],23)
    else here(b,datum,()=>b.face('asbVeil',offwhite,[c,y,z],[a,y,z],[a,t,z],[c,t,z],[c,y,a,y,a,t,c,t]))
  }
  for(let i=1;i<breaks.length;i++){
    const y=breaks[i-1],t=breaks[i]
    let x=l
    for(const [a,c,h,k]of reveals){
      if(h>=t||k<=y)continue
      draw(x,a,y,t)
      x=c
    }
    draw(x,r,y,t)
  }
  for(const [a,c,h,k,v]of reveals)opening(f,[a,c,h,k,v])
  for(const h of [4.543,25.137])f.box(33.346,h,z+.161,65.761,.279,.561,gun)
  for(const x of [.514,65.974])f.box(x,4.421,z+.132,.361,21.005,.472,gun)
  if(f.coarse)return
  const pitch=(r-l)/30
  for(let j=0;j<=30;j++){
    const x=l+j*pitch
    const opening=reveals.find(([a,c])=>x>a&&x<c)
    if(opening){
      const y=opening[2],h=opening[3]
      f.box(x,4.321,z+.073,.081,y-4.318,.121,gun)
      if(h<25.113)f.box(x,h,z+.073,.081,25.237-h,.121,gun)
    }else f.box(x,4.321,z+.073,.081,20.913,.121,gun)
    if(j%2===0)for(const y of [4.392,8.476,12.623,16.672,20.813,25.114]){
      if(opening&&y>opening[2]&&y<opening[3])continue
      f.box(x,y,2.415,.129,.149,2.297,steel)
    }
  }
  for(const y of [4.496,8.476,12.623,16.672,20.813,25.114])
    f.box(33.311,y,3.122,65.527,.196,.469,gun)
}

// Name, position and broad type come from mapped commercial POIs. Panel
// and fit-out detail is inferred, with a separate sign and interior for
// each lease. The lobby of the bank sits across Waikokota Lane.
const street=[
  [.184,11.605,'Baduzzi',0x393634,0xf7e4cf,18],
  [11.605,21.82,'Thai Street',0x762e23,0xece3c9,19],
  [21.82,32.104,'AOI',0x262d35,0xe2d8bc,19],
  [32.104,44.311,'',0x3b403e,0xf1e5cb,18],
  [44.311,54.108,'16 Tun',0x323333,0xe4be86,19],
  [54.108,66.553,'Ferizas',0x385d67,0xebead8,18]
]
function front(f,a,p,name,field,ink,form,index){
  const width=p-a,x=(p+a)*.5,z=3.697
  glass(f,[p-.101,z],[a+.103,z],.194,3.882,0x313c3e,1,1.327,form,2+index)
  f.box(x,-.273,z-.021,width,.623,.124,gun)
  f.box(x,3.407,z-.102,width,.506,.198,field)
  f.box(a,-.381,z-.068,.253,4.902,.285,slate)
  if(f.coarse)return
  for(const u of [x-.839,x+.839]){
    f.box(u,.069,z-.153,.089,3.301,.117,gun)
    f.box(u,.934,z-.267,.062,.702,.061,brass)
  }
  f.box(x,2.851,z-.137,width-.163,.093,.158,gun)
  const n=Math.floor(width/2.308)
  for(let j=0;j<n;j++){
    const u=a+(j+.5)*width/n
    f.box(u,3.909,2.439,.157,.097,.248,gun)
    f.box(u,3.868,2.439,.111,.053,.104,light)
  }
}
function retail(b,f,datum){
  street.forEach((lease,index)=>front(f,...lease,index))
  f.box(33.334,3.976,2.312,66.628,.237,3.214,0x4e504b,0x73756f,true)
  f.box(33.317,3.784,.762,66.478,.389,.173,gun)
  glass(f,[.037,3.768],[.037,12.56],.257,3.856,0x303e45,1,1.344,18,3)
  glass(f,[.174,12.669],[4.195,12.669],.198,3.874,0x303944,1,1.191,18,4)
  glass(f,[4.261,12.785],[4.261,22.316],.212,4.172,cool,1,1.268,19,3)
  glass(f,[4.261,22.353],[4.261,36.231],.211,4.176,cool,1,1.446,21,6)
  glass(f,[4.261,36.284],[4.261,46.785],.211,4.124,deep,1,1.276,18,5)
  f.box(4.102,3.478,41.597,.238,.669,10.555,black)
  f.box(2.883,3.983,41.613,2.908,.226,11.192,steel,slate,true)
  f.box(4.269,3.867,24.567,.363,.462,23.791,gun)
  glass(f,[66.589,12.819],[66.589,3.758],.143,4.748,deep,1,1.493,18)
  glass(f,[67.374,46.837],[67.374,12.808],.233,4.884,deep,1,1.343,16)
  if(f.coarse)return
  for(let j=0;j<8;j++){
    const v=12.813+4.222*j
    f.box(4.211,.061,v,.341,4.086,.244,gun)
    f.box(67.361,.061,v,.341,4.076,.231,steel)
  }
  here(b,datum,()=>{
    for(const [a,p,name,bg,fg]of street){
      const x=(a+p)*.5
      if(!name)continue
      const w=Math.min(p-a-.647,1.522+.296*name.length)
      b.at(x,3.646,3.459,Math.PI,()=>b.label(name,0,0,.058,w,.445,fg,bg,'shopfront'))
      b.at(x-1.007,1.602,3.603,Math.PI,()=>b.label(name,0,0,.046,w*.457,.257,fg,null,'shopfront'))
      b.at(a+1.448,3.114,2.393,Math.PI*.5,()=>{
        b.box(0,0,0,1.616,.467,.149,bg)
        b.label(name,0,0,.092,1.532,.412,fg,bg,'shopfront')
        b.at(0,0,0,Math.PI,()=>b.label(name,0,0,.09,1.532,.412,fg,bg,'shopfront'))
        for(const j of [-1,1])b.box(j*.578,.488,0,.037,.722,.043,gun)
      })
      for(let k=0;k<7;k++){
        const u=x+(k-3)*.531
        b.box(u,3.935,1.091,.155,.071,.153,black)
        b.box(u,3.889,1.087,.101,.033,.097,whitePanel,'fluoro')
      }
    }
    b.at(3.972,3.809,41.631,-Math.PI*.5,()=>{
      b.label("Fat Puku's Smashed Burgers",0,0,.071,7.491,.561,0xebcba8,black,'shopfront')
    })
  })
}
function westWing(b,f,datum){
  // The inner block keeps a recessed ground floor beneath the large
  // yellow viewing boxes. There is no slab across the occupied pavement.
  f.box(33.368,-.492,8.235,66.494,4.81,8.938,slate)
  f.box(35.819,-.332,29.808,62.862,4.611,34.188,slate)
  f.box(33.334,4.087,8.146,66.619,19.938,9.022,0x424746,0x686464,true)
  f.box(35.803,4.178,29.573,62.894,21.247,34.479,0x414a50,ash)
  glass(f,[66.567,3.561],[.229,3.561],4.17,24.121,0x345662,5,1.364)
  f.box(38.737,24.213,6.459,55.926,.188,9.856,slate,0x737775,true)
  f.box(38.84,23.925,1.787,55.734,.486,.249,gun)
  f.box(33.429,23.925,8.111,66.543,.303,8.797,gun,ash)
  glass(f,[66.607,8.026],[4.285,8.026],24.384,26.233,0x577480,1,1.291)
  roof(f,4.379,8.128,66.587,12.399,26.295,0x628191)
  for(const x of [4.278,67.352]){
    const d=x>55?1:-1,a=d>0?46.92:12.639,p=59.559-a
    glass(f,[x,a],[x,p],4.059,25.489,cool,5,1.512)
    f.box(x,24.762,29.693,.217,.765,34.337,light)
    for(let i=0;i<5;i++)f.box(x,4.316+i*4.146,29.749,.169,.181,34.242,gun)
  }
  glass(f,[4.434,47.004],[67.231,47.004],.187,25.557,cool,6,1.361)
  for(const z of [1.606,12.631])f.box(.117,4.253,z,.359,20.977,.278,steel)
  f.box(.218,4.162,7.079,.486,21.156,11.281,0x656363,0x86817c,true)
  f.box(.711,4.023,1.408,1.271,21.241,.317,slate)
  f.box(.847,4.138,12.607,1.519,21.175,.359,slate)
  f.box(2.894,4.142,12.593,3.033,21.08,.186,slate)
  f.box(2.126,25.237,6.959,4.293,.317,11.562,slate,0x575959)
  if(!f.coarse)word(f,'ASB',[-.097,18.291,6.969],2.569,8.181,0x25291e,[0,1])
  word(f,'ASB',[-.278,18.423,6.869],2.523,8.194,yellow,[0,1])
  f.box(66.549,4.147,7.096,.351,20.049,11.059,gun,steel)
  if(!f.coarse){
    for(let i=1;i<5;i++)f.box(-.034,4.189+3.978*i,7.056,.038,.038,10.663,gun)
    for(let i=1;i<6;i++)f.box(-.036,4.384,1.644+i*1.811,.059,20.719,.036,gun)
    for(let j=0;j<47;j++)f.box(4.466+j*1.343,26.238,10.355,.071,.097,4.606,gun)
    for(let j=0;j<10;j++)f.box(4.427+j*6.948,4.343,47.063,.197,21.168,.246,silver)
    for(let j=1;j<=5;j++)f.box(35.717,4.036+j*4.12,47.117,62.819,.243,.231,gun)
  }
  retail(b,f,datum)
  sails(b,f,datum)
  plant(f)
}
function bridge(b,f,datum){
  const l=66.593,r=75.396,a=8.246,c=33.189
  // Waikokota Lane is open all the way from Jellicoe Street to South Way.
  f.box(70.974,5.243,20.664,8.696,.419,25.174,gun,steel,true)
  glass(f,[r,a],[l,a],5.601,25.853,0x346578,5,1.277)
  glass(f,[l,c],[r,c],5.601,25.828,0x4a6875,5,1.258)
  roof(f,l,a,r,c,25.885,0x577379)
  for(const v of [a,c])for(const y of [5.428,25.734])f.box(70.975,y,v,8.873,.243,.313,steel)
  if(f.coarse)return
  for(const v of [a,c])for(let i=1;i<7;i++)f.box(l+(r-l)*i/7,5.601,v,.077,20.297,.137,steel)
  for(let j=1;j<17;j++)f.box(70.97,25.889,a+j*1.423,8.668,.064,.092,steel)
  for(const u of [68.027,69.617,71.207,72.797,74.387])f.box(u,25.873,20.715,.074,.094,25.181,steel)
  for(let i=1;i<5;i++)f.box(70.969,5.669+i*4.013,8.237,8.797,.196,.283,gun)
  here(b,datum,()=>{
    for(let i=0;i<9;i++){
      const z=9.723+2.671*i
      b.box(70.999,5.181,z,8.714,.231,.173,steel)
      if(i%2!==0)b.box(70.586,5.056,z,4.621,.039,.107,offwhite,'fluoro')
    }
    const mosaic=[0xba533c,0xa78d26,0x4c616c,0xa5a797,0x70872f]
    for(let j=0;j<5;j++)for(let i=0;i<9;i++){
      b.box(67.483,.964+i*.411,10.567+j*1.286,.133,.401,1.263,mosaic[(j*4+i*2+Math.floor(i*.31))%5])
    }
  })
}

const corner=[
  [74.251,8.269],[73.716,5.815],[73.86,4.312],[74.503,2.915],[75.217,1.787],
  [76.426,.893],[78.714,.076],[80.613,.107],[92.307,4.456],[105.613,.864],
  [106.697,.827],[108.021,1.134],[109.618,2.088],[110.567,3.228],
  [111.039,4.214],[111.28,5.647],[111.247,7.626]
].reverse()
const rear=[
  [75.186,33.391],[75.217,41.315],[75.649,43.222],[76.688,44.611],
  [78.312,45.694],[80.693,46.371],[87.011,48.862],[89.872,49.309],
  [92.322,50.21],[95.633,52.407],[97.065,53.924],[98.482,55.892],
  [99.701,57.051],[101.619,57.766],[103.902,57.826],[112.792,52.471]
]
function slats(f,a,p,key){
  const l=Math.hypot(a[0]-p[0],a[1]-p[1])
  const n=Math.max(1,Math.round(l/(f.coarse?.604:.391)))
  const dx=(p[0]-a[0])/l,dz=(p[1]-a[1])/l
  const normal=[-dz,0,dx],w=l/n*(f.coarse?.736:.661)
  const colour=[0xd6d4cf,0xab8762,0x68645a,0xb49a68,0xd6d2c8,0xd2b26f,0xacb2b5]
  for(let j=0;j<n;j++){
    const shift=(j+.5)*l/n
    const salt=Math.floor(16381*(1+Math.sin(key*9341.13577+j*137.73169)))
    const X=a[0]+shift*dx,Z=a[1]+shift*dz
    const point=(q,h,e)=>[X+q*dx-e*dz,h,Z+q*dz+e*dx]
    const cuts=f.coarse?[4.312,14.537+.023*(salt%177),25.816]:[
      4.312+.141*(salt%5),8.034+.289*(salt%17),14.279+.187*(salt%19),20.518+.121*(salt%7),25.836
    ]
    for(let k=1;k<cuts.length;k++){
      const y=cuts[k-1],t=cuts[k]-.02,col=colour[(salt+2*k)%colour.length]
      if(f.coarse)f.strip(point(0,y,.528),point(0,t,.528),w,col,normal)
      else{
        const r=.547-.071*((salt+k)%3),q=w*.452
        const a=point(-q,y,r-.054),p=point(q,y,r+.046),e=point(q*.187,y,r+.091)
        const b=point(-q,t,r-.054),v=point(q,t,r+.046),g=point(q*.187,t,r+.091)
        f.face(col,a,e,g,b,25)
        f.face(col,e,p,v,g,25)
        f.face(0x6d6d69,p,point(q,y,r-.173),point(q,t,r-.173),v,25)
      }
    }
  }
  if(f.coarse)return
  for(const h of [5.239,8.443,12.621,16.833,21.086,25.432]){
    const p1=[a[0]-.261*dz,h,a[1]+.261*dx],p2=[p[0]-.261*dz,h,p[1]+.261*dx]
    f.line(p1,p2,.093,steel)
  }
}
function funnel(f){
  const n=f.coarse?25:45,x=92.683,z=14.936
  function rim(h,rx,rz,power){
    const run=a=>Math.sign(a)*Math.pow(Math.abs(a),power)
    return Array.from({length:n},(_,i)=>[x+rx*run(Math.cos(tau*i/n)),h,z-rz*run(Math.sin(tau*i/n))])
  }
  // The high level extract tower is a formed metal hood on a ribbed drum.
  // Its aperture and sloping lip remain open when viewed from above.
  // Intersect rays with the actual scallop in the street elevation.
  // A rectangular eave here would protrude through the fins at both ends.
  const cap=[...corner,[75.156,25.659],[75.881,27.514],[77.313,28.572],
    [79.477,29.301],[107.703,29.301],[109.72,28.794],[110.773,27.171],[111.338,25.134]]
  const a=Array.from({length:n},(_,j)=>{
    const u=Math.cos(j*tau/n),v=-Math.sin(j*tau/n)
    let d=36
    for(let i=0;i<cap.length;i++){
      const [px,pz]=cap[i],[qx,qz]=cap[(i+1)%cap.length]
      const dx=qx-px,dz=qz-pz,det=u*dz-v*dx
      if(Math.abs(det)<.00001)continue
      const distance=((px-x)*dz-(pz-z)*dx)/det
      const t=((px-x)*v-(pz-z)*u)/det
      if(t>=0&&t<=1&&distance>0)d=Math.min(d,distance+.594)
    }
    return [x+u*d,25.843,z+v*d]
  })
  const eave=a.map(([u,h,v])=>[u,h-.194,v])
  f.shell(eave,a,silver)
  for(let i=0;i<n;i++)f.face(0x5d6362,eave[(i+1)%n],eave[i],[x,25.61,z])
  const p=rim(33.26,7.662,7.298,.367)
  f.shell(a,p,0xa2a7a8)
  f.shell(p,rim(34.277,7.434,7.132,.289),0x697173)
  f.shell(rim(34.233,7.362,7.097,.289),rim(42.894,7.362,7.097,.289),0x8f9598,0x656b6a)
  f.shell(rim(42.741,7.485,7.214,.28),rim(43.117,7.485,7.214,.28),0xa0a6a8,0x707978)
  if(!f.coarse){
    for(let j=0;j<n;j+=2)f.line(a[j],p[j],.067,silver)
    const ring=[33.661,34.361,42.67]
    for(let k=1;k<=19;k++)ring.push(34.525+k*.402)
    for(const y of ring){
      const m=rim(y,7.498,7.259,.289)
      for(let j=0;j<n;j++)f.strip(m[j],m[(j+1)%n],.071,y<35?gun:steel,
        [Math.cos((j+.5)*tau/n),0,-Math.sin((j+.5)*tau/n)])
    }
  }
  const bowl=(i,r,h=1)=>{
    const q=i*tau/n
    return [x+r*Math.cos(q),43.137+h*(3.987+2.491*Math.cos(q)+.763*Math.sin(q)),z-r*Math.sin(q)]
  }
  for(let i=0;i<n;i++){
    f.face(0xc6cacc,bowl(i,5.492,0),bowl(i+1,5.492,0),bowl(i+1,7.619),bowl(i,7.619))
    f.face(0xd5d8d7,bowl(i,7.619),bowl(i+1,7.619),bowl(i+1,6.184),bowl(i,6.184))
    f.face(0x565d60,bowl(i,6.184),bowl(i+1,6.184),bowl(i+1,4.339,0),bowl(i,4.339,0))
    if(!f.coarse){
      f.line(bowl(i,7.631),bowl(i+1,7.631),.114,offwhite)
      if(!(i%2))f.strip(bowl(i,5.506,0),bowl(i,7.641),.036,steel,[Math.cos(tau*i/n),0,-Math.sin(tau*i/n)])
    }
  }
}
function tower(b,f,datum){
  for(let j=1;j<corner.length;j++){
    const a=corner[j-1],p=corner[j]
    glass(f,a,p,4.143,25.833,deep,5,1.418,1)
    glass(f,a,p,.071,4.233,0x314d55,1,1.164,18,j)
    slats(f,a,p,j)
    if(!f.coarse){
      f.line([a[0],.11,a[1]],[a[0],4.361,a[1]],.182,gun)
      f.line([a[0],4.083,a[1]],[p[0],4.083,p[1]],.326,gun)
    }
  }
  const west=[corner.at(-1),rear[0]]
  glass(f,...west,.146,25.723,cool,6,1.486)
  for(let j=1;j<rear.length;j++){
    const a=rear[j-1],p=rear[j]
    glass(f,a,p,.237,24.214,cool,6,1.411)
    for(const h of f.coarse?[23.94]:[4.101,8.123,12.094,16.107,20.084,23.927])
      f.line([a[0],h,a[1]],[p[0],h,p[1]],.224,light)
  }
  const edge=[...corner,...rear,[112.469,7.628]]
  for(let j=0;j<edge.length;j++){
    const a=edge[j],p=edge[(j+1)%edge.length]
    f.face(0x50585b,[a[0],24.137,a[1]],[p[0],24.137,p[1]],[94.133,24.137,27.633])
    if(!f.coarse)f.line([a[0],24.206,a[1]],[p[0],24.206,p[1]],.174,silver)
  }
  f.box(93.489,24.041,28.678,35.48,1.827,.781,0xa2a39f,0x939696)
  for(const x of [75.821,111.056])f.box(x,24.111,26.713,.724,1.693,4.27,silver,steel)
  f.box(99.111,24.022,31.842,4.011,.431,6.021,steel,0x667475)
  // Halsey Street's darker wall is the anchor for the gold letters.
  f.box(111.989,4.231,18.213,.999,21.479,21.414,0x535250,0x757a7b,true)
  glass(f,[112.838,52.532],[112.501,28.814],4.041,24.095,deep,5,1.529)
  for(const [a,p,name,c,h]of [
    [7.612,21.041,'Smart Sushi',0x293531,19],
    [21.041,35.772,'Wynyard Mart',0x345c66,17],
    [35.772,52.419,'Wynyard Grill',0x2d2e30,18]
  ]){
    const v=(a+p)*.5,x=112.458+(v-7.621)*.009
    glass(f,[x,p],[x,a],.111,3.776,0x374a50,1,1.316,h,Math.floor(v))
    f.box(x,3.597,v,.217,.622,p-a,c)
    f.box(x+.699,4.123,v,1.804,.208,p-a,slate,steel,true)
    here(b,datum,()=>b.at(x+.159,3.862,v,Math.PI*.5,()=>{
      b.label(name,0,0,.063,3.839,.443,offwhite,c,'shopfront')
    }))
  }
  for(const h of [4.891,11.445,16.832,22.311])f.box(112.497,h,18.217,.051,.056,21.388,gun)
  if(!f.coarse)word(f,'ASB',[112.593,18.276,17.446],2.911,9.318,0x302b22,[0,-1])
  word(f,'ASB',[112.814,18.413,17.513],2.977,9.312,yellow,[0,-1])
  if(!f.coarse){
    for(const z of [7.635,13.057,18.224,23.351,28.822])f.box(112.498,4.416,z,.041,21.313,.049,gun)
    for(let j=0;j<=12;j++)f.box(112.617+.022*j,.043,7.625+j*3.724,.214,4.117,.277,gun)
    f.box(111.913,4.231,7.638,1.327,21.421,.198,slate)
    for(const x of [95.834,97.118,98.444,99.735,101.018])f.box(x,24.43,31.933,.062,.086,5.971,silver)
  }
  funnel(f)
}

function theatre(b,f,datum){
  const dark=0x34393b,sand=0xbeae9e
  const l=73.289,r=113.594,a=69.726,c=101.297
  // The higher section houses the stage. The eastern foyer is lower,
  // with the curved timber wall of the auditorium visible across it.
  f.box(82.961,-.242,85.633,18.684,24.374,31.352,0x5a5c5c,0x979793)
  f.box(102.784,16.828,85.536,21.564,.449,31.814,0x45494a,0x898b8b,true)
  roof(f,75.837,69.997,92.016,101.223,24.216,0xb3afa7)
  roof(f,92.148,69.976,113.438,101.271,17.317,0xacb0ac)
  for(const x of [75.828,92.171])f.box(x,23.931,85.643,.251,.347,31.437,silver)
  for(const x of [92.133,113.451])f.box(x,17.152,85.574,.23,.651,31.585,silver)
  for(const z of [69.942,101.227]){
    f.box(83.998,23.957,z,16.368,.469,.317,silver)
    f.box(102.797,17.151,z,21.598,.577,.263,steel)
  }
  f.box(84.474,24.254,71.593,10.577,.593,2.972,gun,0x687076)
  if(!f.coarse){
    vent(f,82.024,72.127,24.786,3.446,2.318,.837)
    vent(f,86.598,72.127,24.781,3.226,2.293,.918)
    f.box(81.438,24.185,95.514,.979,.56,.913,silver)
    f.box(95.638,16.967,100.469,3.313,.858,1.022,steel)
    f.box(93.278,16.971,97.693,1.677,.798,3.971,gun)
  }
  f.box(74.381,-.274,85.519,2.228,17.483,31.739,slate,steel)
  f.box(86.658,-.232,65.822,26.818,11.939,8.698,slate,steel)
  glass(f,[73.191,61.436],[73.191,74.683],.174,11.415,0x5f696d,3)
  glass(f,[103.643,62.633],[85.241,62.633],.156,11.421,cool,3)
  glass(f,[85.181,61.377],[73.242,61.377],.112,4.442,cool,1,1.217,18)
  f.box(93.421,11.312,65.922,40.291,.578,8.371,steel,0xa19e92,true)
  f.box(108.791,10.316,65.206,9.469,1.383,7.936,dark,0xb5b3ab,true)
  f.box(108.385,10.517,58.891,8.861,1.177,6.633,dark,0xb2b3aa,true)
  glass(f,[112.779,61.682],[112.779,55.608],4.957,10.558,cool,2)
  glass(f,[103.971,55.602],[103.971,61.933],4.957,10.565,cool,2)
  f.box(108.387,4.759,58.789,8.966,.296,6.406,gun,steel,true)
  // The central wall is clad in vertical cedar, with a suspended balcony
  // visible in front of the amber slats. Actual sightlines through glazing
  // at walking range, one curtain material from across the harbour.
  const n=f.coarse?8:21
  const curve=(i,y,q=0)=>{
    const t=1.132*(2*i/n-1)
    return [94.123+(15.827+q)*Math.cos(t),y,88.511-(14.092+q)*Math.sin(t)]
  }
  for(let i=0;i<n;i++){
    const colour=[0x886052,0x82533e,0x775344,0x885e4b][i%4]
    const face=[curve(i,-.342),curve(i+1,-.342),curve(i+1,14.827),curve(i,14.827)]
    if(f.coarse)f.face(colour,...face)
    else here(b,datum,()=>b.face('archAisle',colour,...face,null,[.204,.204,.892,.892]))
    if(f.coarse)continue
    for(let j=0;j<4;j++){
      const a=curve(i+j*.25,3.756,.019),p=curve(i+j*.25,14.583,.019)
      here(b,datum,()=>b.line(...a,...p,.087,.091,0xb77c52,'archAisle'))
    }
    for(const y of [5.231,8.739]){
      f.line(curve(i,y,1.428),curve(i+1,y,1.428),.296,sand)
      f.line(curve(i,y+.896,1.428),curve(i+1,y+.896,1.428),.074,steel)
      f.line(curve(i,y,1.428),curve(i,y+.896,1.428),.057,gun)
      f.face(0x6e655d,curve(i,y),curve(i,y,1.472),curve(i+1,y,1.472),curve(i+1,y))
    }
  }
  f.box(105.051,-.317,88.871,16.878,.612,24.778,gun,0x74736c)
  if(!f.coarse)here(b,datum,()=>{
    for(let i=0;i<8;i++){
      const v=77.177+i*2.923
      b.box(110.271,2.751,v,2.883,.053,.092,offwhite,'fluoro')
      b.box(111.276,1.059,v,1.331,1.511,.107,0x8a6b54,'archAisle',.276)
      b.box(112.391,.716,v-1.459,.113,.916,.112,steel,'archAisle')
      b.box(112.391,1.166,v-1.458,.183,.136,.177,offwhite,'archLantern')
    }
    b.box(105.454,16.943,101.276,16.414,.336,.194,silver)
    b.box(104.089,7.671,101.207,19.677,.139,.189,gun)
    b.box(111.721,3.295,88.78,.332,.338,24.813,0x694138,'archAisle')
    for(const x of [96.272,99.384,102.591,105.731,108.848,112.076]){
      b.box(x,1.492,100.719,.131,2.637,.137,whitePanel)
      b.box(x,2.841,100.466,.083,.043,1.841,offwhite,'archLantern')
    }
  })
  f.box(105.111,12.719,88.81,16.919,4.379,24.747,0x828078,light)
  f.box(109.277,-.237,73.151,8.671,14.317,6.743,dark,slate)
  f.box(102.411,-.217,72.961,7.42,12.427,6.719,dark,steel)
  f.box(113.506,12.318,88.792,.137,4.841,25.243,0x999a96,0x848687)
  glass(f,[73.667,101.322],[92.142,101.322],.121,16.541,0x586562,4,1.528)
  if(f.coarse){
    glass(f,[r,c],[r,76.266],.158,12.397,cool,3,1.44)
    glass(f,[92.191,c],[r,c],.181,12.431,cool,3,1.424)
  }else here(b,datum,()=>{
    const pane=(x,z,u,v,y,t)=>b.face('screenGlass',0x62757a,[x,y,z],[u,y,v],[u,t,v],[x,t,z])
    pane(r,c,r,76.396,.071,12.418)
    pane(92.074,c,r,c,.071,12.592)
    for(const y of [4.104,8.235,12.412,15.006,17.078]){
      b.box(r+.043,y,88.717,.166,.117,25.349,gun)
      b.box(102.859,y,c+.052,21.321,.113,.141,gun)
    }
    for(let i=0;i<18;i++)b.box(r+.072,8.637,76.324+i*1.469,.121,17.148,.082,gun)
    for(let i=0;i<16;i++)b.box(92.253+i*1.419,8.592,c+.075,.077,17.172,.123,gun)
    b.box(113.217,3.678,88.815,2.549,.187,24.689,dark)
    for(let i=0;i<8;i++){
      const v=77.122+i*2.943
      b.box(113.679,2.772,v,.091,.106,2.866,gun)
      b.box(113.717,1.421,v,.071,2.659,.094,gun)
      for(const d of [-1,1])b.box(113.804,1.483,v+d*.226,.056,.702,.071,silver)
      for(const x of [111.413,112.459]){
        b.box(x,3.409,v,.051,.03,1.491,0xe7b293,'archLantern')
        b.box(x,12.223,v,.067,.037,1.321,0xe9c09c,'archLantern')
      }
    }
    b.box(113.676,2.178,72.887,.132,1.151,6.913,0xdddcd5,'archLantern')
    b.at(113.756,2.168,72.892,Math.PI*.5,()=>b.label('Auckland Theatre Company',
      0,0,.025,6.755,.956,0x682c35,0xc4b6a8,'shopfront'))
    b.at(113.706,8.356,73.024,Math.PI*.5,()=>{
      b.box(0,0,0,2.941,3.482,.196,0x26242a)
      for(const [j,name,w]of [[0,'AUCKLAND',2.216],[1,'THEATRE',1.976],[2,'COMPANY',2.191]])
        b.label(name,0,.449-j*.438,.142,w,.386,offwhite,0x26242a,'shop')
    })
  })
  word(f,'ASB',[113.748,17.231,99.119],1.121,3.526,yellow,[0,-1])
  word(f,'WATERFRONT THEATRE',[113.771,17.221,86.986],1.121,19.493,offwhite,[0,-1])
  if(!f.coarse){
    for(const z of [76.379,81.573,86.827,92.074,97.27,101.284])f.box(113.642,0,z,.177,17.187,.174,gun)
    for(let i=0;i<7;i++)f.box(113.714,.112,62.839+i*1.094,.127,11.477,.144,steel)
    for(const x of [105.613,108.289,111.443])f.box(x,.117,62.847,.119,10.861,.131,steel)
    glass(f,[113.431,69.715],[113.431,62.785],.192,10.655,0x516a70,2)
    glass(f,[113.427,62.911],[104.249,62.911],.199,10.669,0x416576,2)
    here(b,datum,()=>{
      b.at(113.67,3.447,66.109,Math.PI*.5,()=>{
        b.box(0,0,0,5.606,.589,.173,gun)
        b.label('Halsey Street Kitchen',0,0,.118,5.442,.523,whitePanel,gun,'shopfront')
      })
    })
  }
}

// Each opening is flush with the street and follows its crossfall. Use
// the same centres as the measured street canopy, including the kerb bend.
function gratings(b,datum){
  if(b.level>1)return
  here(b,datum,()=>{
    for(const [u,v,h]of asbTrees){
      const calc=(x,z)=>{
        const p=b.worldPoint(u+x,0,v+z)
        return b.ground(p.x,p.z)-datum
      }
      const a=calc(0,0),dx=calc(.5,0)-calc(-.5,0),dz=calc(0,.45)-calc(0,-.45)
      const p=(x,z,y)=>[u+x,a+y+dx*x+dz*z/.9,v+z]
      const plate=(x,z,l,t,col,y)=>b.face('paint',col,p(x,t,y),p(l,t,y),p(l,z,y),p(x,z,y))
      const r=h>8?.287:.224
      plate(-.725,-.515,.725,.515,0x332f28,.149)
      for(const d of [-1,1]){
        const x=d<0?-.722:r,z=d<0?-.513:r
        plate(x,-.511,x+.722-r,.511,0x484a48,.153)
        plate(-r,z,r,z+.513-r,0x484a48,.153)
      }
      if(b.level)continue
      for(let j=0;j<23;j++){
        const x=-.68+.061*j
        if(Math.abs(x)<r){
          plate(x,-.479,x+.022,-r,0x686b68,.161)
          plate(x,r,x+.022,.479,0x686b68,.161)
        }else plate(x,-.479,x+.022,.479,0x686b68,.161)
      }
      for(const z of [-.512,.472])plate(-.723,z,.723,z+.039,0x686965,.163)
      for(const x of [-.723,.687])plate(x,-.515,x+.035,.514,0x5f6260,.162)
    }
  })
}

export function asb(b,datum){
  gratings(b,datum)
  const f=frame(b,wharfSites[3954672],datum)
  westWing(b,f,datum)
  bridge(b,f,datum)
  tower(b,f,datum)
  theatre(b,f,datum)
}
