// Harbour-facing elevations and mechanical crowns. Geometry is procedural,
// with proportions checked against the survey and architectural elevations.
// https://www.woodsbagot.com/projects/commercial-bay-tower/
// https://archipro.co.nz/project/pwc-tower-commercial-bay-woods-bagot
// https://www.skyscrapercenter.com/building/anz-centre/4229
// https://www.skyscrapercenter.com/building/vero-centre/2755
// https://ltmcguinness.co.nz/project/1-queen-street/
// https://www.nzia.co.nz/awards/local-architecture-awards/deloitte-centre-te-kaha/11633/
// https://www.pacifica.nz/design
// https://peddlethorp.co.nz/projects/metropolis/
import {frame,word} from './architecture-frame.js'
import {quarter} from './architecture-quarter.js'
import {cityside} from './architecture-cityside.js'
import {secondary} from './architecture-upper-city.js'
import {seascape} from './architecture-hoist.js'

const tau=Math.PI*2,ivory=0xdeddd5,steel=0xc9d0d1
function panel(f,a,b,l,h,rgb,n,form=1,cols=0){
  const [x,z]=a,[u,v]=b
  f.glass(rgb,form,cols||Math.max(1,Math.round(Math.hypot(u-x,v-z)/1.73)),n,[x,l,z],[u,l,v],[u,h,v],[x,h,z])
}
function circular(x,y,z,r,n,twist=0){
  return Array.from({length:n},(_,k)=>{
    const a=twist-k*tau/n
    return [x+Math.cos(a)*r,y,z+Math.sin(a)*r]
  })
}

function commercialBay(f){
  const west=-24.81,east=18.68,front=-18.44,back=9.17,start=14.68
  const blue=0x314d63,metal=0xb3bfc4,shadow=0x343e42
  const sweep=t=>[125.84+53.98*t,front+16.02*t*t]
  const [base]=sweep(0),[ceiling,edge]=sweep(8/13)
  panel(f,[east,front],[west,front],start,base,blue,27,1,26)
  panel(f,[west,back],[east,back],start,ceiling,0x385063,35,1,26)
  for(const x of [west,east]){
    const left=x===west
    panel(f,[x,left?front:back],[x,left?back:front],start,base,blue,27)
    const t=x+(left?-.16:.16),out=[left?-1:1,0,0]
    // The exposed diagrid runs along the two short elevations, ending
    // at the blade above the top floor. It does not cross the bow.
    const brace=(z,h,v,y)=>f.strip([t,h,z],[t,y,v],.678,metal,out)
    for(let i=0;i<4;i++){
      const y=base-i*28.42,g=Math.max(start,y-28.42)
      const p=(y-g)/28.42
      brace(front,y,front+(back-front)*p,g)
      brace(back,y,back+(front-back)*p,g)
    }
    brace(front,base,-4.63,163.17)
    brace(back,base,-4.63,163.17)
    f.line([t,start,back],[t,ceiling,back],.676,metal)
    f.line([t,start,front],[t,base,front],.57,metal)
    f.line([t,start,-4.63],[t,163.2,-4.63],.344,metal)
    f.line([t,ceiling,-4.63],[t,179.79,-2.38],.43,metal)
    for(let i=0;i<8;i++){
      const [y,z]=sweep(i/13),[h,v]=sweep((i+1)/13)
      const a=left?[x,y,z]:[x,y,back],b=left?[x,y,back]:[x,y,z]
      const c=left?[x,h,back]:[x,h,v],d=left?[x,h,v]:[x,h,back]
      f.glass(blue,1,15,1,a,b,c,d)
    }
    for(let i=8;i<13;i++){
      const [y,z]=sweep(i/13),[h,v]=sweep((i+1)/13)
      const dz=Math.max(-4.64,v)
      f.line([t,y,z],[t,h,dz],.249,metal)
    }
  }
  f.face(shadow,[west,ceiling,back],[east,ceiling,back],[east,ceiling,edge],[west,ceiling,edge])
  // Rolled glass at the harbour edge, with an open truss visible from
  // behind. A subdivision per storey carries the changing reflection.
  for(let i=0;i<13;i++){
    const [y,z]=sweep(i/13),[h,v]=sweep((i+1)/13)
    f.glass(i<8?blue:0x536677,1,26,1,[east,y,z],[west,y,z],[west,h,v],[east,h,v])
    for(let j=0;j<=6;j++){
      const x=west+(east-west)*j/6
      const rim=j===0||j===6
      const nw=rim?.522:j===3?.31:.126
      f.line([x,y,z-.095],[x,h,v-.095],nw,rim?metal:0x9eaaac)
      if(i>=8&&j<6)f.line([x,y,z+.19],[x+(east-west)/6,h,v+.19],.127,shadow)
    }
    if(i>7)f.line([west,h,v],[east,h,v],i===12?.49:.2,metal)
  }
  // Southern lift core has a lower, flat termination and its own
  // independent glazing grid, visible above Customs Street.
  const core=[[-19.61,8.91],[-19.61,23.33],[12.77,23.33],[12.77,8.91]]
  for(let k=0;k<3;k++)panel(f,core[k],core[k+1],start,161.67,0x436577,36,0)
  f.box(-3.42,161.63,16.15,32.6,1.04,14.55,0x53646a,0x565b58)
  for(let k=0;k<4;k++){
    const u=-16.41+8.66*k
    f.box(u,162.62,16.76,6.27,1.09,7.62,0x787f7e,0x9b9f9a)
  }
  for(const x of [west,east])f.beacon([x,179.84,-2.4])
  // Lettering follows the curved part of the curtain and sits proud of it.
  const [y,z]=sweep(.549)
  word(f,'PWC',[7.41,y,z-.71],2.13,8.23,0xf4f3e8)
  f.box(8.91,y+2.77,z+.411,4.63,1.49,.34,0xe37621)
  f.box(10.23,y+4.24,z+1.117,2.67,1.18,.28,0xf0ad2f)
}

function anz(f){
  const sign=0x0c5085,base=129.15,roof=136.98
  const ring=(y,r)=>circular(-1.43,y,1.67,r,24,Math.PI/24)
  f.shell(ring(base,15.43),ring(roof,15.43),sign,0xb29f8d)
  f.shell(ring(roof,15.54),ring(roof+.22,15.54),0xa4b7bc,0x998878)
  // The blue sign band sits under a glazed geodesic communications dome.
  const point=(k,j)=>{
    const a=(j+(k%2?.5:0))*tau/16,t=k*Math.PI/10
    const r=7.83*Math.cos(t)
    return [-1.43+r*Math.cos(a),roof+.21+8.38*Math.sin(t),1.67-r*Math.sin(a)]
  }
  for(let k=0;k<5;k++)for(let j=0;j<16;j++){
    const a=point(k,j),b=point(k,j+1),c=point(k+1,j+1),d=point(k+1,j)
    f.face(k%2?0x25323d:0x3d4753,a,b,c,k===4?null:d)
    f.line(a,d,.113,steel)
    if(k<4)f.line(k%2?a:b,k%2?c:d,.098,steel)
    if(k%2===0)f.line(a,b,.119,steel)
  }
  f.mast(-1.43,145.49,1.67,7.61)
  word(f,'ANZ',[-1.48,131.41,-13.91],3.37,10.48,0xe7eeef)
  word(f,'ANZ',[-1.46,131.41,17.28],3.37,10.48,0xe7eeef,[1,0])
  f.box(9.54,137.16,1.29,4.09,1.23,7.51,0xa8a99f)
  for(const x of [-14.94,13.02])f.beacon([x,137.2,1.67])
  for(const x of [-14.66,-7.3,7.3,12.23]){
    f.line([x,10.1,-15.48],[x,129.29,-15.48],.38,0xd2ad8c)
  }
}

function vero(f){
  const base=146.36,top=156.12
  // Thin framed parapets with a recess under the inclined silver ring.
  f.box(0,base,3,24.2,3.27,17.6,0x636968,0x9ca2a0)
  for(const side of [-1,1]){
    const x=side*19.91,t=side<0?18.97:11.81
    const n=side<0?7:5
    for(let j=0;j<=n;j++){
      const z=-.65+j*(t+.65)/n
      f.line([x,10.4,z],[x,top,z],.47,ivory,.69)
    }
    for(const y of [base+.11,base+3.39,top])f.line([x,y,-.69],[x,y,t],.491,ivory)
    f.face(0xc3c9c6,[x,146.11,-.63],[x,146.11,t],[x,150.98,t],[x,150.98,-.63])
    word(f,'VERO',[x+side*.39,146.65,5.39],3.27,10.91,0xd6272d,[0,-side])
  }
  for(let i=0;i<=8;i++){
    const x=-13.96+i*3.49
    f.line([x,10.38,20.08],[x,top,20.08],.576,ivory)
  }
  f.line([-13.92,top,20.08],[13.92,top,20.08],.56,ivory)
  f.line([-13.92,149.74,20.08],[13.92,149.74,20.08],.46,ivory)
  word(f,'VERO',[0,148.1,20.54],3.94,14.61,0xd72d31,[1,0])
  for(const x of [-14.11,14.11])f.beacon([x,156.31,20.08])
  const n=f.far?20:48
  const ring=(j,r,dy=0)=>{
    const a=j*tau/n
    return [Math.cos(a)*r*16.71,152.44+4.74*r*Math.sin(a)+dy,-1.5-Math.sin(a)*r*16.34]
  }
  for(let j=0;j<n;j++){
    f.face(steel,ring(j,1,-.97),ring(j+1,1,-.97),ring(j+1,1),ring(j,1))
    f.face(0xffffff,ring(j,1),ring(j+1,1),ring(j+1,.739),ring(j,.739))
    f.face(0x979e9a,ring(j,.739),ring(j+1,.739),ring(j+1,.739,-.97),ring(j,.739,-.97))
    if(!f.far)f.face(steel,ring(j,.739,-.97),ring(j+1,.739,-.97),ring(j+1,1,-.97),ring(j,1,-.97))
    if(j%(n/4)===0){
      const [x,y,z]=ring(j,.89,-.87)
      f.line([x,146.31,z],[x,y,z],.41,steel)
      f.line([x*.91,146.59,z*.89],[x,y,z],.33,steel)
    }
  }
  f.mast(-19.91,156.02,2.21,9.6)
}

function metropolis(f){
  const light=0xc0b9a9,slate=0x2c363b
  f.box(.25,122.33,-.07,18.99,.86,17.9,light)
  const band=[[123.19,8.97],[125.11,8.87],[125.58,8.43],[129.81,7.13],[133.72,4.59],[136.12,.69]]
  const ring=(h,r)=>circular(.26,h,-.12,r,12,Math.PI/12)
  for(let i=1;i<band.length;i++){
    const a=ring(...band[i-1]),b=ring(...band[i])
    f.shell(a,b,i===1?0x655e55:slate,i===5?steel:null)
    for(let j=0;j<12;j++)f.line(a[j],b[j],i===1?.29:.113,i<3?light:0x847b65)
  }
  f.mast(.26,136.1,-.12,13.94,0x363d3b)
  for(let i=0;i<5;i++){
    const x=-5.7+i*3.41
    f.line([x,26.12,-10.08],[x,122.23,-10.08],.52,light)
  }
  for(const z of [-6.87,-3.13,.61,4.35])f.line([10.59,26.12,z],[10.59,122.31,z],.42,light)
}

function quay(f){
  const corners=[[-9.74,26.14],[2.79,26.31],[22.17,-7.43],[16.19,-18.41],[-23.34,-18.41],[-29.73,-8.09]]
  const rim=(y,r=1)=>corners.map(([x,z])=>[-3.68+(x+3.68)*r,y,-1.41+(z+1.41)*r])
  f.shell(rim(96.04,1.008),rim(98.81,1.008),ivory,0x717978)
  f.shell(rim(98.81,.793),rim(105.15,.788),0x59605e,0xc0beb6)
  f.shell(rim(105.15,.807),rim(109.21,.654),0xbfc4be,0x949996)
  f.shell(rim(109.21,.668),rim(113.58,.666),0xdedfd9,0x9ba19e)
  f.face(0xe5e9df,[12.26,97.12,-15.31],[-19.51,97.12,-15.31],[-19.51,104.74,-15.31],[12.26,104.74,-15.31])
  word(f,'HSBC',[-4.17,99.42,-15.89],3.69,13.81,0x333939)
  f.face(0xb31829,[7.44,99.31,-15.91],[5.31,101.16,-15.91],[7.44,103.13,-15.91],[9.58,101.16,-15.91],21)
  f.box(7.46,107.19,6.01,3.94,12.03,3.14,ivory)
  f.mast(7.46,119.18,6.01,18.83)
  f.mast(-13.19,113.46,-4.23,5.42)
}

function pacifica(f){
  const white=0xd5e0e4,blue=0x294659,top=175.2
  f.box(11.02,top-.08,15.14,12.46,3.54,22.89,0x435764,0x8c9697)
  f.box(26.91,top-.11,15.41,11.16,1.33,22.41,0x456277,0x666a68)
  f.box(18.93,top,14.43,5.71,1.59,12.46,0x6d7271)
  f.mast(8.34,178.63,14.51,4.22)
  // Running white seams wrap around the tower before straightening
  // into the vertical seams high on the north and west faces.
  const seam=(a,b,n)=>{
    f.strip(a,b,1.14,blue,n)
    const inc=v=>v.map((x,k)=>x+n[k]*.19)
    f.strip(inc(a),inc(b),.41,white,n)
  }
  for(const [u,y] of [[15.7,81.11],[24.66,95.49]]){
    seam([u,178.17,2.88],[u,y,2.88],[0,0,-1])
    seam([u,y,2.88],[4.17,y-21.61,2.88],[0,0,-1])
    seam([4.17,y-21.61,2.88],[4.17,y-47.22,26.94],[-1,0,0])
    if(y-47.22>26.32)seam([4.17,y-47.22,27.37],[21.35,26.32,27.37],[0,0,1])
  }
  f.strip([18.07,78.1,3.06],[18.07,175.27,3.06],4.24,0x213746,[0,0,-1])
  f.strip([32.87,29.76,12.26],[32.87,176.42,12.26],2.91,0x334a60,[1,0,0])
  for(const z of [9.64,20.76])f.line([4.12,26.3,z],[4.12,178.57,z],.318,white)
  for(const x of [5.22,16.27,22.08,31.8]){
    f.beacon([x,x<20?178.68:176.52,4.27],.195)
  }
}

function indigo(f){
  const brass=0xcbad75
  f.box(.93,138.22,.13,28.52,2.93,15.08,0x576266,0x69767a)
  for(let k=0;k<=9;k++){
    const x=-13.89+3.29*k
    for(const z of [-7.78,7.84])f.line([x,11.41,z],[x,141.03,z],.192,brass,.332)
  }
  f.box(-1.29,141.12,.29,9.22,1.36,9.98,0x717575)
  f.mast(9.31,141.13,.22,5.33)
}

const details={...quarter,...cityside,...secondary,diagrid:commercialBay,anz,halo:vero,ziggurat:metropolis,quay,ribbon:pacifica,gilt:indigo,diamond:seascape}
export function towerSignature(b,p,datum){
  const key=p.special
  if(details[key])details[key](frame(b,key,datum))
}
