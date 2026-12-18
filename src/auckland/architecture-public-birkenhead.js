// Birkenhead Library & Civic Centre, measured Hinemoa and Rawene faces.
// https://www.archoffice.co.nz/projects/birkenhead-library
// https://www.archdaily.com/63926/birkenhead-library-and-civic-centre-archoffice
// https://commons.wikimedia.org/wiki/File:Birkenhead_Library_fa%C3%A7ade.jpg
import {shade} from '../mesh.js'
import {elevation} from './architecture-elevation.js'
import {field,sill,lobby} from './architecture-public-foyer.js'
import {readingBay} from './architecture-public-reading.js'
import {birkenhead as a} from './architecture-public-walk.js'

const birch=0x986c49,frame=0x555759,white=0xe0e1de,dark=0x4a4645
const brick=0xc7986e,glass=0x48565a,slab=0xa99f8f,roof=0x535458
const deck=a.deck-74

function paleBrick(b,l,r,y,h,z=.004){
  field(b,l,r,y,h,z,brick,b.level>1?'far':'archBrick',[.643,.643,.946,.946])
}
function ribbon(b,l,r,y,h,z,seed,bays){
  const n=bays||Math.max(1,Math.round((r-l)/1.72))
  field(b,l,r,y,h,z-.041,frame)
  elevation(b,l+.042,y+.064,r-.042,h-.064,z,1,seed,glass,1,n,.491)
  if(b.level>1)return
  for(const v of [y,h])sill(b,(l+r)*.5,v,r-l,.079,.107,white,z+.036)
  for(let i=0;i<=n;i++)sill(b,l+(r-l)*i/n,(h+y)*.5,.061,h-y,.087,white,z+.036)
}

// The outer blades fold at different heights. The stagger in the middle
// row makes the long screen ripple as it is seen from the side footpath.
function fins(b,l,r,y,h,z,seed=0,pitch=.376){
  const n=Math.round((r-l)/pitch)
  if(b.level>1){
    field(b,l,r,y,h,z+.119,shade(birch,.467))
    return
  }
  for(const v of [y+.099,h-.122])sill(b,(l+r)*.5,v,r-l,.075,.116,frame,z-.144)
  for(let i=0;i<n;i++){
    const x=l+(r-l)*(i+.5)/n
    const t=.53+.181*Math.sin(.171*i+seed)+.083*Math.sin(.355*i+seed)
    const rise=y+(h-y)*t,dx=.292*Math.sin(i*.141+seed)
    const tone=shade(birch,.702+.152*Math.sin(1.834*i))
    if(b.level){
      field(b,x-.064,x+.064,y,h,z+.114,tone)
      continue
    }
    b.line(x,y,z,x+dx,rise,z,.068,.331,tone)
    b.line(x+dx,rise,z,x,h,z,.07,.331,tone)
    for(const v of [y+.158,h-.163]){
      field(b,x-.013,x+.013,v-.012,v+.012,z+.169,dark)
    }
  }
}

function planters(b){
  if(b.level>1)return
  const top=2.292
  for(const [l,r,d,w] of a.planters){
    const u=(l+r)*.5
    b.box(u,top-.229,d,r-l+.183,.538,w+.123,dark,'plaster')
    b.box(u,top+.015,d,r-l,.044,w,0x473b2e)
    if(b.level)continue
    for(let t=l;t<r;t+=1.256){
      const width=Math.min(1.24,r-t)
      b.box(t+width*.5,top-.071,d+w*.5+.072,width,.274,.023,0x615e55,'plaster')
    }
  }
}
function portal(b,m,e,p){
  const {door:x,half,back,front}=a,l=x-half,r=x+half
  const y=deck,h=y+3.412,d=front-back
  b.box(x,y-.102,(back+front)*.5,2*half,.204,d,slab,'plaster',.644)
  b.box(x,h+.231,(back+front)*.5,2*half+.658,.462,d+.006,white,'plaster')
  for(const sign of [-1,1]){
    const u=x+sign*(half+.161)
    b.box(u,(y+h)*.5,(back+front)*.5,.322,h-y,d,white,'plaster')
    b.box(u,y+.171,front+.007,.313,.349,.031,slab)
  }
  b.at(0,0,back,0,()=>{
    lobby(b,m,e,p,l,r,y,h,true)
  })
  if(b.level)return
  for(let i=0;i<6;i++){
    const u=l+(i+.5)*(r-l)/6
    b.box(u,h-.012,-.384,.146,.021,.146,frame)
    b.box(u,h-.026,-.384,.11,.013,.112,0xffedd3,'archLantern')
  }
  // Perforated return beside the entrance and the aluminium sliding sill.
  for(const u of [r-.128,l+.128]){
    b.box(u,y+1.138,.134,.034,2.273,1.262,white,'paint',.681)
    for(let k=0;k<12;k++){
      const z=.57-(k%4)*.311
      const v=y+.227+Math.floor(k/4)*.733
      b.line(u+Math.sign(x-u)*.028,v,z-.234,u+Math.sign(x-u)*.028,v+.629,z+.19,.034,.063,birch)
    }
  }
  b.box(x,y+.014,back+.147,4.252,.027,.204,dark)
  for(let i=1;i<=8;i++){
    const u=l+(r-l)*i/9
    b.box(u,y+.003,(back+front)*.5,.016,.007,d,frame)
  }
}

function forecourt(b,m,e,p,l,r,foot){
  const left=a.door-a.half-.322,right=a.door+a.half+.322
  const head=9.743,upper=deck+3.874
  field(b,l,r,foot,deck,.014,dark,'plaster')
  portal(b,m,e,p)
  for(const [f,t] of [[l,left],[right,r]]){
    field(b,f,t,deck,deck+.185,.018,frame)
    readingBay(b,m,e,p,f,t,deck+.185,upper,frame,3)
    fins(b,f,t,deck+.046,head,.245,.753)
  }
  ribbon(b,l,r,upper,head,.031,113)
  field(b,l,r,head,p.height,0,roof)
  fins(b,left,right,upper,head,.245,.246)
  if(b.level<2){
    sill(b,0,p.height-.101,e.w+.061,.252,.537,roof,.173)
    sill(b,0,deck+.052,e.w,.102,.147,frame,.188)
  }
  planters(b)
}

function hinemoa(b,m,e,p,l,r,foot){
  // Public bay at the lower end of the sloping street. Rather than
  // following the pavement, its sill stays level with the front desk.
  const left=l+.611,right=r-5.917,centre=(left+right)*.5
  const width=right-left,y=deck,h=9.212
  paleBrick(b,l,r,foot,y)
  paleBrick(b,l,left,y,h)
  paleBrick(b,right,r,y,h)
  paleBrick(b,l,r,h,p.height)
  if(b.level<2){
    const lines=['BIRKENHEAD','LIBRARY','&','CIVIC CENTRE']
    for(let i=0;i<lines.length;i++){
      const s=lines[i],u=right+(r-right)*.524
      b.label(s,u,8.664-.587*i,.064,Math.min(4.371,s.length*.361),.482,white,brick,'vinyl')
    }
    const u=l+1.514
    ribbon(b,u-.72,u+.72,.213,.893,.063,129,2)
  }
  readingBay(b,m,e,p,left,right,y,y+2.834,white,2)
  const bridge=y+2.974
  b.box(centre,bridge-.066,-.892,width,.223,2.539,slab)
  for(const u of [left-.236,right+.236])b.box(u,(h+y)*.5,.225,.472,h-y+.114,.728,white,'plaster')
  b.box(centre,y-.144,.224,width+.958,.319,.724,white,'plaster')
  b.box(centre,h+.342,-.877,width+.958,.722,3.008,white,'plaster')
  ribbon(b,left,right,bridge,h,-2.168,392,7)
  b.box(centre,bridge+.081,-.811,width,.213,2.367,white,'plaster')
  for(const u of [left,right])b.box(u,(bridge+h)*.5,-.946,.143,h-bridge,2.641,white,'plaster')
  if(b.level>1)return
  const n=61
  for(let i=0;i<n;i++){
    const u=left+(i+.5)*width/n
    const z=.324+.296*Math.sin(9.543*i/n)
    const top=bridge+1.673+.116*Math.cos(i*.099)
    if(b.level)field(b,u-.032,u+.032,bridge+.096,top,z,birch)
    else{
      b.line(u,bridge+.122,z,u-.152,top,.221,.059,.127,shade(birch,.711+(i%7)*.031))
      if(i%7===1)b.box(u,bridge+.791,.117,.036,1.374,.094,frame)
    }
  }
  sill(b,centre,bridge+1.551,width,.075,.109,frame,.227)
  if(!b.level){
    for(let i=0;i<4;i++){
      const u=left+width*(i+.5)/4
      b.box(u,h-.021,-.655,.168,.043,.168,frame)
      b.box(u,h-.05,-.655,.109,.024,.111,0xffeed2,'archLantern')
    }
  }
}

export function birkenheadWall(b,m,e,p,i,foot,grade){
  const w=e.w,r=w*.5,l=-r,y=grade(0)
  if(i===2)return forecourt(b,m,e,p,l,r,foot)
  if(i===7)return hinemoa(b,m,e,p,l,r,foot)
  paleBrick(b,l,r,foot,p.height)
  if(i===6){
    ribbon(b,l+.246,r-.227,deck+.146,5.81,.064,31)
    ribbon(b,l+.246,r-.227,6.056,9.771,.064,56)
    fins(b,l+.071,r-.061,deck+.074,9.84,.282,1.838)
    for(let u=l+.94;u<r-3.17;u+=5.602){
      ribbon(b,u,u+2.412,y+.433,.727,.055,14,2)
    }
  }else if(i===5){
    ribbon(b,l+1.217,r-1.731,deck+.143,5.729,.074,81)
    fins(b,l+.678,r-.93,deck+.052,9.914,.386,2.856)
  }else if(i===1||i===3){
    field(b,l,r,deck,p.height,.015,frame,'plaster')
    ribbon(b,l+.279,r-.278,deck+.173,5.404,.041,54)
    ribbon(b,l+.279,r-.278,5.739,9.822,.041,62)
  }
  if(b.level<2)sill(b,0,p.height-.071,w+.123,.144,.482,roof,.081)
}
