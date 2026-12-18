// The Jarrah pergola bends around a small lawn on the southern side.
// Both inner and outer posts use the same path as the overhead trellis.
import {jitterSeed,hash} from './world.js'
import {shade} from '../mesh.js'
import {turn} from './vegetation-turned.js'
import {red,stone} from './vegetation-glasshouse-frame.js'
import {specimen} from './vegetation-glasshouse-beds.js'

const oak=0x57473f,plum=0x4b4239,tau=Math.PI*2
function post(b,p){
  const [x,z]=p
  b.at(x,0,z,0,()=>{
    b.box(0,1.51,0,.689,3.452,.689,red,'brick',.521)
    b.box(0,.036,0,.837,.764,.837,0xa19a8e,'plaster',.631)
    b.box(0,.42,0,.846,.083,.846,stone,'plaster')
    b.box(0,3.212,0,.901,.196,.901,stone,'plaster')
    b.box(0,3.326,0,1.019,.069,1.019,0x979386,'plaster')
    b.hit(0,0,.765,.765)
    if(!b.level){
      b.box(0,3.074,0,.787,.107,.787,0xccbba8,'plaster')
      b.box(0,.513,0,.757,.098,.757,0x9a846e,'plaster')
    }
  })
}
const interpolate=(a,c,t)=>[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t]

function vine(b,from,to,seed){
  const rnd=jitterSeed(seed)
  const n=b.level?8:19
  const pink=seed%7===1
  const point=(t,dx=0,dz=0)=>{
    const [x,z]=interpolate(from,to,t)
    const y=3.938+.177*Math.sin(6.29*t+seed)-.146*Math.sin(t*11.87)
    return [x+dx,y,z+dz]
  }
  const anchor=[from[0],3.544,from[1]]
  for(let j=0;j<5;j++){
    const a=j?point(j*.2):anchor,c=point((j+1)*.2)
    b.pipe(a,c,.031,0x4b4534,'paint',.018,4,false)
  }
  for(let i=0;i<n;i++){
    const t=rnd(),[x,y,z]=point(t,rnd(-.138,.138),rnd(-.189,.189))
    const radius=rnd(.343,.691)
    const low=i%5===2
    const stem=low?rnd(.537,1.184):rnd(.053,.366)
    const origin=[x,y-stem,z]
    if(low&&!b.level)b.pipe([x,y,z],origin,.014,0x6b6232,'paint',.006,4,false)
    const col=shade(pink?0x536223:0x475c21,rnd(.631,1.458))
    const count=b.level?4:12
    for(let k=0;k<count;k++){
      const a=k*2.39996+seed+n
      const r=radius*rnd(.528,1.057),c=r*Math.cos(a),s=r*Math.sin(a)
      const d=rnd(-.351,.243)
      const m=[x+.337*c,origin[1]+.289*d,z+.337*s]
      const end=[x+c,origin[1]+d,z+s]
      const leaf=pink&&k===3?0xd291a3:shade(col,rnd(.737,1.29))
      for(const side of [-1,1]){
        const wing=side*rnd(.167,.483)
        b.face('winterPetal',leaf,m,[x+.63*c+s*wing,origin[1]+.59*d+.083,z+.63*s-c*wing],end,
          null,[0,0,side,.553,0,1],[.551,.941,1])
      }
    }
  }
}

function arcade(b,rows,north){
  const line=(p,q,y,d,h,col)=>b.line(p[0],y,p[1],q[0],y,q[1],d,h,col)
  for(const pair of rows)for(const p of pair)post(b,p)
  const count=rows.length-1
  for(let i=0;i<count;i++){
    const [a,c]=rows[i],[q,r]=rows[i+1]
    line(a,q,3.453,.213,.221,plum)
    line(c,r,3.453,.213,.221,plum)
    const n=b.level===2?3:b.level?6:10
    for(let j=0;j<n;j++){
      const p=interpolate(a,q,j/n),v=interpolate(c,r,j/n)
      const u=interpolate(p,v,-.114),w=interpolate(p,v,1.114)
      line(u,w,3.644,.061,.167,oak)
    }
    if(b.level===2)continue
    for(let k=0;k<=7;k++)line(interpolate(a,c,k/7),interpolate(q,r,k/7),3.774,.062,.092,oak)
    const leafy=north&&i<9||i%6===1
    const seed=hash(a[0],a[1],4812)
    if(leafy){
      const [x,z]=a
      const sign=north?1:-1
      for(let k=0;k<8;k++){
        const p=i=>[x+.414*Math.sin(i*1.114+seed*.017),i*.449,z+sign*(.341+.118*Math.cos(i*.883))]
        b.pipe(p(k),p(k+1),.041,0x524539,'bark',.036,5,false)
      }
      for(let k=0;k<4;k++)vine(b,interpolate(a,c,k/3),interpolate(q,r,k/3),seed+k*1343)
    }
    if(!north&&i%3===0){
      const p=interpolate(c,r,.5)
      specimen(b,'karamu',p[0],.022,p[1],1.37,1.016,[.958,.911,.771])
    }
  }
}

function column(b){
  const white=0xd8ceba
  b.at(.152,0,10.648,0,()=>{
    b.box(0,.027,0,1.566,.482,1.563,0xa09b8d,'plaster',.416)
    b.box(0,.303,0,1.38,.125,1.38,stone,'plaster')
    b.box(0,.476,0,.994,.228,.996,0xc3baa7,'plaster')
    turn(b,'plaster',white,[[.576,.637],[.694,.619],[.744,.497],[.771,.341],
      [.967,.254],[2.868,.223],[2.92,.28],[3.124,.342],[3.175,.413],
      [3.241,.396],[3.307,.233],[3.378,.191]],30)
    turn(b,'metal',0x617565,[[3.36,.156],[3.553,.241],[3.684,.191],
      [3.747,.103],[3.892,.066],[3.935,.012]],18)
    b.hit(0,0,1.511,1.511)
  })
}

export function courtWalk(b,north){
  if(north){
    const rows=[]
    for(let j=0;j<=12;j++){
      const x=-23.413+j*3.894
      rows.push([[x,Math.abs(x)<11.7?-11.612:-9.891],[x,Math.abs(x)<18.2?-16.793:-15.674]])
    }
    arcade(b,rows,true)
  }else{
    const rows=[]
    for(let i=0;i<=3;i++)rows.push([[-23.417+i*4.338,10.821],[-23.417+i*3.109,15.381]])
    for(let i=1;i<10;i++){
      const a=i*tau/20,x=-Math.cos(a),z=Math.sin(a)
      rows.push([[x*10.376,10.658+z*10.376],[x*14.829,10.658+z*14.829]])
    }
    for(let i=3;i>=0;i--)rows.push([[23.417-i*4.338,10.821],[23.417-i*3.109,15.381]])
    arcade(b,rows,false)
    column(b)
  }
}

