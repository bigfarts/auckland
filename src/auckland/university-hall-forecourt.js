// Whitaker Place. 15 cm aerial survey, 2024–25. The one-way end of
// the street bends around angled parking and an accessible bay. Keep
// vehicle geometry on the apron side of the currently measured kerb.
import {sealDistance} from './road-footprint.js'
import {hash,noise} from './world.js'

const x0=1436.1,z0=177.2,c=.705241,s=Math.sqrt(1-c*c)
const pitch=2.614,start=2.126,end=-4.796
const point=(u,v)=>[x0+c*u+s*v,z0-s*u+c*v]
const covers=b=>Math.abs(b.cx-1465)<b.size/2+60&&Math.abs(b.cz-147)<b.size/2+51
export function hallApron(g,b){
 if(!covers(b))return
 g.save()
 g.transform(c,-s,s,c,x0,z0)
 function field(col,p){
   g.fillStyle=col
   g.beginPath()
   g.moveTo(...p[0])
   for(let i=1;i<p.length;i++)g.lineTo(...p[i])
   g.closePath()
   g.fill()
 }
 function mark(u,v,x,z,col,width=.094){
   g.strokeStyle=col
   g.lineWidth=width
   g.beginPath()
   g.moveTo(u,v)
   g.lineTo(x,z)
   g.stroke()
 }
 g.setLineDash([])
 field('#00edff',[[-2.303,-2.429],[-2.319,-10.331],[34.58,-10.188],[40.664,-7.915],
    [46.241,-5.152],[42.711,-2.163]])
 field('#00c400',[[-3.246,-2.683],[39.033,-2.52],[41.038,-6.817],[49.477,-5.011],
   [52.575,-4.411],[59.315,-2.963],[70.268,.118],[84.819,.743],[83.656,3.4],
   [67.75,4.701],[56.49,4.948],[51.395,.148],[-3.284,.231]])
 field('#00c400',[[84.118,-3.935],[93.338,-5.535],[97.041,-4.736],[96.87,3.165],[81.511,2.143]])
 if(b.level<2){
   const tone='#25fdff',yellow='#25ddff'
   for(let i=0;i<14;i++){
     const u=start+pitch*(i-.5)
     mark(u-.891,-2.694,u+.982,-6.957,tone)
   }
   mark(0,-2.693,38.84,-2.693,tone,.066)
   mark(34.775,-2.693,36.66,-6.935,yellow)
   mark(38.797,-2.693,40.682,-6.935,yellow)
   for(let j=0;j<4;j++)mark(36.62+j*.462,-6.812+j*.997,38.539+j*.471,-4.47+j*.531,yellow)
   for(let j=0;j<16;j++)mark(-1.5+j*3,-2.485,-1.5+j*3,-.076,'#24c400',.029)
   for(let j=0;j<=5;j++)mark(42.617+j*2.568,-3.26,42.617+j*2.568,.131,'#24c400',.037)
 }
 g.restore()
}
export function hallParking(b){
 if(b.level>1||!covers(b))return
 for(let i=0;i<13;i++){
   const u=start+pitch*i,v=end
   const [x,z]=point(u,v)
   if(!b.covers(x,z))continue
   const seed=hash(442,i,233)
   if(noise(seed,i,5)>.881)continue
   const angle=Math.acos(c)-Math.atan(.439)+(noise(seed,50,7)-.5)*.029
   const dx=Math.sin(angle),dz=Math.cos(angle)
   const at=(t,d)=>[x+dx*t+dz*d,z+dz*t-dx*d]
   const side=b.region.roadAt(x,z,12,r=>r.k<=9&&!(r.flags&6))
   if(side&&side.d-side.road.half<2.558)continue
   if([-.916,0,.916].some(d=>sealDistance(b.region,...at(-2.383,d),.592)<.323))continue
   const y=(t,d)=>b.ground(...at(t,d))
   const a=y(-1.373,0),h=y(1.373,0),slope=(h-a)/2.746
   const bank=(y(0,.817)-y(0,-.817))/1.634
   if(Math.abs(slope)>.113||Math.abs(bank)>.103||Math.abs((a+h)/2-y(0,0))>.08)continue
   const model=[2,1,4,0,5,3,0,2,4,1][seed%10]
   b.cars.push([seed,model,x,(a+h)*.5+.124,z,angle,Math.atan(slope),bank])
 }
}
