// Landside facilities at the western sail. The black kiosk is built
// in three modules of differing length. The light-coloured roof beside
// it is an open walkway with three clear bays, not an enclosed shop.
// Ref. David St George's view across Te Wānanga for Isthmus.
import {frame} from './architecture-frame.js'
import {elevation} from './architecture-elevation.js'

const charcoal=0x24272c,trim=0x373b40,steel=0x7a8184,lead=0x44484e
const ivory=0xe0e0da,zinc=0xbcbdb9,ink=0x323735

function booth(b){
  const site=[1502.2,-1531.6,-.245]
  const f=frame(b,site,2.957)
  const parts=[[0,2.827,.053,11.764],[2.827,5.72,.073,10.341],[5.72,8.943,.366,8.437]]
  for(const [l,r,t,d] of parts){
    const x=(l+r)*.5,z=(d+t)*.5,w=r-l
    f.box(x,-.407,z,w,3.538,d-t,charcoal)
    f.box(x,3.131,z,w+.013,.181,d-t+.116,trim,lead)
    f.box(x,3.314,z,w-.082,.044,d-t-.185,0x484c52)
    if(f.far)continue
    for(const u of [l+.044,r-.044])f.box(u,3.295,z,.063,.109,d-t+.115,0x535860)
    if(b.level===0){
      for(let j=1;j<4;j++)f.box(l+j*w*.25,3.355,z,.026,.035,d-t-.185,steel)
      for(let j=1;j<5;j++)f.box(x,3.353,t+(d-t)*j/5,w-.068,.023,.033,0x393d42)
    }
  }
  f.box(4.379,-.346,-.421,6.682,3.463,1.74,0x303137)
  f.box(4.379,3.12,-.421,6.739,.162,1.779,lead)
  if(f.far)return
  for(const u of [1,7.486]){
    f.box(u,3.33,.883,.427,.265,.662,0x555853)
    f.box(u,3.59,.883,.494,.074,.706,ivory)
  }
  b.at(site[0],2.957,site[1],-site[2],()=>{
    // Seaward and city-facing signs are above eye level, set flush
    // with the actual stepped wall, rather than floating over the roof.
    const logo=(x,z,r,w)=>{
      b.at(x,0,z,r,()=>{
        b.box(0,2.852,.014,w,.549,.048,charcoal)
        b.label('Fullers360  |  TOURISM INFO',0,2.857,.042,w-.106,.508,0xf5f5f3,charcoal,'shop')
      })
    }
    logo(0,5.951,-Math.PI/2,7.58)
    logo(4.38,-1.296,Math.PI,6.574)
    if(b.level<2)for(const [l,r,,d] of parts){
      const u=(l+r)*.5,w=r-l
      b.at(u,0,d,0,()=>{
        elevation(b,-w*.456,.147,w*.456,2.542,.023,16,9+Math.floor(l),0x3c5059,1,2)
        for(const i of [-1,0,1])b.box(i*w*.458,1.352,.053,.047,2.496,.072,trim)
        b.box(0,2.509,.038,w,.104,.082,charcoal)
        b.box(0,.123,.047,w,.181,.126,trim)
        if(b.level)return
        b.box(0,1.042,.079,w-.324,.055,.039,0xb3b3aa)
        for(const i of [-1,1])b.box(i*.109,1.009,.128,.031,.54,.039,zinc)
      })
    }
    if(b.level<2){
      b.at(8.947,0,4.339,Math.PI/2,()=>{
        elevation(b,-3.719,.663,3.719,2.471,.019,16,17,0x405361,1,5)
        b.box(0,.678,.108,7.627,.095,.316,0xa9a196)
        for(let i=-2;i<=2;i++)b.box(i*1.489,1.537,.062,.041,2.019,.084,lead)
        b.label('Fullers360',0,2.85,.049,3.42,.4,0xf5f5f3,charcoal,'shop')
      })
      for(let j=1;j<11;j++)b.box(-.013,1.179,.032+j*1.056,.033,2.559,.027,0x15191d)
      b.box(-.023,.021,5.984,.074,.234,11.66,0x1d2021)
    }
  })
}

function shade(b){
  const site=[1517.87,-1522.999,.013]
  const f=frame(b,site,3.02)
  const y=2.886,w=4.966,l=-10.215,r=10.176
  // Alternating translucent strips in a lightweight aluminium frame.
  for(let i=0;i<5;i++){
    const a=l+(r-l)*i/5,c=l+(r-l)*(i+1)/5
    const at=(u,z)=>[u,y+.35*(1-Math.abs(u)/w),z]
    for(const s of [-1,1]){
      const p=[at(s*w,a),at(s*w,c),at(0,c),at(0,a)]
      if(!f.far&&i%2===0){
        const [x,z,r]=site
        b.at(x,3.02,z,-r,()=>{
          b.face('screenGlass',zinc,...p)
          for(let j=1;j<5;j++)b.line(...at(s*w*j/5,a),...at(s*w*j/5,c),.052,.036,zinc)
        })
      }else{
        f.face(i%2?0xece9dc:0x829099,...p)
        if(!f.far)f.face(i%2?0xd8d8cf:0x85888a,...p.reverse().map(([u,h,d])=>[u,h-.069,d]))
      }
      f.line(at(s*w,a),at(s*w,c),.161,ivory,.158)
      f.line(at(0,a),at(s*w,a),.098,ivory)
      if(i===4)f.line(at(0,c),at(s*w,c),.121,ivory)
    }
  }
  f.line([0,y+.35,l],[0,y+.35,r],.126,ivory)
  const [x,z,a]=site
  for(const side of [-1,1]){
    for(let j=0;j<=5;j++){
      const t=l+.26+(r-l-.52)*j/5,u=side*4.666
      f.line([u,-.448,t],[u,y,t],.102,ivory)
      if(f.far)continue
      const px=x+u*Math.cos(a)-t*Math.sin(a),pz=z+u*Math.sin(a)+t*Math.cos(a)
      b.hit(px,pz,.125,.125)
      f.box(u,-.089,t,.147,.296,.143,steel)
      f.line([u,y-.762,t],[u-side*.682,y-.025,t],.069,zinc)
      if(!b.level)f.box(u,.953,t,.116,.069,.116,0xdaad46)
    }
  }
}
function wharfStore(b){
  const f=frame(b,[1500.047,-1572.573,-.249],2.931)
  f.box(0,-.356,0,4.92,3.13,5.493,0xb2b2a6)
  for(const s of [-1,1]){
    const x=s*2.574
    f.face(ivory,[x,2.86,2.928],[0,3.276,2.928],[0,3.276,-2.938],[x,2.86,-2.938])
    f.line([x,2.792,2.928],[x,2.792,-2.928],.172,ivory,.123)
    f.face(zinc,[-2.574,2.716,2.914*s],[2.574,2.716,2.914*s],[0,3.263,2.914*s])
    if(f.far)continue
    f.box(s*1.012,.003,2.763,1.97,2.413,.091,0x7d878a)
    f.box(s*2.437,-.274,2.767,.103,3.027,.122,ivory)
    f.box(s*2.47,1.382,0,.063,1.01,3.732,ink)
    for(let j=-2;j<=2;j++)f.box(s*2.517,1.406,j*.736,.041,.929,.035,zinc)
    if(!b.level){
      f.box(s*.081,1.013,2.836,.029,.393,.058,steel)
      for(let i=0;i<13;i++)f.box(s*1.02,.1+i*.188,2.816,1.967,.014,.018,0x526061)
    }
  }
}

export function pierOffice(b,id){
  if(id===-1105429433)booth(b)
  else if(id===-1105429432)shade(b)
  else wharfStore(b)
}
