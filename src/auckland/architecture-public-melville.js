// Ellen Melville Centre and Pioneer Women's Memorial Hall. The lower
// retractable wall is in its open configuration, with the returns stacked
// behind the two end columns. The upper hall and wing are enclosed.
// https://www.stevenslawson.co.nz/projects/ellenmelvillecentre/
import {shade} from '../mesh.js'
import {field,plate} from './architecture-public-foyer.js'
import {frey,freyFrame} from './architecture-public-frey-plan.js'
import {freySteps} from './architecture-public-frey-steps.js'
import {hallInterior} from './night-lamps-frey.js'

const {base:y,upper,front,face,posts}=frey
const chalk=0xe9e6dd,steel=0xaaaead,frame=0xbebeb6,cast=0xb8b5a7
const pane=0x9eaeb3,opal=0xbac9c5,glaze=0x8ba4ad,ink=0x2c3134
const timber=0xc69f74,straw=0xd9bc93,navy=0x253241,lemon=0xf3d221
const ceiling=16.227,screen=-.054,back=-8.619
const left=-25.61,right=-8.583,centre=-17.0965

function glass(b,l,r,a,h,z,n=2,bar=frame){
  plate(b,l,r,a,h,z,pane)
  const w=b.level?.066:.045
  for(let i=0;i<=n;i++){
    const x=l+(r-l)*i/n
    if(b.level)field(b,x-w*.5,x+w*.5,a,h,z+.026,bar)
    else b.box(x,(a+h)*.5,z+.009,w,h-a,.083,bar,'metal',.782)
  }
}
function light(b,x,z){
  const c=z>0?0xfff1de:0xffe3c2
  if(!b.level)b.pipe([x,16.218,z],[x,16.23,z],.137,steel,'metal',.137,9)
  b.pipe([x,16.211,z],[x,16.219,z],.11,c,'archLantern',.11,b.level?5:9)
}
function frameGrid(b,room){
  const wide=right-left
  room.box(centre,(ceiling+upper)*.5,-3.513,wide,upper-ceiling,14.21,chalk,'plaster',.884)
  b.box(centre,16.452,3.524,wide,.382,.151,cast,'plaster',.708)
  if(b.level<2){
    for(const [j,x] of [-24.519,-21.342,-17.102,-12.862,-9.689].entries()){
      for(const z of [1.667,-1.396,-4.654,-7.231])
        if(z> -4.04||j>0&&j<4)light(b,x,z)
    }
    room.box(centre,16.135,screen,12.74,.185,.369,chalk,'paint')
    room.box(centre,16.038,screen,12.58,.016,.088,ink,'metal')
    room.box(centre,16.131,face,12.739,.197,.382,chalk)
    for(const x of posts)room.box(x,16.08,-2.738,.316,.298,11.846,chalk,'plaster')
    if(!b.level){
      for(const z of [-1.421,1.743]){
        const m=(z>0?21:25)
        for(let i=0;i<m;i++){
          const a=z+.118*(i-(m-1)*.5)
          room.face('paint',0xaea99d,[left,16.226,a],[right,16.226,a],
            [right,16.226,a+.009],[left,16.226,a+.009])
        }
      }
      for(const x of [-21.526,-12.712]){
        room.box(x,16.206,-3.962,.537,.051,.537,frame,'paint')
        for(let i=0;i<9;i++)room.box(x,16.182,-4.155+i*.043,.448,.013,.014,0x6a6b65)
      }
    }
  }
  for(const x of posts){
    room.box(x,14.506,front,.394,3.544,.394,cast,'plaster',.613)
    room.box(x,15.987,front,.394,.461,.536,cast,'plaster')
    b.box(x,18.997,3.502,.391,6.097,.469,0xc5c1b5,'plaster')
    if(b.level<2){
      room.box(x,14.513,face,.328,3.47,.326,chalk,'plaster',.783)
      room.box(x,13.008,front,.41,.376,.407,0xaaab9e,'aggregate',.617)
      room.box(x,15.986,1.46,.392,.301,3.546,cast,'aggregate')
    }
  }
  for(const [i,name] of ['P I O N E E R','W O M E N ’ S','M E M O R I A L','H A L L'].entries()){
    if(b.level>1)break
    const x=[-22.26,-20.421,-16.992,-12.833][i]
    const w=[1.727,1.736,3.032,1.451][i]
    b.label(name,x,16.459,3.613,w,.286,0x3b3227,0xd8d5c9,'vinyl')
  }
}

// The white exposed frame is deeper than the aluminium skin. Ventilator
// panels above the main lights are stacked in horizontal bands.
function clerestory(b,l,r,z,n){
  const w=r-l,m=(r+l)*.5
  field(b,l,r,16.636,17.473,z,opal)
  glass(b,l,r,17.416,20.279,z,n)
  field(b,l,r,20.277,21.608,z-.021,0x444f50)
  for(const h of [16.658,17.43,20.193,20.327,20.745,21.165,21.573]){
    if(!b.level)b.box(m,h,z+.037,w,.053,.117,steel,'metal')
    else field(b,l,r,h-.036,h+.036,z+.044,steel)
  }
  if(b.level<2)for(let k=1;k<n;k++){
    const x=l+k*w/n
    field(b,x-.024,x+.024,16.642,21.571,z+.037,steel)
  }
  if(!b.level)for(const h of [20.355,20.783,21.195]){
    b.box(m,h,z+.026,w,.036,.129,ink,'metal')
    field(b,l,r,h+.02,h+.296,z-.012,0x3c4647,'metal')
  }
}
function upperRoom(b){
  const wide=right-left
  b.box(centre,18.885,-5.223,wide-.46,4.522,7.964,0x756c5e,'plaster',.627)
  b.box(centre,18.512,-10.138,wide,5.636,.847,cast,'plaster')
  b.box(centre,16.688,-.116,wide,.158,7.319,0x928773,'paint')
  // Shallow mono roof with perimeter flashings and a rear plant well.
  const slope=Math.atan2(.61,14.47)
  b.at(centre,21.577,-3.487,0,()=>{
    b.box(0,0,0,wide+.188,.302,14.474,0xc5c6be,'roof')
    if(b.level<2){
      for(let i=0;i<24;i++)b.box((i-11.5)*.707,.158,0,.038,.047,14.419,frame,'metal')
      for(const d of [-1,1])b.box(d*8.566,.073,0,.173,.228,14.54,steel,'metal')
    }
  },-slope)
  b.box(centre,21.697,3.609,wide+.217,.303,.173,frame,'paint')
  b.box(centre,21.838,3.605,wide+.244,.082,.238,steel,'metal')
  for(const [i,x] of [left,...posts].entries()){
    const r=posts[i]??right,n=r-x>3?2:1
    clerestory(b,x,r,3.399,n)
    if(b.level<2)b.box((x+r)*.5,20.165,3.251,r-x,.088,.227,frame,'metal')
  }
  for(const d of [-1,1])b.at(d===1?right:left,0,3.396,d*Math.PI*.5,()=>{
    const l=d===1?0:-13.78,r=d===1?13.78:0
    const a=d===1?0:-5.354,c=d===1?5.354:0
    field(b,l,r,16.639,17.412,0,opal)
    glass(b,l,r,17.384,20.128,.014,6)
    field(b,l,r,20.12,21.427,.016,0x3b4444)
    for(const h of [16.657,17.404,20.134,21.371])
      field(b,l,r,h-.036,h+.036,.061,frame)
    if(b.level<2){
      const dx=(c-a)*.5
      b.box(a+dx,20.166,-.071,c-a,.136,.181,chalk)
      b.box(a+dx,18.931,-.082,.063,4.945,.181,frame)
    }
  })
  b.box(-16.877,21.875,-9.383,7.17,1.382,2.264,0xa3a49b,'plaster')
  b.box(-16.877,22.601,-9.383,7.342,.135,2.378,steel,'metal')
  if(b.level>1)return
  for(const x of [-19.266,-16.916,-14.566]){
    b.box(x,22.874,-9.43,1.636,.554,1.517,frame,'metal')
    for(const d of [-.386,.386])b.pipe([x+d,23.15,-9.443],[x+d,23.173,-9.443],.347,ink,'metal',.347,10)
  }
  for(const x of [-24.653,-21.859,-17.437,-12.635,-9.746]){
    b.box(x,19.295,-1.131,.313,4.966,.362,0x958771,'paint')
    b.box(x,21.185,.574,.216,.47,5.314,0xada99a)
  }
}
function westWing(b){
  const start=-37.518,end=left,z=-3.104
  const m=(start+end)*.5,w=end-start
  b.box(m,15.829,-7.338,w,7.966,6.62,0x98988e,'plaster')
  b.box(m,12.657,-3.437,w,.327,1.068,0xb1aa9f,'aggregate')
  b.box(m,19.791,-6.979,w+.192,.277,8.014,frame,'roof')
  b.box(m,19.956,-3.059,w+.224,.137,.252,steel,'metal')
  for(let i=0;i<5;i++){
    const a=start+w*i/5,c=start+w*(i+1)/5
    glass(b,a,c,12.802,16.172,z,2)
    field(b,a,c,16.185,17.472,z+.01,opal)
    glass(b,a,c,17.443,19.682,z,1)
    for(const h of [13.573,15.227,15.667,16.213,17.423,19.484])
      field(b,a,c,h-.037,h+.037,z+.051,steel)
    b.box(a,16.135,z+.101,.297,7.872,.411,cast,'aggregate',.644)
    if(!b.level){
      b.box(a+.546,14.033,z-.647,.716,2.071,.203,0x5b594f)
      if(i===1||i===3){
        b.box(a+1.018,13.936,z+.083,.041,.392,.049,frame,'metal')
        b.box(a+1.218,13.936,z+.083,.041,.392,.049,frame,'metal')
      }
    }
  }
  b.box(end,16.134,z+.102,.297,7.879,.411,cast,'aggregate')
  b.at(start,0,z,-Math.PI*.5,()=>{
    b.box(-3.982,12.057,.041,7.994,1.721,.133,cast,'aggregate')
    for(let i=0;i<3;i++){
      const l=i*-2.58-2.58,r=l+2.58
      glass(b,l,r,12.84,16.171,.027,2)
      glass(b,l,r,17.421,19.695,.027,2)
      field(b,l,r,16.174,17.42,.034,opal)
      b.box(l,16.235,.081,.29,7.518,.321,cast,'aggregate')
    }
  })
}

// Glazed return on O'Connell Street with the folded stair behind the
// posts. The articulation of the landing is visible through both faces.
function eastStair(b){
  const a=-8.58,c=-5.343,w=c-a,x=(a+c)*.5
  b.box(x,12.63,-6.063,w,.566,8.445,cast,'aggregate')
  b.box(x,19.751,-6.084,w+.187,.268,8.683,chalk,'roof')
  b.box(a+.097,16.225,-6.093,.224,6.728,8.439,0xb5aa99,'plaster')
  b.box(x,16.503,-10.063,w,7.064,.576,cast,'plaster')
  b.box(c-.147,16.431,-8.211,.291,7.331,4.191,0xe5e3d8,'plaster')
  b.box(x,16.234,-4.102,w,.183,1.112,frame,'paint')
  b.box(x,16.573,-8.682,w,.196,1.561,frame,'paint')
  if(b.level<2){
    const n=11
    for(const side of [-1,1]){
      const h=side<0?y+.016:y+1.904
      const u=x+side*.741,z=side<0?-4.765:-7.918
      for(let i=0;i<n;i++){
        const a=h+(i+1)*.172
        b.box(u,a-.106,z+i*side*.289,1.307,.213,.293,0x9d794e,'paint',.722)
      }
      b.line(u-.61,h+.839,z,u-.61,h+2.75,z+side*3.11,.053,.059,steel,'metal')
    }
  }
  for(const x of [a,a+1.586,c]){
    b.box(x,16.339,-1.921,.286,7.387,.331,cast,'aggregate',.665)
  }
  glass(b,a,c,12.886,19.559,-1.977,2)
  b.at(c,0,-1.904,Math.PI*.5,()=>{
    glass(b,0,4.223,12.862,19.594,-.042,3)
    for(const k of [1,2,3])b.box(k*1.381,16.305,.061,.253,7.386,.328,cast,'aggregate',.711)
    b.box(6.064,19.764,.136,4.394,.117,.177,steel,'metal')
    if(b.level>1)return
    // Restrained relief on the solid stair return: a balance beam,
    // suspended bronze bowls and a raised central stem.
    b.at(6.293,17.86,.089,0,()=>{
      const bronze=0x695242,patina=0x435551
      b.line(-.962,-.063,.099,.984,.138,.099,.073,.086,bronze,'metal')
      b.pipe([0,-1.356,.154],[0,.859,.149],.108,patina,'metal',.051,8)
      b.pipe([0,.757,.132],[0,1.083,.132],.088,bronze,'metal',.026,8)
      for(const d of [-1,1]){
        const x=.914*d,z=.124+d*.094
        b.pipe([x,z-.944,.134],[x,z-.708,.134],.055,patina,'metal',.304,12)
        for(const k of [-1,1])b.line(x+.281*k,z-.712,.131,x,z-.077,.097,.021,.018,bronze,'metal')
      }
    })
    b.box(5.942,14.226,.048,.836,1.464,.087,frame,'metal')
    field(b,5.627,6.257,13.599,14.84,.095,0x6b6159)
    for(const h of [13.86,14.53])field(b,5.756,6.11,h,h+.136,.101,0xb64723)
  })
  for(const h of [13.537,15.623,16.638,19.616]){
    field(b,a,c,h-.04,h+.04,-1.915,steel)
    b.box(c,h,-4.013,.096,.075,4.136,steel,'metal')
  }
  b.box(-9.605,14.517,-2.251,2.242,3.527,.831,0x986f58,'archBrick')
  if(b.level<2)for(const [i,name] of ['ELLEN','MELVILLE','CENTRE'].entries())
    b.label(name,-9.59,14.733-i*.194,-1.826,[.534,.838,.735][i],.176,ink,0x996f59,'vinyl')
}
function kiosk(b,x,d){
  const z=-5.163
  // Rounded corners turn into the maple battens on the long return.
  b.box(x,14.489,z-1.937,2.461,3.386,3.312,timber,'batten')
  if(d>0)field(b,x-.979,x+.979,y,16.202,z,straw,'batten')
  else{
    field(b,x-.979,x+.979,y,13.758,z,straw,'batten')
    field(b,x-.979,x+.979,15.213,16.202,z,straw,'batten')
  }
  const n=b.level?4:9
  for(let i=0;i<n;i++){
    const p=i*Math.PI*.5/n,q=(i+1)*Math.PI*.5/n
    for(const k of [-1,1]){
      const ax=x+k*(.979+.302*Math.sin(p)),az=z+.302*(Math.cos(p)-1)
      const bx=x+k*(.979+.302*Math.sin(q)),bz=z+.302*(Math.cos(q)-1)
      b.face('batten',shade(straw,1-i*.009),[ax,y,az],[bx,y,bz],[bx,16.217,bz],[ax,16.217,az],null,[.681,.681,1,1])
    }
  }
  if(d>0){
    b.box(x+.12,14.138,z+.036,.423,.812,.071,timber)
    field(b,x-.071,x+.313,13.756,14.515,z+.08,ink)
    for(let i=0;i<4;i++)field(b,x-.058,x+.21,14.078-i*.042,14.091-i*.042,z+.092,0xd4d6cd)
  }else{
    // Deep stainless returns, sliding sash and the recessed servery.
    field(b,x-.944,x+.944,13.733,15.25,z-.258,0x494844)
    for(const s of [-1,1]){
      b.box(x+s*.927,14.483,z-.112,.113,1.486,.289,steel,'metal',.694)
      b.box(x+s*.892,14.483,z+.027,.037,1.486,.051,0x4c4d49,'metal')
    }
    for(const h of [13.81,14.524,15.165])b.box(x,h,z-.116,1.791,.036,.238,steel,'metal')
    if(!b.level){
      for(const d of [-.719,-.474,-.229]){
        b.pipe([x+d,14.543,z-.138],[x+d,14.702,z-.138],.069,chalk,'paint',.087,9)
        b.pipe([x+d,14.697,z-.138],[x+d,14.708,z-.138],.072,0x69655e,'paint',.073,9)
      }
      b.box(x+.275,14.079,z-.143,.434,.512,.187,0x565754,'metal')
      field(b,x+.096,x+.472,14.139,14.296,z-.043,0xa5aaa5)
      for(const d of [.216,.371])b.box(x+d,14.105,z-.035,.047,.069,.05,ink,'metal')
      b.box(x-.819,14.462,z+.011,.024,1.223,.029,ink,'metal')
    }
    plate(b,x+.033,x+.872,13.786,15.164,z+.018,glaze)
    b.box(x+.033,14.484,z+.02,.026,1.39,.042,steel,'metal')
    b.box(x+.092,14.438,z+.048,.036,.217,.039,steel,'metal')
    b.box(x,13.762,z+.163,2.18,.065,.409,straw,'paint')
    b.box(x,15.235,z+.073,2.095,.082,.168,timber,'paint')
  }
}
function retract(b){
  // Stacked glass leaves kept clear of the through route at centre.
  for(const d of [-1,1]){
    const x=centre+d*6.337
    b.at(x,0,screen,d*Math.PI*.5,()=>{
      plate(b,Math.min(0,d*3.11),Math.max(0,d*3.11),y+.04,16.061,-.022,pane)
      b.box(d*1.581,y+.022,0,3.167,.044,.071,steel,'metal')
      b.box(d*1.581,16.048,0,3.167,.047,.081,steel,'metal')
      for(const x of [1.056,2.132])b.box(d*x,14.346,0,.027,3.218,.048,steel,'metal')
    })
    const n=b.level?2:6
    for(let i=0;i<n;i++){
      const p=x-d*(.037+i*.047)
      b.box(p,14.396,.196-i*.037,.022,3.172,.022,0x638d82,'metal')
      b.box(p,y+.047,-.331-i*.037,.026,.086,1.079,steel,'metal')
      b.box(p,15.942,-.331-i*.037,.029,.046,1.079,steel,'metal')
      if(i===n-1)b.at(p,0,.206-i*.037,-d*Math.PI*.5,()=>{
        plate(b,Math.min(0,-d*1.077),Math.max(0,-d*1.077),y+.058,15.948,0,pane)
        b.box(-d*.136,13.94,.057,.033,.632,.045,steel,'metal')
      })
    }
    const a=d<0?left:posts[3],r=d<0?posts[0]:right
    glass(b,a,r,y,16.178,face+.181,2)
    field(b,a,r,y,16.177,face+.025,0x636156)
    for(const h of [13.724,15.151])field(b,a,r,h,h+.035,face+.214,chalk)
    if(!b.level){
      field(b,a+.213,r-.295,13.582,14.589,face+.217,0xc5c4bb)
      field(b,a+.254,r-.936,13.845,14.533,face+.221,0x4f7f74)
      field(b,a+1.229,r-.319,13.794,14.439,face+.221,0x7a443e)
    }
  }
}
function interior(b){
  b.box(centre,12.691,-4.347,12.741,.296,8.625,0xc3c0b4,'kerb')
  b.box(centre,y-.036,.032,12.757,.086,.128,frame,'metal')
  if(!b.level)for(const z of [.006,.048,.081])b.box(centre,y+.009,z,12.659,.008,.009,ink,'metal')
  b.box(centre,14.133,-9.507,17.081,4.45,1.765,0xc1ab8e,'plaster')
  field(b,-21.224,-12.938,y,16.22,back,straw,'batten')
  kiosk(b,-22.195,-1)
  kiosk(b,-11.996,1)
  for(const d of [-1,1]){
    const u=centre+6.384*d
    b.box(u,14.5,-4.181,.157,3.432,2.112,chalk,'plaster')
    b.at(u-d*.079,0,-4.181,-d*Math.PI*.5,()=>{
      if(d===1){
        field(b,-.864,.864,y,15.334,.01,navy)
        b.box(0,14.083,.017,.018,2.489,.013,0x151a1e)
        for(const k of [-1,1]){
          visionPanel(b,k*.44,14.33,.031)
          b.box(k*.102,13.867,.072,.049,.387,.068,steel,'metal')
        }
      }else{
        field(b,-.755,.755,13.838,14.937,.035,steel)
        field(b,-.719,.719,13.872,14.903,.041,0xa79070)
        for(const k of [-1,0,1]){
          const x=k*.425
          field(b,x-.188,x+.188,14.317,14.829,.048,k===0?0x728b90:chalk)
          field(b,x-.138,x+.138,14.408,14.664,.053,k===1?0x9f6353:0x616e71)
        }
      }
    })
  }
  // Back double doors with round vision panels.
  b.box(-14.587,14.132,back+.037,1.883,2.582,.109,navy)
  b.box(-14.587,14.123,back+.097,.014,2.54,.012,0x151616)
  for(const d of [-1,1]){
    const x=-14.587+d*.481
    visionPanel(b,x,14.393,back+.095)
    b.box(-14.587+d*.089,13.965,back+.131,.031,.373,.054,frame,'metal')
  }
  b.box(-14.587,15.624,back+.089,.553,.206,.124,0x367858,'paint')
  b.label('EXIT',-14.587,15.624,back+.165,.337,.143,0xffffff,0x367858,'vinyl')
  b.box(-18.301,13.609,back+.319,4.614,.088,.537,timber)
  for(const x of [-20.494,-18.292,-16.094])b.box(x,13.242,back+.315,.061,.811,.417,straw)
  // Chair stacks on the maple wall, visible behind the two indoor piers.
  for(let i=0;i<5;i++){
    const x=-20.098+.697*i
    b.box(x,13.298,-7.727,.536,.073,.381,timber)
    b.box(x,13.588,-7.949,.526,.32,.036,straw)
    if(!b.level)for(const d of [-1,1])for(const q of [-1,1])
      b.box(x+d*.239,13.154,-7.721+q*.184,.033,q<0?.864:.603,.034,timber)
  }
  b.hit(-18.871,-7.981,4.019,1.049)
  if(!b.level)for(const d of [-1,1]){
    const x=centre+d*4.107
    b.box(x,12.845,-2.419,3.814,.011,3.59,0x1a3040)
    for(const [a,c] of [[-.856,0xc8b892],[.006,0x9cafa6],[.869,0xcbc194]]){
      b.box(x+a,13.185,-3.671,.844,.227,.779,c,'paint',.67)
      b.box(x+a,13.437,-3.994,.844,.569,.192,c,'paint',.71)
      for(const k of [-1,1])for(const p of [-1,1])b.box(
        x+a+k*.34,12.965,-3.677+p*.309,.054,.264,.052,timber)
    }
    b.box(x-d*.568,13.538,-3.79,.481,.359,.144,0xd4bc39)
    b.hit(x,-3.677,2.609,.883)
    table(b,x-.29,-2.391,.456,.402,0xd5bf94)
    table(b,x+.401,-1.954,.387,.312,chalk)
  }
}
function visionPanel(b,x,h,z){
  const n=b.level?9:16
  b.pipe([x,h,z],[x,h,z+.027],.219,steel,'metal',.206,n)
  b.pipe([x,h,z+.026],[x,h,z+.028],.187,ink,'metal',.187,n)
  b.pipe([x,h,z+.028],[x,h,z+.03],.179,0x85968c,'metal',.179,n)
  if(!b.level)b.pipe([x,h,z+.029],[x,h,z+.033],.177,0x9eafb3,'balustrade',.177,n)
}
function table(b,x,z,h,r,c){
  const base=y+.012,top=y+h,n=b.level?7:12
  b.pipe([x,base,z],[x,base+.029,z],r*.629,chalk,'metal',r*.629,n)
  b.pipe([x,base+.027,z],[x,top-.029,z],.032,chalk,'metal',.032,6,false)
  b.pipe([x,top-.04,z],[x,top,z],r,c,'paint',r,n)
  b.hit(x,z,r*1.844,r*1.844)
}
function chair(b,x,z,angle){
  b.at(x,y,z,angle,()=>{
    b.box(0,.451,0,.451,.034,.445,lemon,'paint',.882)
    if(!b.level){
      b.at(0,.69,.226,0,()=>b.box(0,0,0,.462,.236,.032,lemon),.164)
      for(const q of [-1,1])for(const k of [-1,1]){
        b.line(q*.211,0,k*.219,q*.162,.467,k*.185,.027,.026,lemon)
        if(k>0)b.line(q*.186,.449,.188,q*.188,.648,.222,.028,.03,lemon)
      }
    }else b.box(0,.611,.211,.463,.396,.045,lemon)
    b.hit(0,0,.458,.472)
  })
}
function outdoor(b){
  for(const x of [-21.813,-17.883,-12.671]){
    table(b,x,1.282,.726,.441,chalk)
    for(const a of [-1.31,1.593,.209]){
      const p=x+Math.sin(a)*.676
      if(Math.abs(p-centre)<.967)continue
      chair(b,p,1.282+Math.cos(a)*.676,a)
    }
  }
}

export function melvilleCentre(b){
  const [x,z,a]=freyFrame
  b.at(x,0,z,-a,()=>{
    freySteps(b)
    westWing(b)
    const room=hallInterior(b)
    frameGrid(b,room)
    upperRoom(b)
    eastStair(b)
    if(b.level<2){
      interior(room)
      retract(room)
      outdoor(room)
    }else{
      field(b,left,right,12.23,16.228,face,0x7c7466)
      plate(b,left,right,12.697,16.224,face+.131,glaze)
    }
  })
  return true
}
