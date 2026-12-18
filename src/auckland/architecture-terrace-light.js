// Powder-coated sliding and awning joinery for attached dwellings.
// Use the same room coordinate packing as the detached house shader.
// One room spans the complete window, including its opening sash.
import {shade} from '../mesh.js'
import {bead,lining} from './architecture-panelling.js'
import {recess} from './architecture-recess.js'
import {roomCoordinates} from './architecture-rooms.js'
import {finishedFace,oak} from './architecture-joinery-finish.js'

const rubber=0x242726,silver=0x9a9ea0
const panes=[0x546367,0x546368,0x50616b,0x4e5960,0x586164]

export function plate(b,l,r,a,c,z,tone,shadow=.813,id='paint'){
  if(r<=l||c<=a)return
  b.face(id,tone,[l,a,z],[r,a,z],[r,c,z],[l,c,z],[0,0,1,0,1,1,0,1],
    [shadow,shadow,.972,.972])
}

export function frame(b,p,f,width,depth,lip,tone){
  const {a,c,l,r}=f
  const x=(l+r)*.5,y=(a+c)*.5
  const drive=f.kind==='garage'
  recess(b,p.receiver,x,y,r-l+width,c-a+width,.134,.517)
  if(b.level){
    plate(b,l-width,r+width,a-width,c+width,lip,tone)
    return
  }
  if(depth<lip-.002){
    lining(b,l,r,a,c,depth-.013,lip,p.brick?p.body:shade(tone,.818),
      p.brick?'homeBrick':'paint',tone,p,drive)
  }
  // Four separate bars rather than a whole sheet across an actual cut.
  for(const [x,u] of [[l-width,l],[r,r+width]])
    plate(b,x,u,a,c,lip,tone)
  for(const [y,v] of drive?[[c,c+width]]:[[a-width,a],[c,c+width]])
    plate(b,l-width,r+width,y,v,lip,tone)
}

export function glass(b,p,f,l,r,a,c,z,index=0){
  const start=b.batches.get('housePane')?.u.length??0
  const tone=panes[(p.salt+index+f.storey*11)%panes.length]
  plate(b,l,r,a,c,z,tone,.843,'housePane')
  roomCoordinates(b,start,p,{x:(l+r)*.5,y:(a+c)*.5,
    obscure:f.narrow||f.kind==='door',sliding:f.slide||f.guard})
}

function louvres(b,p,f){
  const {l,r,a,c,shade:side}=f
  const x=side>0?r+.368:l-.368,w=.349
  const left=x-.5*w,right=x+.5*w
  const front=.117
  recess(b,p.receiver,x,(a+c)*.5,w+.03,c-a,.074,.472)
  plate(b,left,right,a,c,.048,shade(p.frame,.35))
  const n=Math.max(4,Math.round((c-a)/.122)),pitch=(c-a-.068)/n
  if(b.level){
    for(let i=0;i<n;i++){
      const low=a+.034+i*pitch
      plate(b,left,right,low,low+.042,.076,p.frame)
    }
    return
  }
  for(let i=0;i<n;i++){
    const low=a+.034+i*pitch
    const high=low+.684*pitch
    b.face('paint',p.frame,[left,low,front],[right,low,front],[right,high,.061],[left,high,.061],
      null,[1,1,.489,.489])
  }
  for(const t of [left,right])bead(b,t-.019,t+.019,a,c,.023,front+.016,p.frame)
  for(const h of [a,c])bead(b,left-.024,right+.024,h-.022,h+.022,.023,front+.016,p.frame)
}

function guard(b,p,f){
  const {l,r,a}=f
  const z=Math.min(p.clearance-.022,.227)
  if(z<.151)return
  const cap=a+1.021
  const metal=shade(p.frame,.787)
  const width=r-l+.116
  if(p.timber||b.level){
    plate(b,l-.042,r+.042,a+.152,cap-.03,z,0xa6b9b5,.89,'balustrade')
  }else{
    const n=Math.ceil(width/.124)
    for(let i=1;i<n;i++){
      const x=l-.058+width*i/n
      b.box(x,a+.577,z,.021,.911,.023,metal)
    }
  }
  b.box((l+r)*.5,cap,z,width+.054,.049,.051,metal)
  b.box((l+r)*.5,a+.117,z,width+.021,.052,.046,metal)
  if(b.level)return
  for(const x of [l-.065,r+.065]){
    b.box(x,a+.565,z,.051,.984,.044,metal)
    for(const y of [cap,a+.117])b.box(x,y,z*.5,.048,.046,z,metal)
  }
}

function liner(b,p,f){
  const {l,r,a,c}=f
  const z=Math.min(.226,f.storey?p.clearance-.028:p.limit-.016)
  if(z<.126)return
  const stop=p.cedar
  const lo=a-.106,top=c+.106
  lining(b,l-.068,r+.068,a-.059,c+.063,.013,z,shade(stop,.798))
  for(const [x,u]of [[l-.129,l-.066],[r+.066,r+.129]]){
    finishedFace(b,x,u,lo,top,z,stop,oak,p.salt,f.x,lo)
    const side=x<l?x:u
    const ends=side<l?[0,z]:[z,0]
    b.face('paint',shade(stop,.822),[side,lo,ends[0]],[side,lo,ends[1]],
      [side,top,ends[1]],[side,top,ends[0]])
  }
  for(const [y,k]of [[lo,a-.058],[c+.062,top]])
    bead(b,l-.064,r+.064,y,k,0,z,stop)
}

export function terraceLight(b,p,f){
  const {a,c,l,r}=f
  const w=r-l,h=c-a
  const big=f.slide||f.guard
  // Garden doors and side passages can open onto a tight return. Fit
  // the sash within the cut and keep the sill entirely behind 50 mm.
  const flush=!p.front&&!f.storey
  const z=b.level?flush?.032:.078:p.cut?-.089:flush?.017:.062
  const edge=b.level?flush?.023:.059:flush?.039:.104
  const trim=p.frame,s=shade(trim,.66)
  const thin=f.narrow?.037:.049
  frame(b,p,f,thin,z,edge,trim)
  plate(b,l,r,a,c,z,rubber)
  glass(b,p,f,l+.027,r-.027,a+.025,c-.025,z+.004)
  const leaves=f.french?4:big&&w>2.584?3:w>1.09?2:1
  const span=w/leaves
  const out=b.level?flush?.037:.094:flush?Math.min(z+.026,.039):z+.031
  const key=(p.salt+f.storey*3+Math.round(w*7))%11
  if(!b.level){
    const lower=a-.037
    // Projecting folding and the sill's drip line sit proud of the
    // metal frame. The opening can be deep behind the wall surface.
    bead(b,l-.069,r+.069,lower-.021,lower+.018,.019,flush?.049:.153,trim)
    plate(b,l-.058,r+.058,lower-.032,lower-.018,flush?.043:.137,s)
    for(const y of [a+.009,c-.049])plate(b,l,r,y,y+.039,z+.021,s)
    for(const u of [l+.011,r-.04])plate(b,u,u+.029,a,c,z+.02,s)
    if(f.timber)liner(b,p,f)
    if(p.brick){
      const y=c+.071
      b.face('homeBrick',p.body,[l-.068,y,.019],[r+.068,y,.019],
        [r+.068,y+.098,.019],[l-.068,y+.098,.019],
        [0,l+32,.0,r+32,.098,r+32,.098,l+32])
    }
  }
  for(let i=1;i<leaves;i++){
    const u=l+span*i
    if(b.level)plate(b,u-.028,u+.028,a,c,out,trim)
    else{
      bead(b,u-.022,u+.022,a,c,z+.005,out+(flush?.009:.021),trim)
      plate(b,u-.034,u-.022,a,c,out+.006,s)
    }
  }
  if(!big&&!p.bank&&(key===3||key===9||f.narrow&&key<4)&&h>.912){
    const y=c-Math.min(.383,h*.327)
    plate(b,l,r,y-.022,y+.022,out+.01,trim)
  }
  if(!b.level&&!f.narrow&&(!flush||p.cut)){
    const right=key%2===0
    const x=right?r-span:l
    if(!big&&key<7){
      const side=right?x+span-.047:x+.047
      plate(b,side-.016,side+.016,a+.02,c-.023,out-.004,trim)
      plate(b,x+.017,x+span-.017,a+.06,a+.097,out,trim)
      b.box(x+.5*span,a+.091,out+.026,.114,.021,.041,silver,'metal')
    }else if(f.french){
      const middle=(l+r)*.5
      for(const s of [-1,1]){
        b.box(middle+.034*s,a+.977,out+.029,.038,.149,.029,trim)
        b.box(middle+.073*s,a+1.007,out+.056,.114,.022,.027,silver,'metal')
      }
      bead(b,l-.01,r+.01,a+.023,a+.106,z+.003,out+.024,trim)
    }else if(big){
      const u=right?x-.044:x+span+.044
      b.box(u,a+.941,out+.031,.025,.248,.053,trim)
    }
  }
  if(f.shade)louvres(b,p,f)
  if(f.guard)guard(b,p,f)
}
