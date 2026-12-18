// University House, formerly the synagogue at the corner of Princes St
// and Bowen Ave. Tall meeting hall runs east–west. The former schoolroom
// forms a much lower L along the street with an open porch at the corner.
import {bay,front} from './university-clock-plan.js'
import {roundArch,dentils,sash,timberDoor,ironFence,returned,white,plaster,cut} from './university-classical.js'
import {pane} from './university-clock-window.js'

const centre=-147.855,lime=0xd3d1ba,trim=0xe6e6d7,stone=0xafa991,roof=0x736d65
const steel=0x353e44,rose=0x3b5c74,came=0xb7c9cc

function crest(f,x,y,z,w,h){
  const a=[x-w*.5,y],b=[x,y+h],c=[x+w*.5,y]
  f.stone(trim,[a,c,b],z)
  f.rod([a,b,c],.129,z+.053,white)
  if(!f.coarse)f.rod([[x-w*.355,y],[x,y+h*.713],[x+w*.355,y]],.085,z+.047,stone)
}
function turret(f,x,y,z,h,w){
  f.box(x,y,z,w,h,w,plaster)
  const t=y+h,r=w*.5
  f.box(x,t-.11,z,w+.226,.148,w+.222,trim)
  if(f.far)return
  const a=t-.782,d=z+r+.021
  for(const j of [-1,1])f.post(x+j*r*.726,y,a,.082,d+.052,trim,d-.093)
  roundArch(f,x,a,w*.65,w*.275,d+.079,.087,.084,white)
  f.box(x,t-.299,z,w+.115,.089,w+.104,cut)
  crest(f,x,t+.011,d,w+.087,.291)
  f.box(x,t+.185,z,.151,.207,.147,plaster)
}
function lancet(f,x,a,h,w,d,light=0,half=.48){
  const top=h-half*w
  if(f.far){f.insert(x,.5*(a+h),w,h-a,d+.06,0x394651);return}
  const n=f.coarse?4:9,z=d+.027
  for(let i=0;i<n;i++){
    const t=Math.PI*(1-i/n),q=t-Math.PI/n
    f.stone(steel,[[x,top-.044],[x+w*.5*Math.cos(q),top+w*half*Math.sin(q)],
      [x+w*.5*Math.cos(t),top+w*half*Math.sin(t)]],z)
  }
  roundArch(f,x,top,w,w*half,d+.178,.094,.154,trim)
  pane(f,x,w,a,top,z+.019,light)
  for(const j of [-1,1])f.post(x+j*(w*.5+.051),a,top,.101,d+.172,trim,d)
  f.string(x-w*.5-.133,x+w*.5+.133,a-.096,a,d+.196,trim,d)
  if(f.coarse)return
  const bars=w>1.3?4:2
  for(let j=1;j<bars;j++)f.post(x+w*(j/bars-.5),a,top,.041,d+.094,steel,z)
  for(let j=0;j<3;j++){
    const y=top-(top-a)*j/3
    f.string(x-w*.5,x+w*.5,y-.021,y+.022,d+.079,steel,d+.038)
  }
}
function roundel(f,x,y,z,r,star=false){
  if(f.far)return
  const n=f.coarse?12:24
  const p=(i,a)=>[x+r*a*Math.sin(2*Math.PI*i/n),y+r*a*Math.cos(2*Math.PI*i/n)]
  for(let i=0;i<n;i++){
    f.stone(star?rose:steel,[[x,y],p(i+1,1),p(i,1)],z+.026)
    for(const [s,t,col,d] of [[1,1.101,stone,.067],[1.1,1.29,trim,.128]]){
      f.stone(col,[p(i,s),p(i+1,s),p(i+1,t),p(i,t)],z+d)
    }
  }
  if(star)for(let i=0;i<2;i++)f.rod([0,2,4,6].map(q=>p((i+q)*n/6,.962)),.034,z+.069,came)
}
function gable(f,width,L,H,base,t,d,colour=lime){
  const w=width*.5
  f.stone(colour,[[-w,base],[w,base],[0,t]],d)
  f.face(roof,[-w,base,d],[0,t,d],[0,t,d-L],[-w,base,d-L],27)
  f.face(roof,[0,t,d],[w,base,d],[w,base,d-L],[0,t,d-L],27)
  f.string(-w-.083,w+.083,H-.124,H+.063,d+.248,trim,d-.124,true)
  const edge=[[-w,base],[0,t],[w,base]]
  f.rod(edge,.183,d+.128,trim)
  if(f.far)return
  f.line([0,t,d+.105],[0,t,d-L],.151,stone)
  for(let s of [-1,1])f.line([0,t,d],[s*w,base,d],.262,trim,.215)
  f.rod(edge.map(([x,y])=>[x*.928,y-.241]),.094,d+.129,cut)
  f.string(-w,w,H-.341,H-.189,d+.146,cut,d)
  dentils(f,-w,w,H-.469,d+.168,.377)
  crest(f,0,t-.033,d+.066,.412,.458)
}

function hall(b){
  const f=bay(b,-47.372,centre,-front)
  const w=6.852,t=53.054,top=57.835
  f.box(0,37.3,-8.659,2*w,t-37.3,17.318,lime)
  gable(f,w*2+.125,17.32,53.284,t,top,.027)
  for(let s of [-1,1]){
    f.post(s*(w-.373),43.731,53.374,.827,.208,trim)
    turret(f,s*(w-.366),53.182,-.205,2.341,.778)
    roundel(f,s*4.922,50.52,.043,.555)
    roundArch(f,s*4.922,50.936,3.004,1.377,.178,.138,.15,trim)
    if(!f.far)f.post(s*3.429,45.961,50.941,.219,.168,trim)
  }
  // The paired high glazing is on three sides of a projecting sanctuary.
  const east=bay(b,-43.765,centre,-front)
  east.box(0,41.392,-1.823,6.089,11.921,3.646,lime)
  gable(east,6.113,3.61,53.521,53.227,55.348,.031)
  for(let s of [-1,1]){
    east.post(s*2.611,44.471,53.779,.765,.316,plaster)
    turret(east,s*2.612,53.261,-.164,2.134,.751)
    lancet(east,s*.661,47.608,53.282,1.027,.043,7)
    const g=s>0?bay(b,-43.765,centre-3.052,Math.PI):bay(b,-47.372,centre+3.052)
    lancet(g,1.397,48.112,51.968,.731,.047,11)
    lancet(g,2.305,48.112,51.968,.731,.047,11)
    roundArch(g,1.851,51.25,2.296,.995,.229,.118,.2,plaster)
    if(!f.far){
      g.string(0,3.606,47.096,47.315,.211,trim)
      g.string(-.044,3.65,53.165,53.361,.156,white)
      dentils(g,0,3.61,52.953,.109,.326)
    }
  }
  roundArch(east,0,52.429,3.17,1.356,.23,.153,.203,trim)
  east.string(-3.156,3.161,47.094,47.321,.349,trim,-.011,true)
  east.string(-1.203,1.203,47.426,47.571,.251,stone)
  // Exposed south wall over the old hall basement. Four pairs of sashes
  // recur vertically and sit well back between shallow rendered pilasters.
  const south=bay(b,-64.694,centre+w)
  south.string(.014,17.394,52.887,53.276,.207,trim)
  south.string(.014,17.394,47.321,47.522,.132,trim)
  for(let i=0;i<4;i++){
    const x=4.408+i*3.522
    for(let s of [-1,1]){
      lancet(south,x+s*.622,48.312,51.493,.871,0,31+i)
      sash(south,x+s*.622,.877,44.37,46.838,.013,{colour:cut,hood:false})
    }
    if(!f.coarse)south.post(x+1.736,43.048,53.005,.278,.098,plaster)
  }
  const back=bay(b,-64.708,centre,front)
  back.stone(plaster,[[-w,53.027],[w,53.027],[0,top]],.017)
  back.rod([[-w,t],[0,top],[w,t]],.205,.158,white)
  back.string(-w,w,52.671,52.953,.338,trim)
  lancet(back,0,53.104,55.373,.731,.016,22)
  roundArch(back,0,48.262,3.991,2.074,.363,.187,.287,trim)
  roundel(back,0,48.928,.084,.852,true)
  for(let s of [-1,1]){
    turret(back,s*(w-.427),52.776,-.171,2.715,.854)
    back.post(s*(w-.427),40.217,52.674,.873,.25,trim)
    if(!f.far){
      for(let i=0;i<3;i++){
        const a=i*.223
        back.post(s*(1.564+a),42.331,48.263,.115,.489-a*.334,white)
        roundArch(back,0,48.258,3.06+2*a,1.611+a,.481-.334*a,.123,.242,trim)
      }
      roundel(back,s*4.337,50.723,.064,.455)
    }
  }
  timberDoor(back,0,1.966,42.071,4.737,.065,steel)
  back.string(-w,w,41.71,42.072,.155,stone)
  if(!back.far){
    for(const side of [-1,1]){
      const x=4.373*side
      back.post(x,42.108,46.167,2.173,.041,plaster)
      roundArch(back,x,46.109,2.18,1.057,.144,.096,.106,trim)
      back.string(x-1.141,x+1.141,46.082,46.163,.211,white)
    }
  }
}
function schoolroom(b){
  const f=bay(b,-41.129,-150.433,-front)
  f.box(5.624,40.012,-3.054,13.113,7.084,6.108,lime)
  f.box(4.764,39.047,-10.395,3.463,8.182,8.514,lime,roof)
  f.box(9.164,52.07,-10.365,6.184,.361,8.68,trim,roof)
  f.box(9.138,38.412,-10.428,6.011,13.678,8.479,lime)
  f.box(6.774,37.903,-19.609,7.315,15.204,7.985,lime,roof)
  const g=bay(b,-47.248,-159.587,-front)
  for(let j=0;j<2;j++){
    const x=-.223+j*1.142
    lancet(g,x,48.443,51.334,.961,.012,12)
  }
  roundArch(g,.349,50.487,2.649,1.249,.239,.173,.225,trim)
  turret(g,2.59,52.286,-.46,1.177,.623)
  g.string(-2.94,3.043,52.143,52.407,.176,plaster,-.219,true)
  g.string(-2.94,3.031,51.924,52.018,.121,trim,-.083)
  for(let x of [-2.728,2.724])g.post(x,47.041,52.299,.414,.176,plaster,-.111)
  dentils(g,-2.863,2.736,51.843,.153,.298)
  const h=bay(b,-47.21,-162.64,Math.PI)
  for(let i=0;i<3;i++)lancet(h,1.687+i*2.514,48.393,51.227,1.348,.032,9+i)
  h.string(0,8.949,52.273,52.41,.187,trim)
  h.string(-6.098,8.964,46.819,47.156,.253,trim)
  if(!f.far){
    for(let i=0;i<4;i++){
      lancet(f,1.044+i*2.708,44.314,46.19,1.782,.061,31+i,.22)
      f.post(-.289+i*2.713,43.454,47.204,.324,.19,plaster)
    }
    f.string(-.932,12.312,46.882,47.131,.17,trim)
    f.string(-.93,12.312,43.157,43.732,.132,stone)
    f.post(11.689,43.379,47.299,.422,.137,trim)
    ironFence(f,-.986,11.922,43.973,1.152,.368)
    for(let i=0;i<4;i++)lancet(h,-4.657+3.38*i,44.11,46.31,1.938,.026,17+i,.231)
    const r=bay(b,-56.336,-162.61)
    const [a,w]=returned(r,-10.117,1.608,0,-6.545)
    a.plane(stone,-w,w,36.89,42.631,0)
    a.string(-w,w,42.49,42.787,.105,plaster,-.122,true)
    if(!f.coarse)ironFence(a,-w,w,42.796,.971,0)
  }
}
function entrance(b){
  const f=bay(b,-41.132,centre,-front)
  const w=2.323
  f.box(0,46.862,-1.363,2*w,.246,2.769,plaster,roof,true)
  gable(f,3.781,2.701,46.954,46.739,48.125,.014,trim)
  for(let i of [-1,1]){
    const x=i*(w-.294)
    f.box(x,43.021,-.314,.551,3.982,.624,lime)
    f.box(x,43.591,-.314,.669,.453,.747,stone)
    f.box(x,46.23,-.314,.673,.127,.771,trim)
    if(!f.far)f.box(x,46.597,-1.502,.453,.361,2.501,plaster)
  }
  roundArch(f,0,46.207,3.553,.662,.089,.167,.541,plaster,47.097)
  if(f.far)return
  const back=bay(b,-43.758,centre,-front)
  back.insert(0,45.261,2.863,2.736,.019,steel)
  pane(back,0,2.693,44.006,46.346,.069,53)
  for(let s of [-1,0,1])back.post(s*1.351,43.968,46.389,.104,.189,steel,.013)
  for(let j=0;j<2;j++)f.box(0,42.944,-1.832-j*.193,3.804,1.053+.063*j,1.552-j*.372,stone,cut)
}
export function universityHouse(b){
  hall(b)
  schoolroom(b)
  entrance(b)
}

// The accommodation west of University House is cut into the lower
// terrace. The north aisle ends at 38.8 m, a full storey below the hall.
// Follow the measured diagonal on Bowen Ave and the stair in the slot
// between buildings, keeping the pedestrian path clear under the cornice.
const slope=Math.hypot(13.563,11.521)
export function bowenFloor(u,v){
  const x=u+75.11525,z=v+153.739583333
  const along=(-13.563*x+11.521*z)/slope,d=(-11.521*x-13.563*z)/slope
  if(Math.abs(along)<.938&&d>0&&d<1.22)return 38.537-.144*Math.floor(d/.305)
  return null
}
export const stair={toe:-155.291,last:-150.453,grade:38.843,top:42.071,n:19}
export function lowerHall(b){
  const f=bay(b)
  const plan=[[-83.052,-140.253],[-68.02,-140.24],[-67.947,-157.004],
    [-69.464,-158.54],[-83.027,-147.019]]
  const eave=42.705
  const hip=[[-79.514,-142.241],[-69.331,-142.207],[-69.498,-149.912],
    [-70.894,-150.104],[-79.559,-145.688]]
  for(let i=0;i<5;i++){
    const j=(i+1)%5,a=plan[i],c=plan[j],x=hip[i],z=hip[j]
    const [g,w]=returned(f,...a,...c)
    g.plane(0xc2bca9,-w,w,35.616,eave,0)
    g.string(-w-.081,w+.043,eave-.168,eave+.066,.128,creamStone)
    const roofPt=([x,z],h)=>[x,h,z]
    f.face(leadRoof,roofPt(a,eave),roofPt(c,eave),roofPt(z,44.19),roofPt(x,44.19),27)
    if(!f.far){
      g.string(-w,w,38.392,38.537,.092,stone)
      g.string(-w,w,41.789,41.858,.093,creamStone)
      const n=Math.round(2*w/2.794)
      for(let k=0;k<n;k++){
        const u=-w+2*w*(k+.5)/n
        if(i===3&&k===2){
          timberDoor(g,u,1.447,38.537,3.022,.016,steel)
          for(let j=0;j<4;j++){
            const y=38.537-j*.144
            g.box(u,37.31,(j+.5)*.305,1.877,y-37.31,.313,stone,creamStone)
          }
          g.string(u-1.036,u+1.036,41.584,41.716,.297,trim,-.017,true)
        }
        else sash(g,u,1.168,39.62,41.788,.031,{colour:trim,hood:false,bars:1})
      }
      f.line(roofPt(a,eave),roofPt(x,44.19),.079,leadRoof)
      f.line(roofPt(x,44.19),roofPt(z,44.19),.127,leadRoof)
    }
    if(i>0&&i<4)f.face(leadRoof,roofPt(hip[0],44.19),roofPt(x,44.19),roofPt(z,44.19),null,27)
  }
  const {toe,last,grade,top,n}=stair
  const rise=(top-grade)/n,tread=(last-toe)/n
  f.box(-66.297,37.16,(last-141.183)*.5,3.219,top-37.16,-141.183-last,stone,plaster)
  if(f.far)return
  for(let j=0;j<n;j++){
    const h=grade+(j+1)*rise,d=toe+(j+.5)*tread
    f.box(-66.285,37.58,d,2.647,h-37.58,tread+.017,stone,creamStone)
    if(!f.coarse)f.box(-66.285,h-.041,d-tread*.5,2.646,.043,.048,trim)
  }
  for(const x of [-67.695,-64.882]){
    const a=grade+.824,t=top+.941
    f.face(plaster,[x,37.87,toe],[x,37.87,last],[x,t,last],[x,a,toe])
    f.face(plaster,[x,37.87,last],[x,37.87,toe],[x,a,toe],[x,t,last])
    f.line([x,a,toe],[x,t,last],.199,creamStone,.166)
    f.line([x,a+.094,toe],[x,t+.094,last],.047,steel)
    for(let i=0;i<=4;i++){
      const d=toe+(last-toe)*i/4,y=a+(t-a)*i/4
      f.line([x,y-.219,d],[x,y+.179,d],.052,steel)
    }
  }
  f.box(-66.916,42.066,-143.714,.901,1.489,3.301,stone,trim)
}
const creamStone=0xd7d1c1,leadRoof=0x81807b
