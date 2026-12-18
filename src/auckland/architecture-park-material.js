import * as T from '../../vendor/three/three.module.js'

// Project the eye through the guard mesh onto the next deck. Bays have the
// same 2.57 m parking pitch as the visible columns. One opaque draw call
// handles ceiling ribs, strip lighting and cars, also at the distant LOD.
const common=`
varying vec4 garage;
float garageHash(float x){
  vec2 p=fract(vec2(x)*vec2(.1031,.0973));
  p+=dot(p,p.yx+19.91);
  return fract(p.x*p.y);
}
float wire(float x,float width,float stepSize,float pixel){
  float d=abs(fract(x/stepSize+.5)-.5)*stepSize;
  float coverage=1.-smoothstep(width*.5-pixel,width*.5+pixel,d);
  return mix(coverage,width/stepSize,smoothstep(stepSize*.12,stepSize*.53,pixel));
}
vec3 vehicleTone(float h){
  if(h<.171)return vec3(.044,.042,.045);
  if(h<.364)return vec3(.291,.314,.317);
  if(h<.621)return vec3(.645,.641,.617);
  if(h<.712)return vec3(.408,.041,.025);
  if(h<.87)return vec3(.085,.102,.127);
  if(h<.94)return vec3(.366,.351,.284);
  return vec3(.026,.082,.141);
}
// Clip each stall box against the rake of the windscreen and the tumblehome
// of the side windows. This keeps the silhouette in perspective as one walks.
void clipPanel(inout vec2 interval,float distanceToPanel,float slope){
  float edge=distanceToPanel/(abs(slope)>.00001?slope:.00001);
  if(slope<-.00001)interval.x=max(interval.x,edge);
  else if(slope>.00001)interval.y=min(interval.y,edge);
  else if(distanceToPanel<0.)interval.y=-1.;
}
// Project the ray onto the front, side and bonnet of a parked vehicle.
// Coordinates are in metres from the near edge of the stall.
float vehicle(inout vec3 hit,vec2 origin,vec2 ray,float stall,float row,float farZ,vec2 aa){
  float token=row+stall*13.124;
  float seed=garageHash(token);
  if(seed<.212)return farZ;
  float hue=garageHash(token+72.);
  float tall=step(.663,seed);
  float wide=.867+seed*.087;
  float nose=.598+hue*.393;
  float waist=.874+.13*tall+.048*seed;
  float roof=1.394+.244*tall+.079*seed;
  float u=origin.x-(stall+.5)*2.57;
  vec2 p=vec2(u,origin.y);
  vec2 inverse=1./max(vec2(.0002),abs(ray));
  float zMax=nose+4.507;
  bool rear=seed>.479&&seed<.826;
  vec3 body=vehicleTone(hue);
  vec3 glass=vec3(.012,.022,.028);
  for(int j=0;j<2;j++){
    bool upper=j==1;
    vec2 halfExtent=upper?vec2(wide-.032,(roof-waist)*.5):vec2(wide,(waist-.149)*.5);
    float mid=upper?(waist+roof)*.5:(waist+.149)*.5;
    vec2 rel=p-vec2(0.,mid);
    vec2 signRay=sign(ray);
    vec2 entry=(-halfExtent-rel*signRay)*inverse;
    vec2 leave=(halfExtent-rel*signRay)*inverse;
    float first=upper?nose+(rear?.128:.765+.291*seed):nose;
    vec2 interval=vec2(max(first,max(entry.x,entry.y)),min(min(leave.x,leave.y),min(zMax,farZ)));
    if(interval.x>=interval.y)continue;
    float rake=rear?.397+.472*hue:1.017+.461*hue-.334*tall;
    if(upper){
      clipPanel(interval,waist*rake-first-p.y*rake,ray.y*rake-1.);
      float shoulder=wide-.042;
      clipPanel(interval,shoulder-p.x-(p.y-waist)*.289,ray.x+.289*ray.y);
      clipPanel(interval,shoulder+p.x-(p.y-waist)*.289,-ray.x+.289*ray.y);
      clipPanel(interval,wide-.126-p.x-(p.y-roof+.1),ray.x+ray.y);
      clipPanel(interval,wide-.126+p.x-(p.y-roof+.1),-ray.x+ray.y);
    }else{
      clipPanel(interval,wide-.107-p.x-(p.y-waist)*.848,ray.x+.848*ray.y);
      clipPanel(interval,wide-.107+p.x-(p.y-waist)*.848,-ray.x+.848*ray.y);
      clipPanel(interval,wide-.16-p.x-first,ray.x-1.);
      clipPanel(interval,wide-.16+p.x-first,-ray.x-1.);
    }
    float d=interval.x;
    if(d>=interval.y)continue;
    vec2 q=p+d*ray;
    float ax=abs(q.x);
    float h=q.y;
    float lateral=d-first;
    bool side=lateral>(upper?(h-waist)*rake+.003:.147)&&ax>wide-.247;
    vec3 colour;
    if(!side&&abs(d-entry.y)<.0002){
      colour=h>mid?body*.643:vec3(.007);
    }else if(upper){
      float glassY=(h-waist)/(roof-waist);
      float rim=wide-.092-.175*glassY;
      float windshield=step(.047,glassY)*step(glassY,.889);
      float post=side?1.-wire(lateral-.065,.127,1.193,max(.007,aa.x)):step(ax,rim);
      float glint=exp(-19.*abs(glassY-.822-ax*.047));
      vec3 reflection=vec3(.094,.132,.176)*glassY*glassY;
      reflection+=vec3(.062,.079,.086)*glint+vec3(.013)*sin(11.*q.x+7.*h);
      colour=mix(body*.871,glass+reflection,post*windshield);
      if(side)colour*=.478;
      if(glassY>.912)colour=mix(colour,body+vec3(.09),.671);
      colour*=1.-.27*smoothstep(rim-.079,rim,ax);
    }else if(side){
      float wheel=min(length(vec2(lateral-.783,h-.323)),length(vec2(lateral-3.598,h-.323)));
      colour=body*(.145+.193*smoothstep(.146,waist,h));
      colour*=1.-.36*wire(lateral-.793,.029,1.277,aa.x);
      colour+=vec3(.065)*exp(-24.*abs(h-waist+.037));
      if(wheel<.337)colour=wheel>.213?vec3(.008):vec3(.163);
      if(lateral<.397&&h>waist-.19)colour=rear?vec3(.461,.036,.018):vec3(.411,.412,.397);
    }else{
      float edge=wide-ax;
      if(edge<.077&&h<.228)continue;
      colour=body*(.243+.704*smoothstep(.238,waist,h));
      float contour=exp(-53.*abs(h-waist+.192-.106*ax*ax));
      colour+=vec3(.136,.143,.149)*contour;
      colour*=.514+.486*smoothstep(.01,.216,edge);
      float grill=step(ax,.413+.114*h)*step(abs(h-.491),.174);
      float trim=wire(h,.012,.056,aa.y);
      if(!rear)colour=mix(colour,vec3(.012+.029*trim),grill);
      if(ax<.194&&abs(h-.527)<.059)colour=vec3(.627,.614,.551);
      if(ax<.029&&abs(h-.637)<.023)colour=vec3(.519);
      float lead=.087*(ax-.42)+.083*ax*ax;
      float gap=abs(h-waist+.224-lead);
      float edgeY=rear?.087:.061+.081*max(.0,ax-.453);
      if(ax>.426&&ax<wide-.044&&gap<edgeY){
        float tip=1.-gap/edgeY;
        colour=rear?vec3(.646,.032,.017):vec3(.718,.766,.754);
        colour*=.39+.57*tip;
        if(tip>.66&&ax<.594)colour+=vec3(.262);
      }
      if(abs(h-.357+ax*.056)<.014)colour+=vec3(.105);
      if(h>waist-.032)colour+=vec3(.089);
      if(h<.24+.063*smoothstep(.541,.786,ax))colour=vec3(.008);
    }
    hit=colour*(.47+.29*seed);
    farZ=d;
  }
  return farZ;
}
`
const interior=`
  float pitch=1.+floor(garage.w*.25)*.0625;
  float variant=mod(garage.w,4.);
  vec2 front=vec2(garage.x*2.57,fract(garage.y)*pitch);
  float row=floor(garage.y)+garage.z*91.;
  bool entry=variant>1.5;
  bool mesh=variant<.5;
  vec3 eye=normalize(transpose(mat3(viewMatrix))*vViewPosition);
  vec3 exteriorNormal=normalize(transpose(mat3(viewMatrix))*vNormal);
  vec3 along=normalize(cross(vec3(0.,1.,0.),exteriorNormal));
  float facing=max(.045,abs(dot(eye,exteriorNormal)));
  vec2 ray=-vec2(dot(eye,along),eye.y)/facing;
  vec2 aa=clamp(fwidth(garage.xy)*vec2(1.248,.491*pitch),vec2(.0007),vec2(.417));
  float height=pitch-(entry?.061:.246);
  float walk=ray.y>=0.?(height-front.y)/max(.0001,ray.y):(.058-front.y)/min(-.0001,ray.y);
  float span=garage.z*2.57;
  float flank=entry?max(.0,(ray.x>0.?span-front.x:front.x)/max(.001,abs(ray.x))):16.;
  float depth=clamp(min(walk,flank),.01,13.);
  float x=front.x+depth*ray.x;
  bool soffit=ray.y>0.&&walk<13.;
  vec3 daylight=min(vec3(.432),outgoingLight*.618)+vec3(.057,.061,.063);
  vec3 colour=vec3(.012,.013,.015);
  if(flank<min(walk,13.)){
    float y=front.y+flank*ray.y;
    float stripe=step(abs(y-1.03),.193);
    float joint=wire(flank,.052,3.022,aa.x+.012);
    vec3 paint=mix(vec3(.527,.55,.533),vec3(.661,.391,.064),stripe);
    colour=paint*daylight*(.891-.412*joint)*(.283+.717*exp(-depth*.507));
    colour*=.326+.674*smoothstep(.0,.706,y);
  }else if(soffit){
    float rib=wire(x,.132,.738,aa.x+.018*depth);
    float joint=wire(depth,.21,4.731,aa.y+.009*depth);
    float dd=abs(fract((depth-.893)*.214+.5)-.5)/.214;
    float dx=abs(fract((x-.476)*.195+.5)-.5)/.195;
    float strip=(1.-smoothstep(.059-aa.y,.104+aa.y,dd))*(1.-smoothstep(.747-aa.x,.798+aa.x,dx));
    vec3 lamp=vec3(1.,.944,.746);
    colour=daylight*(.267-.106*rib-.111*joint)*(.57+.43*exp(-depth*.42));
    colour+=lamp*(strip*.918+.112*exp(-1.74*dd-.68*dx));
  }else if(walk<13.){
    float stripe=wire(x,.08,2.57,aa.x+.027*depth);
    if(entry)stripe=wire(x,.111,span*.5,aa.x+.013*depth);
    colour=daylight*(.164+.309*stripe)*(.48+.52*exp(-depth*.42));
  }else if(entry){
    float y=front.y+depth*ray.y;
    float slot=abs(.5-fract(x*2./span));
    float post=smoothstep(.363,.485,slot);
    float marking=step(abs(y-1.093),.161);
    float lamp=step(abs(y-2.557),.067)*step(slot,.128);
    colour=vec3(.009,.012,.014)+vec3(.057,.057,.053)*post;
    colour=mix(colour,vec3(.184,.097,.024),post*marking);
    colour+=vec3(.694,.616,.475)*lamp;
    colour+=vec3(.013)*exp(-5.*abs(y-.667));
  }
  if(!entry&&depth>.596&&facing>.149){
    float slot=floor((front.x+ray.x*.596)/2.57);
    vec3 reflected=vec3(0.);
    float nearest=vehicle(reflected,front,ray,slot,row,depth,aa);
    nearest=vehicle(reflected,front,ray,slot+sign(ray.x),row,nearest,aa);
    if(nearest<depth)colour=reflected*(daylight+.061)*(.47+.53*exp(-nearest*.491));
  }
  if(!entry){
    float rail=wire(front.x,.038,1.713,aa.x);
    float baluster=mesh?wire(front.x,.012,.124,aa.x):wire(front.y,.021,.294,aa.y);
    float top=1.-smoothstep(1.14-aa.y,1.146+aa.y,front.y);
    float crossbar=1.-smoothstep(.023-aa.y,.031+aa.y,min(abs(front.y-1.129),abs(front.y-.236)));
    float fence=max(crossbar,max(rail,baluster)*top);
    vec3 steel=mesh?outgoingLight*.571:outgoingLight*.78;
    colour=mix(colour,steel+vec3(.014,.021,.023),fence);
  }
  outgoingLight=colour;
  #include <opaque_fragment>
`

export function parkingMaterial(mat){
  const wearing=mat.archDeck=new T.MeshLambertMaterial({
    vertexColors:true,normalMap:mat.path?.normalMap??null,normalScale:new T.Vector2(.245,.245)
  })
  wearing.customProgramCacheKey=()=> 'Exposed concrete wearing course'
  wearing.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 deckCoordinates;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      deckCoordinates=uv*3.12;
    `)
    s.fragmentShader='varying vec2 deckCoordinates;\n'+common+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=deckCoordinates;
      vec2 cell=floor(p/vec2(5.12,7.68));
      float value=garageHash(cell.x+cell.y*31.162);
      float u=wire(p.x,.026,5.12,max(.001,fwidth(p.x)));
      float v=wire(p.y,.022,7.68,max(.001,fwidth(p.y)));
      float stain=sin(.623*p.x+.213*p.y)+.31*sin(.239*p.y+sin(.682*p.x));
      float tyre=wire(p.x+sin(p.y*.34)*.12,1.26,6.847,max(.021,fwidth(p.x)));
      float aggregate=garageHash(floor(p.x*14.73)+floor(p.y*14.73)*33.43);
      diffuseColor.rgb*=.756+.046*value-.207*max(u,v)-.052*stain;
      diffuseColor.rgb*=1.-.059*tyre+.162*(aggregate-.5)*(1.-smoothstep(.016,.146,length(fwidth(p))));
    `).replace('#include <opaque_fragment>',`
      #include <opaque_fragment>
      gl_FragColor.a=.375;
    `)
  }
  const material=mat.archParking=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  material.customProgramCacheKey=()=> 'Auckland parking structure'
  material.onBeforeCompile=s=>{
    s.vertexShader='varying vec4 garage;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 scale=vec2(512.,128.);
      vec2 key=floor(uv/scale);
      garage=vec4(uv-key*scale,key);
    `)
    s.fragmentShader=common+s.fragmentShader.replace('#include <opaque_fragment>',interior)
  }
}
