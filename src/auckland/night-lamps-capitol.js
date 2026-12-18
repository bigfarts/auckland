import {capitol,capitolPoint,festoonSpan} from './architecture-public-capitol-plan.js'

// One volume follows both Capitol survey polygons, a second follows
// the canopy over Dominion Road. The same frame defines both fixtures.
const base=49.61
const half=(capitol.right-capitol.left)/2
const shift=(capitol.left+capitol.right)/2-capitol.centre
export function theatreWash(site){
  const {c,s,centre,front}=capitol
  const angle=-Math.atan2(s,c)
  site(...capitolPoint(centre,front),base,angle,15,2*(half+Math.abs(shift)+.241),14.69,14.8)
  const {start,step,count,span}=festoonSpan
  const row=start+.5*step*(count-1),mid=festoonSpan.v+.5*span
  site(...capitolPoint(row,mid),49.318,angle,16,step*count+13.18,3.724,span+.694)
}

// The Deco Light installation has multiple programmable colour schemes.
// Use the red cornice, blue uplights and rose-to-cyan canopy pictured in
// its Dominion Road gallery. The sign and festoon lenses light themselves.
export const theatreProfile=`
vec3 festoonWash(vec3 p,vec3 n){
  // Integrate the angular width of the rows on each axis. This keeps
  // the broad penumbra and colour spread without tracing 198 bulbs.
  vec2 reach=vec2(${.5*festoonSpan.step*festoonSpan.count},${.5*festoonSpan.span*.835*18/17});
  vec2 a=reach-p.xz,b=reach+p.xz;
  float h=57.35-49.318-p.y;
  vec2 width=.5*(a*inversesqrt(a*a+h*h)+b*inversesqrt(b*b+h*h));
  float side=1.-smoothstep(12.146,15.129,abs(p.x));
  float road=1.-smoothstep(7.339,9.239,abs(p.z));
  float ground=1.-smoothstep(51.488,52.981,p.y+49.318);
  float normal=smoothstep(.109,.937,n.y);
  vec3 violet=vec3(.467,.128,.927);
  vec3 glow=mix(vec3(1.,.069,.143),violet,smoothstep(-9.512,.368,p.x));
  glow=mix(glow,vec3(.154,.309,1.),smoothstep(-1.27,6.103,p.x));
  return glow*(.046*side*road*ground*normal*width.x*width.y);
}
float theatreBand(float x,float centre,float radius,float feather){
  return 1.-smoothstep(radius-feather,radius+feather,abs(x-centre));
}
vec3 capitolWash(vec3 p,vec3 n){
  float x=abs(p.x),y=p.y+${base},z=p.z;
  float boundary=abs(p.x-${shift.toFixed(3)});
  float up=max(0.,n.y),down=max(0.,-n.y),front=max(0.,n.z);
  float wing=abs(n.x);
  vec3 blue=vec3(.006,.009,1.),red=vec3(1.,.004,.011);
  float centre=1.-smoothstep(${capitol.canopy-.093},${capitol.canopy+.143},x);
  // Blue spill at the exposed side return. Keep the adjacent shop,
  // roof and upper rooms behind the front wall out of this volume.
  if(z<-.25&&y>53.349&&boundary>${half-.21}){
    float side=theatreBand(boundary,${half},.158,.051)*max(0.,sign(p.x)*n.x);
    float bay=theatreBand(z,-1.487,1.886,.718)*theatreBand(y,57.921,4.177,.66);
    float cone=length(vec2((z+1.328)/.881,(y-55.63)/2.931));
    return blue*bay*side*(.081+.414*exp(-cone*cone));
  }
  float face=1.-smoothstep(.743,1.19,z);
  float wall=smoothstep(-.619,-.243,z)*face;
  float rim=1.-smoothstep(${half+.038},${half+.226},boundary);
  float soffit=mix(53.191,53.832,centre);
  if(y<soffit+.339){
    // The shop lights and the house lamps have different colour and
    // throw. Continue the footprint from the recessed doors to the kerb.
    float entrance=smoothstep(${capitol.door-capitol.front-.226},${capitol.door-capitol.front+.044},z);
    float depth=smoothstep(-.283,.125,z);
    float beyond=1.-smoothstep(2.399,6.734,z);
    float ground=up*(1.-smoothstep(50.269,51.412,y));
    float trim=theatreBand(y,soffit-.087,.233,.193);
    float rear=theatreBand(z,${capitol.door-capitol.front},.357,.209);
    float doors=1.-smoothstep(1.691,3.007,x);
    float warm=(.111*front*rear+.122*ground*exp(-.21*(z+1.732)*(z+1.732)))*doors;
    float wash=trim*(.246*down+.054*front)+.102*(front+.739*wing)+.088*ground*beyond;
    float washDepth=1.-smoothstep(3.361,3.794,z);
    vec3 rose=mix(vec3(.911,.128,.273),vec3(.271,.174,1.),smoothstep(-2.821,2.07,p.x));
    vec3 lobby=rose*wash*max(washDepth,ground*beyond)+vec3(1.,.519,.227)*warm;
    vec3 shops=vec3(1.,.741,.457)*(.033*front+.061*down*trim+.042*ground*beyond);
    shops*=max(1.-smoothstep(2.91,3.357,z),ground*beyond);
    float spread=.121+2.179*clamp((53.751-y)/3.48,0.,1.);
    float penumbra=1.-smoothstep(${capitol.canopy}-spread,${capitol.canopy}+spread,x);
    float outer=mix(rim,1.-smoothstep(9.33,11.501,x),ground);
    return outer*mix(shops*depth,lobby*entrance,penumbra);
  }
  if(wall*rim<.001)return vec3(0.);
  // The measured openings are inset behind the limestone. Gate the
  // wash at the reveals and at the two smaller slit windows.
  float aperture=theatreBand(x,5.6835,.9795,.092)*theatreBand(y,56.4315,1.6075,.112);
  float clerestory=theatreBand(x,5.7925,1.9515,.086)*theatreBand(y,60.59,.602,.067);
  aperture+=clerestory;
  aperture+=theatreBand(x,9.832,.208,.071)*
    (theatreBand(y,56.3795,1.5165,.099)+theatreBand(y,60.505,.557,.066));
  aperture+=theatreBand(x,2.947,.134,.049)*theatreBand(y,56.368,1.218,.091);
  float h=max(0.,y-53.689);
  float axis=min(min(abs(x-1.328),abs(x-3.962)),min(abs(x-7.179),abs(x-10.381)));
  float spread=.647+.145*h;
  float shaft=exp(-axis*axis/(spread*spread))/(1.+.052*h*h);
  float base=(.072+1.124*shaft+.233/(1.+.139*h*h));
  float frieze=theatreBand(y,58.93,.572,.146)*theatreBand(x,0.,4.01,.172);
  float upper=theatreBand(y,61.127,1.226,.319)*theatreBand(x,0.,3.884,1.234);
  float crown=theatreBand(y,62.91,.623,.161)*theatreBand(x,0.,4.206,.461);
  float beam=(.891+.192*sin(1.329*x))*upper;
  float cornice=theatreBand(y,61.883,.127,.206);
  float edge=theatreBand(y,63.842,.213,.268);
  float side=.047+.813*front+.629*down+.167*wing;
  float cool=base*(1.-.61*frieze)*(1.-.969*upper)*(1.-.76*crown);
  float ruby=.061*crown+.924*beam+.362*cornice*upper;
  vec3 light=blue*cool+red*ruby+vec3(.173,.011,.098)*edge;
  // Two sources overlap the upper panes, warm light in the northern
  // rooms and the red beam just beyond the opposite end of the ribbon.
  float room=theatreBand(p.x,-5.748,1.296,.782);
  float turn=theatreBand(p.x,6.981,.611,.684);
  float spill=theatreBand(y,60.396,.543,.673);
  vec3 inside=vec3(.512,.057,.056)*room+vec3(.723,.005,.059)*turn;
  vec3 glazing=(red*(.104+.261*upper)+inside*spill+vec3(.029,.005,.021))*clerestory;
  glazing+=blue*(.086-.036*clerestory)*aperture;
  return wall*rim*side*(light*(1.-.829*clamp(aperture,0.,1.))+glazing);
}
`
