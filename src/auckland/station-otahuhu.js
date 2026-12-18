import {stationStrip} from './night-lamps-strips.js'
import {stations} from './station-index.js'
import {ribbon,column,owns} from './station-eastern-kit.js'
import {otaTop as h,otaSpur} from './station-eastern.js'
import {glazedLift} from './station-bridge-kit.js'
import {beacon,ticketGates,exitSign,stationLetters} from './station-entrance-details.js'
import {sign} from './station-furniture.js'

const [s]=stations.get('Otahuhu')
const inBlock=(b,u,v)=>owns(b,s,u,v)
const dark=0x1a2028,frame=0x242e3f,iron=0x3a414b
const silver=0xa9aead,pale=0xd8d9d5,grey=0x96928c
const left=70.934,right=80.124,mid=(left+right)*.5,cap=22.493
const pi=Math.PI

function truss(b){
  // The continuous glazed crossing is divided into structural bays.
  // Wide diagonal webs land on the lower chords, clear of side doors.
  const bays=[-71.344,-65.184,-59.252,-53.183,-46.296,-39.495,-32.692,
    -25.778,-21.723,-17.003,-10.411,-3.827,1.863,3.41]
  for(let j=1;j<bays.length;j++){
    const a=bays[j-1],c=bays[j],z=(a+c)*.5,w=c-a
    if(!inBlock(b,mid,z))continue
    b.box(mid,cap-.084,z,9.794,.195,w+.012,0x646c71,'metal')
    b.box(mid,cap-.227,z,9.234,.148,w+.012,0xc4c1b9,'pierFace')
    b.box(mid,cap-.477,a,9.487,.46,.335,frame,'metal')
    b.box(mid,h-.308,a,9.016,.479,.331,iron,'metal')
    b.box(mid,h-.411,z,8.574,.187,w,0x928e85,'pierFace')
    for(const d of [-1,1]){
      const x=d<0?left:right
      const door=d<0?j===8||j===12:j===9
      b.box(x,h-.218,z,.353,.733,w+.059,dark,'metal')
      b.box(x,cap-.248,z,.358,.473,w+.084,frame,'metal')
      if(!door){
        const glass=d<0?0x345664:0x435c63
        b.face('screenGlass',glass,[x,h+.138,a],[x,h+.138,c],[x,cap-.361,c],[x,cap-.361,a])
        b.face('screenGlass',0x224057,[x,h+.166,a],[x,h+.166,c],[x,h+1.879,c],[x,h+1.879,a])
        const q=x+d*.203
        const y=cap-.474
        if(j<13)b.line(q,j%2?h-.134:y,a,q,j%2?y:h-.134,c,.303,.269,frame,'metal')
        b.box(q,h+1.741,z,.105,.132,w+.117,iron,'metal')
        if(b.level<2){
          const count=Math.ceil(w/1.523)
          for(let i=0;i<count;i++){
            b.box(x+d*.083,h+2.121,a+w*i/count,.088,4.473,.085,dark,'metal')
          }
          b.box(q,h+1.609,z,.029,.043,w,silver,'metal')
        }
      }else{
        b.box(x,h+3.648,z,.361,1.884,w,frame,'metal')
        if(b.level<2){
          stationStrip(b,x,h+2.661,z,.261,.093,w,0xf9f0d9,h,true)
          const label=d>0?'Cycleway':j===8?'Buses':'Trains'
          exitSign(b,label,x-d*.21,h+3.136,z,-d*pi*.5,d,2.61)
        }
      }
      b.box(x,h+2.03,c,.282,5.046,.255,dark,'metal')
      if(b.level===2)continue
      b.box(mid+d*2.481,cap-.437,z,.201,.241,w,0xc2bfb4,'metal')
      stationStrip(b,mid+d*2.481,cap-.578,z,.113,.047,w-.421,0xf4f2e3,h,true)
      stationStrip(b,mid+d*3.541,h-.527,z,.091,.079,w,0xf8ebd3,11.383)
    }
    if(!b.level){
      // Perforated folded tray suspended behind the rectangular lights.
      for(let i=-15;i<=15;i++){
        b.box(mid+i*.277,cap-.297,z,.068,.092,w-.159,0x8f8a80,'metal')
      }
      b.box(mid,h+.012,z,.243,.017,w,0xd5b862,'paint')
      for(const i of [-1,1])b.box(mid+i*.073,h+.025,z,.022,.014,w,0xf8dd7e,'paint')
    }
  }
  ribbon(b,s,[left,3.452,h,cap-.247],[right,3.452,h,cap-.247],5)
  for(const [x,z,y] of [[78.141,-.409,11.158],[78.374,-16.291,11.41],[77.922,-25.731,11.387]]){
    if(inBlock(b,x,z))glazedLift(b,x,z,y,h,-pi*.5,{w:2.339,d:2.764,color:frame})
  }
  for(const [u,v,y] of [[72.211,2.542,11.167],[72.444,-16.041,11.327],[79.333,-22.968,11.385],
    [71.648,-50.529,11.647],[79.471,-50.507,11.643]]){
    column(b,s,u,v,y,h,{color:grey,w:.71,d:.943})
  }
  if(inBlock(b,75.441,-64.336))ticketGates(b,75.441,h,-64.336,0,5)
  if(inBlock(b,75.491,-9.024)){
    exitSign(b,'Buses',75.571,h+2.985,-9.024,0,-1,2.812)
    for(let i of [-1,1])b.box(75.571+i,cap-.817,-9.056,.047,1.64,.052,iron,'metal')
  }
}

// Walmsley Road entrance. A splayed dark return frames the glazed
// opening. The larger side wall is patterned in relief, on the solid
// half above the sheltered waiting area.
function entrance(b){
  const y=13.491,front=-80.861
  if(inBlock(b,75.676,-77.917)){
    const end=-83.102
    b.box(mid,cap-.095,-77.223,9.611,.221,11.788,dark,'metal')
    b.box(mid,cap-.256,-77.191,9.027,.151,11.641,pale,'metal')
    b.box(mid,17.309,-81.356,10.207,.173,3.856,frame,'metal')
    b.box(mid,17.223,-81.243,9.639,.051,3.584,pale,'metal')
    b.face('screenGlass',0x243745,[left,17.253,front],[right,17.253,front],
      [right,cap-.179,end],[left,cap-.179,end])
    for(const x of [left,right]){
      b.box(x,(y+cap)*.5-.13,-76.052,.199,cap-y+.26,9.541,iron,'metal')
      b.line(x,17.306,front,x,cap,end,.544,.389,frame,'metal')
      b.face('metal',frame,[x,17.302,front],[x,cap,front],[x,cap,end])
    }
    for(const [x,v] of [[left,72.076],[78.557,right]]){
      ribbon(b,s,[x,front,y,17.314],[v,front,y,17.314],2,{glass:0x668084})
    }
    stationLetters(b,'Ōtāhuhu Station',75.534,17.879,front-.541,pi,8.584,1.009)
    for(const i of [-1,1]){
      b.box(mid+3.239*i,15.479,front-.101,.13,3.673,.141,dark,'metal')
      stationStrip(b,mid+2.233*i,17.167,-82.247,3.071,.037,.102,0xffefd7,12.114)
    }
    if(!b.level)for(let i=0;i<=8;i++){
      const x=left+(right-left)*i/8
      b.line(x,17.408,front-.02,x,cap-.179,end-.042,.062,.055,dark,'metal')
    }
    if(!b.level)for(let z=-81.911;z< -72;z+=2.067)b.box(mid,cap-.477,z,9.243,.132,.091,iron,'metal')
  }
  for(const [l,r,a,c] of [[67.412,71.047,-77.847,-53.215],[80.114,88.317,-75.391,-56.784]]){
    const u=(l+r)*.5,z=(a+c)*.5,w=r-l,d=c-a
    if(!inBlock(b,u,z))continue
    const outer=u<mid?l:r,dir=u<mid?-1:1
    const top=u<mid?cap:21.729
    b.box(u,(top+h)*.5,z,w,top-h,d,0x2a374a,'metal')
    b.box(u,top+.019,z,w+.386,.207,d+.279,dark,'metal')
    b.box(u,15.039,z,w-.252,4.971,d-.417,0x203342,'metal')
    b.box(u,16.912,z,w+.728,.203,d+.889,frame,'metal')
    ribbon(b,s,[outer,a,12.089,16.851],[outer,c,12.089,16.851],Math.ceil(d/1.965))
    ribbon(b,s,[l,a,12.086,16.851],[r,a,12.086,16.851],Math.ceil(w/1.969))
    b.box(u,17.142,z,w,.517,d,0x595853,'pierFace')
    b.at(outer+dir*.079,h,z,dir*pi*.5,()=>{
      b.box(0,(top-h)*.5,0,d,top-h,.105,dir<0?0xb3afa6:frame,'pierFace')
      if(dir<0)stationLetters(b,'Ōtāhuhu Station',-4.932,3.847,.073,0,12.217,1.182)
      if(b.level===2)return
      const n=Math.ceil(d/2.315),pitch=d/n
      for(let j=0;j<=n;j++){
        const x=j*pitch-d*.5
        b.box(x,(top-h)*.5,.067,.04,top-h,.052,0x706f6a,'metal')
        if(!b.level&&j<n&&dir<0){
          const colour=0x6b6a64
          for(const o of [0,.237]){
            b.line(x,.597+o,.094,x+pitch*.474,1.951+o,.094,.059,.049,colour,'metal')
            b.line(x+pitch*.474,1.951+o,.094,x+pitch,.597+o,.094,.059,.049,colour,'metal')
          }
        }
      }
    })
  }
  if(inBlock(b,70.46,-82.218))beacon(b,69.816,13.509,-82.138,pi)
}

function stairs(b){
  for(const [l,v,y,w,a,t] of [
    [57.064,-1.016,11.148,5.861,43.581,-1.011],
    [58.361,-23.614,11.462,3.622,47.998,-23.533]
  ]){
    const r=71.11
    const hi=3.539
    const count=6
    for(let j=0;j<count;j++){
      const c=l+(r-l)*j/count,d=l+(r-l)*(j+1)/count
      if(!inBlock(b,(c+d)*.5,v))continue
      const m=y+(h-y)*j/count,n=y+(h-y)*(j+1)/count
      const p=[c,m+hi,v-w*.5],q=[d,n+hi,v-w*.5]
      const f=[c,m+hi,v+w*.5],g=[d,n+hi,v+w*.5]
      b.face('pierFace',silver,p,f,g,q)
      b.face('paint',0xd6d3ca,[c,m+hi-.108,p[2]],[d,n+hi-.108,p[2]],[d,n+hi-.108,g[2]],[c,m+hi-.108,g[2]])
      b.line(...p,...f,.177,.169,frame,'metal')
      for(const z of [p[2],f[2]]){
        b.line(c,m+hi,z,d,n+hi,z,.363,.176,frame,'metal')
      }
      if(b.level<2)b.line(c,m+hi-.171,v,d,n+hi-.171,v,.044,.129,0xfff5e3,'stationLight')
    }
    for(const d of [-1,1]){
      const side=v+d*w*.5
      ribbon(b,s,[l,side,y,y+hi],[r,side,h,h+hi],count,{glass:0x567580,sill:.177,postWidth:.151})
    }
    const x=(a+l)*.5
    if(inBlock(b,x,t)){
      b.box(x,y+hi,t,l-a,.226,w+.322,0xd0d0ca,'metal')
      if(!b.level)for(let k=1;k<w/.139;k++)b.box(x,y+hi-.117,t-w*.5+k*.139,l-a,.048,.046,grey,'metal')
      for(const d of [-1,1]){
        b.box(x,y+hi-.05,t+w*.5*d,l-a,.271,.199,frame,'metal')
        for(const u of [a<47?a:a+2.232,x,l])b.box(u,y+hi*.5,t+w*.5*d,.174,hi,.172,iron,'metal')
      }
      b.box(x,y+hi-.184,t,l-a-.527,.068,.143,0xfff9ed,'stationLight')
    }
  }
  for(const [x,z,y,top] of [[-27.256,-2.412,10.961,17.036],[-27.319,-17.303,11.013,17.049]]){
    column(b,s,x,z,y,top,{w:.562,d:.639,color:grey})
  }
}

function busBay(b,l,r,v,z,y,q,width){
  const n=Math.ceil((r-l)/6.416),step=(r-l)/n
  for(let i=0;i<n;i++){
    const x=l+(i+.5)*step,t=(i+.5)/n
    const a=v+(z-v)*t,h=y+(q-y)*t
    if(!inBlock(b,x,a))continue
    b.box(x,h+3.563,a,step+.036,.173,width+.237,silver,'metal')
    b.box(x,h+3.467,a,step+.014,.053,width+.192,pale,'metal')
    const post=x-step*.5
    for(const d of [-1,1]){
      const c=a+d*width*.5
      b.box(x,h+3.498,c,step+.026,.331,.113,frame,'metal')
      if(Math.abs(post-48)>1.973)b.box(post,h+1.331,c-d*.238,.181,4.31,.183,dark,'metal')
      else for(const o of [-2.14,2.14])b.box(post+o,h+1.331,c-d*.238,.181,4.31,.183,dark,'metal')
      if(b.level===2)continue
      b.box(x,h+3.431,c-d*.714,step-.492,.064,.096,0xffead5,'stationLight')
      if(Math.abs(post-48)>1.973)b.box(post,h+.492,c-d*.238,.208,1.082,.204,silver,'metal')
      if(!b.level)for(let k=1;k<8;k++)b.box(x,h+3.424,c-d*(.074+k*.24),step-.113,.056,.043,grey,'metal')
    }
    if(b.level<2){
      b.box(x-step*.499,h+3.327,a,.185,.319,width-.142,iron,'metal')
      if(i%3===1){
        b.box(x,h+.448,a,2.658,.131,.748,0xadb1b1,'metal')
        for(const d of [-1,1])b.box(x+d*.921,h+.147,a,.167,.636,.513,iron,'metal')
        if(!b.level)for(let j=0;j<6;j++)b.box(x,h+.523,a-.314+j*.126,2.671,.046,.109,0x9f6d45)
      }
      if(i%4===3)for(const d of [-1,1])b.at(x,h+2.782,a,d*pi*.5,()=>{
        b.box(0,0,0,2.141,.391,.063,dark)
        sign(b,'name','Buses',0,0,0,.038,2.11,.361)
      })
    }
  }
}

function accessRamp(b){
  // The ramp is supported over the yard only at verified gaps between
  // tracks. Vierendeel side frames clear the wires between the spans.
  for(let i=1;i<otaSpur.length;i++){
    const [l,v,y]=otaSpur[i-1],[r,z,k]=otaSpur[i]
    if(!inBlock(b,(l+r)*.5,(v+z)*.5))continue
    const u=r-l,w=z-v,length=Math.hypot(u,w)
    for(const d of [-1,1]){
      const a=-d*w/length*1.596,c=d*u/length*1.596
      const at=(t,h)=>[l+u*t+a,y+(k-y)*t+h,v+w*t+c]
      b.line(...at(0,-.229),...at(1,-.229),.392,.188,dark,'metal')
      if(i>5)continue
      b.line(...at(0,2.216),...at(1,2.216),.123,.148,iron,'metal')
      b.face('stationMesh',0x7a8587,at(0,1.093),at(1,1.093),at(1,2.216),at(0,2.216),
        [0,0,length,0,length,1.123,0,1.123])
      const n=Math.ceil(length/3.692)
      if(b.level<2)for(let j=0;j<n;j++){
        b.line(...at(j/n,-.233),...at(j/n,2.224),.127,.128,iron,'metal')
        if(!b.level)b.line(...at(j/n,1.433),...at((j+1)/n,1.433),.093,.076,silver,'metal')
      }
    }
  }
  for(const [x,z,y,top] of [[104.663,-18.754,11.283,17.23],[112.563,-18.247,11.184,17.215],
    [154.52,21.195,10.172,16.467],[185.626,21.31,10.036,14.241],[185.713,33.333,10.342,13.397],
    [204.587,33.759,10.447,11.857]]){
    column(b,s,x,z,y,top,{color:grey,w:.514})
  }
}

export function otahuhu(b){
  if(Math.hypot(b.cx-s.x,b.cz-s.z)>226+b.size*.711)return
  b.at(s.x,0,s.z,s.yaw,()=>{
    accessRamp(b)
    if(Math.hypot(b.cx-s.x,b.cz-s.z)>129+b.size*.711)return
    truss(b)
    stairs(b)
    entrance(b)
    busBay(b,-.79,71.036,-27.232,-27.92,11.193,11.338,4.815)
    busBay(b,8.787,71.029,-49.988,-49.893,11.744,11.633,4.237)
  })
}
