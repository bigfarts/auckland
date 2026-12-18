// Auckland Ferry Building. The historic clock is directly below the
// ventilated chamber. Its four faces occupy the arcaded brick stage.
// https://www.heritage.org.nz/list-details/102/Ferry%20Building
// https://www.tournament.co.nz/flagship-buildings/the-ferry-building
import {frame} from './architecture-frame.js'
import {ferryTower as site} from './quay-clock.js'
import {panel,course,arch,column,stone,sill,trim,brick} from './quay-stonework.js'

const dark=0x322f2f,lead=0x443d36
const {dial,dialR:r,shaft}=site
const sides=Math.PI*.5
function clock(b){
  const t=4.587,y=dial
  panel(b,0,y-2.04,t-.205,3.851,2.913,stone)
  course(b,0,y-2.159,t-.048,3.148,.221,.298,trim)
  const n=b.level===2?18:b.level?32:48
  b.pipe([0,y,t-.262],[0,y,t-.038],r*1.113,trim,'paint',r*1.093,n)
  b.pipe([0,y,t-.071],[0,y,t-.001],r*1.048,lead,'paint',r*1.039,n)
  const point=j=>[r*Math.cos(j*2*Math.PI/n),y+r*Math.sin(j*2*Math.PI/n),t+.023]
  for(let j=0;j<n;j++){
    const a=point(j),c=point(j+1)
    b.face('ferryDial',0xecebdc,[0,y,t+.023],a,c,null,[0,0,a[0]/r,(a[1]-y)/r,c[0]/r,(c[1]-y)/r])
  }
  arch(b,0,y,4.545,1.387,1.387,.227,.291,stone)
  arch(b,0,y+.612,4.822,1.918,1.272,.324,.671,stone,true)
  if(b.level<2)arch(b,0,y+.613,4.936,2.11,1.516,.088,.176,trim)
  for(const q of [-1,1]){
    course(b,q*3.32,27.221,4.821,2.642,.324,.542,trim)
    if(b.level===2)continue
    course(b,q*1.627,y-2.078,4.441,.454,2.425,.267,stone)
    course(b,q*3.32,27.528,4.928,2.777,.141,.734,stone)
    if(!b.level){
      for(let k=0;k<6;k++)b.box(q*(2.25+.414*k),27.143,4.485,.206,.169,.419,sill)
      for(const t of [.325,2.828])b.box(q*t,24.663,4.419,.236,.127,.326,stone)
    }
  }
}
function louvre(b){
  const z=shaft+.066,y=29.947
  panel(b,0,y-.133,z,2.052,3.25,sill)
  panel(b,0,y,z+.05,1.751,2.811,0x222b2d)
  course(b,0,y-.208,z+.273,2.292,.161,.344,trim)
  course(b,0,y+2.82,z+.117,2.097,.161,.241,stone)
  for(const q of [-1,1]){
    course(b,q*.933,y-.083,z+.117,.097,2.944,.184,trim)
    course(b,q*.632,y-.816,z+.087,.358,.637,.184,stone)
  }
  if(b.level===2)return
  for(let i=1;i<22;i++)panel(b,0,y+i*.127,z+.057,1.701,.043,0x514e3d)
  panel(b,0,y,z+.076,.064,2.79,lead)
  b.face('paint',trim,[-.236,y+2.891,z+.168],[.236,y+2.891,z+.168],[.402,y+3.639,z+.134],[-.402,y+3.639,z+.134])
}
function chamber(b){
  b.box(0,22.131,0,8.547,8.81,8.547,brick,'archBrick')
  b.box(0,27.036,0,8.641,1.722,8.641,stone,'plaster')
  b.box(0,31.247,0,shaft*2,7.028,shaft*2,stone,'plaster')
  b.box(0,34.301,0,7.78,.873,7.78,stone)
  for(let i=0;i<4;i++)b.at(0,0,0,-i*sides,()=>{
    clock(b)
    louvre(b)
    for(const q of [-1,1]){
      const u=q*2.542
      if(b.level<2){
        // The warm uplights sit in front of the paired corner shafts.
        b.box(u,site.ledge+.047,4.085,.339,.134,.304,dark)
        b.box(u,site.ledge+.122,4.085,.28,.022,.262,0xeee6bd,'archSign')
      }
      column(b,u,3.656,28.63,33.872,.238)
      column(b,q*3.206,3.656,28.63,33.872,.244)
      course(b,q*2.854,28.082,3.987,1.612,.636,.491,stone)
      course(b,q*2.854,28.618,4.021,1.681,.127,.514,trim)
      course(b,q*2.854,33.812,3.976,1.775,.544,.491,stone)
    }
  })
}
function octagon(h,w,bevel){
  const a=w-bevel
  return [[-a,h,w],[a,h,w],[w,h,a],[w,h,-a],[a,h,-w],[-a,h,-w],[-w,h,-a],[-w,h,a]]
}
function cap(f){
  const sections=[
    [34.167,3.642,.338],[34.253,4.091,.68,trim],[34.49,4.091,.68,stone],
    [34.591,4.336,.762,trim],[34.732,4.336,.762,stone],[34.86,3.816,.492,sill],
    [35.536,3.816,.492,stone],[35.689,3.954,.552,trim],[35.791,3.954,.552,stone],
    [35.863,3.598,.545,sill],[36.225,3.472,.579,stone],[36.397,3.165,.422,trim],
    [41.359,.972,.223,0xd9a66b],[41.509,1.114,.249,trim],[41.644,1.114,.249,sill],
    [41.729,.866,.193,stone],[42.113,.866,.193,0xd29c67],[42.19,.818,.186,lead]
  ]
  let prior
  for(const [h,w,d,col] of sections){
    const next=octagon(h,w,d)
    if(prior)f.shell(prior,next,col,h===42.19?lead:null)
    prior=next
  }
  if(!f.far)for(let i=0;i<8;i++){
    const a=octagon(36.394,3.199,.437)[i],c=octagon(41.371,.99,.233)[i]
    f.line(a,c,.106,trim)
  }
  f.line([0,42.004,0],[0,46.793,0],.106,0xd9d3bf)
  f.line([0,46.673,0],[0,48.337,0],.042,lead)
}
function vane(b){
  const iron=0x343232
  for(const k of [42.319,42.891]){
    for(let j=0;j<12;j++){
      const pos=t=>[.837*Math.cos(t*Math.PI/6),k,.837*Math.sin(t*Math.PI/6)]
      b.pipe(pos(j),pos(j+1),.026,iron,'paint',.026,5,false)
      if(k<42.5)b.line(...pos(j),pos(j)[0],42.922,pos(j)[2],.054,.064,iron)
    }
  }
  b.pipe([0,46.729,0],[0,46.871,0],.153,0xc7bbaa,'paint',.121,8)
  b.at(0,48.104,0,.512,()=>{
    b.box(0,0,0,2.041,.052,.039,lead)
    b.box(0,-.486,0,1.357,.026,.041,lead)
    b.box(0,-.486,0,.045,.026,1.357,lead)
    b.face('paint',lead,[.71,-.09,0],[1.187,0,0],[.71,.091,0])
    b.face('paint',lead,[-.977,-.014,0],[-.433,-.014,0],[-.367,.36,0],[-.846,.651,0])
    b.pipe([0,-.107,0],[0,.076,0],.121,0x9b6641,'paint',.107,8)
  })
  const cols=b.level?9:18,rows=b.level?3:7
  for(let j=0;j<cols;j++)for(let k=0;k<rows;k++){
    const point=(i,t)=>{
      const x=i/cols,y=t/rows
      return [.063+2.486*x,44.983+1.248*y-.249*x,.11*x*Math.sin(6.47*x+.526*y)]
    }
    b.face('quayEnsign',0xffffff,point(j,k),point(j+1,k),point(j+1,k+1),point(j,k+1),
      [j/cols,k/rows,(j+1)/cols,k/rows,(j+1)/cols,(k+1)/rows,j/cols,(k+1)/rows])
  }
}

export function clockTower(b){
  const f=frame(b,[site.x,site.z,site.angle],site.y)
  if(f.far){
    f.box(0,19.178,0,8.547,7.709,8.547,brick)
    f.box(0,26.209,0,8.668,1.667,8.668,stone)
    f.box(0,27.523,0,shaft*2,6.892,shaft*2,stone)
    for(let i=0;i<4;i++){
      const dir=i*sides,c=Math.cos(dir),s=Math.sin(dir)
      const pt=(x,y,z)=>[x*c-z*s,y,z*c+x*s]
      f.face(dark,pt(-.871,29.84,3.668),pt(.871,29.84,3.668),pt(.871,32.739,3.668),pt(-.871,32.739,3.668))
      const ring=j=>pt(1.116*Math.cos(j*Math.PI*.25),dial+1.116*Math.sin(j*Math.PI*.25),4.451)
      for(let j=0;j<8;j++)f.face(0xe9d9ac,pt(0,dial,4.451),ring(j),ring(j+1),null,21)
    }
  }else b.at(site.x,site.y,site.z,-site.angle,()=>{
    chamber(b)
    if(b.level<2)vane(b)
  })
  cap(f)
}
