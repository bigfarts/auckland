// Two cylindrical skins turn at a diagonal mitre. The outer pair
// curves beyond the plant enclosure and carries the uppermost crest.
// The paired radii come from the 2024 survey in takapuna.py.
import {ledge,sentinel} from './architecture-takapuna-plan.js'
import {V} from '../mesh.js'

const cap=0xb8babb,shade=0x676c70,trim=0x929497
const edge=12.61,seam=10.396
const skin=t=>110.505+Math.sqrt(30.974**2-(t-22.88)**2)
const crest=t=>109.004+Math.sqrt(32.98**2-(t-21.93)**2)

function arch(build,f,outer,east){
  const curve=outer?crest:skin
  const limit=outer?edge:seam,low=outer?-6.815:-2.739
  const start=outer?seam:low,base=125.158
  const point=(t,w,y=curve(t))=>east?[-t,y,w]:[-w,y,t]
  function face(col,a,b,c,d){
    if(east)f.face(col,a,d||c,d?c:b,d&&b,25)
    else f.face(col,a,b,c,d,25)
  }
  const cos=Math.cos(sentinel.axis[2]),sin=Math.sin(sentinel.axis[2])
  // A flat triangle normal produces a series of bright stripes where
  // the light glances off the curve. Evaluate the two radii directly.
  const normal=t=>{
    const slope=t-(outer?21.93:22.88)
    const u=east?-slope:0,v=east?0:slope
    return V(u*cos-v*sin,curve(t)-(outer?109.004:110.505),u*sin+v*cos).normalize()
  }
  const project=([x,y,z])=>{
    const [u,v]=sentinel.point(x,z)
    return [u,y,v]
  }
  const steps=f.coarse?12:18
  for(let j=0;j<steps;j++){
    const a=low+(limit-low)*j/steps,b=low+(limit-low)*(j+1)/steps
    const l=Math.max(a,start),r=Math.max(b,start)
    const p=point(a,l),q=point(a,limit),c=point(b,limit),d=point(b,r)
    const end=j===steps-1
    if(f.far)face(cap,p,q,c,end?undefined:d)
    else{
      const n=normal(a),m=normal(b)
      if(east)build.face('metal',cap,project(q),project(p),project(d),end?null:project(c),null,null,[n,n,m,m])
      else build.face('metal',cap,project(p),project(q),project(c),end?null:project(d),null,null,[n,n,m,m])
    }
    if(outer)face(trim,q,point(a,limit,base),point(b,limit,base),c)
    if(a<start)face(shade,point(a,start,base),point(a,start),
      point(Math.min(b,start),start),point(Math.min(b,start),start,base))
    if(!j)face(trim,point(a,l,base),point(a,limit,base),q,p)
    if(outer&&!f.far){
      const n=east?[0,0,1]:[-1,0,0]
      const rib=t=>point(t,limit+.052,curve(t)-.08)
      f.strip(rib(a),rib(b),.15,shade,n,25)
      const t=(a+b)*.5
      f.strip(point(t,limit+.037,base),point(t,limit+.037,curve(t)-.09),.046,shade,n,25)
    }
    if(f.far)continue
    for(let w=start+.128;w<limit;w+=.613){
      if(w<=a+.01)continue
      const end=Math.min(b,w)
      f.strip(point(a,w,curve(a)+.058),point(end,w,curve(end)+.058),.051,shade,[0,1,0])
    }
  }
}

export function sentinelCrown(b,f){
  const dark=0x484d4f
  f.box(0,ledge-.161,0,26.784,.184,26.821,dark,0xa4a5a2,true)
  f.box(-3.242,ledge,-.336,16.712,4.339,9.612,0xacadb0,0xa4a3a4)
  f.box(-7.944,ledge,-8.321,7.289,4.335,6.543,shade,0xa4a3a4)
  f.box(2.668,ledge,8.103,17.874,4.334,7.709,shade,0x9e9d9d)
  f.box(-8.41,ledge,8.63,6.48,4.35,7.33,shade)
  f.box(-3.845,121.614,3.816,13.194,3.595,13.131,0xbabbb8,0x999b9e)
  f.box(-7.587,121.614,-5.004,5.837,3.59,4.601,shade,0xa2a3a2)
  f.box(5.019,121.614,7.606,4.625,3.593,5.782,shade,0x9a9b99)
  f.box(-11.777,ledge,2.73,3.056,7.916,19.572,0xb9babb,0x9a9b99)
  f.box(-2.89,ledge,11.826,20.712,7.918,2.98,0xb9babb,0x9a9b99)
  // Projecting lip around the exterior of the two shells. The pale
  // modules stop at a dark expansion joint below the metal surface.
  f.box(-12.982,124.687,2.785,.895,.56,19.876,0xcececc,shade,true)
  f.box(-2.985,124.685,13.031,20.884,.56,.619,0xcececc,shade,true)
  if(!f.far){
    for(let x=-12.182;x<7.263;x+=1.101)
      f.strip([x,124.686,13.354],[x,125.273,13.354],.032,shade,[0,0,1])
    for(let z=-6.007;z<12.679;z+=1.093)
      f.strip([-13.446,124.699,z],[-13.446,125.259,z],.032,shade,[-1,0,0])
    for(let h=118.287;h<123.99;h+=1.036){
      f.strip([-13.331,h,-6.994],[-13.331,h,12.478],.029,trim,[-1,0,0])
      f.strip([-13.23,h,13.339],[7.442,h,13.339],.029,trim,[0,0,1])
    }
  }
  for(const east of [false,true])for(const outer of [false,true])arch(b,f,outer,east)
  // A compact cluster on the outer mitre reaches 152.997 m in both
  // strips combined. Keep the mast separate from the roof height.
  f.box(-12.47,140.16,12.512,1.066,1.659,1.073,trim,shade,true)
  f.line([-12.556,141.788,12.681],[-12.556,152.91,12.681],.152,shade)
  if(!f.far){
    f.line([-12.924,149.512,12.557],[-12.924,152.89,12.557],.158,cap)
    f.line([-12.347,149.512,12.913],[-12.347,152.89,12.913],.158,cap)
    for(const y of [149.79,152.786])f.line([-12.924,y,12.557],[-12.347,y,12.913],.118,trim)
  }
}
