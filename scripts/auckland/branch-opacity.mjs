// Fit optical depth to the projected area of the leafless crown for
// twelve directions. Project in the same normalized ellipsoid as the
// light grid, excluding the trunk underneath. The last column is the
// equivalent optical depth for one radius, averaged over chords.
// Run from the project root with node scripts/auckland/branch-opacity.mjs.
import {crown} from '../../src/auckland/vegetation-growth.js'
import {seasonalFamily} from '../../src/auckland/canopy-calendar.js'
const n=440
const grid=new Uint8Array(n*n),pixel=n*.5,cache=new Map()
function measure(g,az,alt){
 const c=Math.cos(az),s=Math.sin(az),t=Math.sin(alt),b=Math.cos(alt)
 const p=g.attributes.position.array
 const idx=g.index.array
 const x=new Float32Array(p.length/3),y=x.slice()
 for(let k=0,j=0;k<p.length;k+=3,j++){
   const u=p[k]*.259/.938,v=p[k+2]*.259/.938,h=(p[k+1]*.097-.641)/.359
   x[j]=pixel*(1+c*u+s*v);y[j]=pixel*(1+b*h+t*(s*u-c*v))
 }
 grid.fill(0)
 for(let k=0;k<idx.length;k+=3){
   const a=idx[k],d=idx[k+1],e=idx[k+2]
   const ax=x[a],ay=y[a],bx=x[d],by=y[d],cx=x[e],cy=y[e]
   const xl=Math.max(0,Math.floor(Math.min(ax,bx,cx))),xr=Math.min(n,Math.ceil(Math.max(ax,bx,cx)))
   const yl=Math.max(0,Math.floor(Math.min(ay,by,cy))),yr=Math.min(n,Math.ceil(Math.max(ay,by,cy)))
   const u=bx-ax,v=by-ay,w=cx-ax,r=cy-ay,det=u*r-v*w
   if(Math.abs(det)<1e-8)continue
   if(Math.max(p[3*a+1],p[3*d+1],p[3*e+1])<2.9)continue
   for(let j=yl;j<yr;j++)for(let i=xl;i<xr;i++){
     if(grid[j*n+i])continue
     const X=i+.5-ax,Y=j+.5-ay
     const p0=(X*r-Y*w)/det,p1=(Y*u-X*v)/det
     if(p0>=0&&p1>=0&&p0+p1<=1)grid[j*n+i]++
   }
 }
 let fill=0,total=0
 for(let i=0;i<n;i++)for(let j=0;j<n;j++)if((i+.5-pixel)**2+(j+.5-pixel)**2<pixel*pixel){
   fill+=grid[j*n+i];total++
 }
 return fill/total
}
function tau(fill){
 let a=0,b=4
 for(let k=0;k<19;k++){
   const t=.5*(a+b);let v=0
   for(let i=0;i<2048;i++)v+=1-Math.exp(-2*t*Math.sqrt((i+.5)/2048))
   if(v>fill*2048)b=t;else a=t
 }
 return .5*(a+b)
}
for(const form of ['plane','road-plane','avenue',...Array.from({length:6},(_,i)=>'vault'+i),'lime','road-lime','poplar','verge','road-verge','road-young','road-standard']){
 const [[wood]]=crown(form,0,cache)
 const f=[]
 for(const a of [0,.48,.91,1.34])for(let j=0;j<3;j++)f.push(measure(wood,.27+Math.PI*j/3,a))
 const mean=f.reduce((a,b)=>a+b,0)/f.length
 console.log(form,seasonalFamily(form),...[mean,Math.min(...f),Math.max(...f),tau(mean)].map(v=>v.toFixed(3)))
}
