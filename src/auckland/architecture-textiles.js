// The fabric and the room use the same projected aperture in metres.
// Use the unperturbed projected pixel width for filtering. The gathered
// net compresses sharply at the tie and otherwise shimmers in motion.
export const windowTreatments=`
  float NdotL=dot(outM,sunVector);
  bool oldNet=!metalM&&!doorM&&opening.x>.82&&opening.y>.83&&dye>.763;
  bool vertical=metalM&&doorM&&dye>.663&&dye<=.904;
  bool venetian=dye<.271||metalM&&dye>.904;
  bool roller=dye<.394&&!venetian;
  float depthC=venetian?.064:roller?.081:oldNet?.107:.143;
  vec2 cloth=st+ray*depthC/opening;
  vec2 sunRay=vec2(dot(spanM,sunVector),sunVector.y)/max(.053,NdotL);
  vec2 screenPos=cloth+sunRay*depthC/opening;
  vec2 beamXY=smoothstep(vec2(0.),vec2(.045)+aa,vec2(.5)-abs(screenPos));
  float beam=beamXY.x*beamXY.y*sunlit*smoothstep(.001,.19,NdotL);
  if(sashM)beam*=.37+.63*smoothstep(.014,.037+aa.y,abs(screenPos.y));
  float fine=1.-smoothstep(.006,.054,pix);
  float phase=(48.+16.*seed)*opening.x;
  float fold=1.,fabric=0.,translucency=.923;
  float scrim=0.;
  vec3 linen=mix(vec3(.087,.085,.077),vec3(.223,.211,.198),seed);
  if(weave<.133)linen*=vec3(.532,.629,.682);
  if(venetian){
    // Top-down Venetian with a powder-coated bottom rail and two lifts.
    float height=cloth.y*opening.y;
    float pitchM=weave<.326?.0254:weave<.613?.0381:.0508;
    float rho=fract((height-.5*opening.y)/pitchM);
    float soft=smoothstep(.16,.918,aa.y*opening.y/pitchM);
    float edge=(.516-seed*.963)*opening.y;
    float coverage=.713+.19*weave;
    float slat=mix(smoothstep(.03,.124,rho)*(1.-smoothstep(coverage-.064,coverage+.064,rho)),coverage-.064,soft);
    float blind=smoothstep(edge-pix,edge+pix,height);
    float foot=1.-smoothstep(.009,.012+pix,abs(height-edge));
    fabric=max(foot,blind*slat);
    fold=mix(.512+.483*rho,.753,soft);
    linen=mix(vec3(.131,.115,.091),vec3(.204,.209,.201),weave);
    float lift=1.-smoothstep(.002,.005+pix,abs(abs(cloth.x)-.322)*opening.x);
    fold=mix(fold,.588,foot);
    fold*=1.-.254*lift*fine;
    translucency=.872;
  }else if(vertical){
    // The stack is drawn to the return at one side of a ranch slider.
    float run=(seed>.5?cloth.x:-cloth.x)*opening.x;
    float q=fract(run/.1016);
    float soft=smoothstep(.018,.073,aa.x*opening.x);
    float edge=opening.x*(.291-.818*weave);
    float vane=mix(smoothstep(.001,.051,q)*(1.-smoothstep(.902,.938,q)),.89,soft);
    fabric=vane*smoothstep(edge-pix,edge+pix,run);
    fold=mix(.566+.49*q,.788,soft);
    linen=mix(vec3(.121,.104,.091),vec3(.192,.179,.169),dye);
    translucency=.748;
  }else if(roller){
    float draw=(cloth.y-(.448-.876*seed))*opening.y;
    fabric=smoothstep(-pix,pix,draw);
    float hem=1.-smoothstep(.007,.008+pix,abs(draw-.012));
    float stitch=1.-smoothstep(.001,.002+pix,abs(draw-.031));
    fold=.896-.352*hem-.169*stitch*fine;
    linen*=weave<.27?.786:1.15;
    translucency=.969;
  }else if(oldNet){
    // Material lines following a gathered net fan out at the spring rod.
    // The curved hem is a quadrant of a tensioned section ending in the
    // tie. Below it a short, separate tail hangs clear of the lower pane.
    float across=abs(cloth.x+.011*(seed-.5));
    float down=.5-cloth.y;
    float anchor=.423+.039*weave;
    float drop=.52+.18*seed+.047*(weave-.5)*sign(cloth.x);
    float t=clamp(down/drop,0.,1.);
    float q=sqrt(max(.00001,1.-t*t));
    float arc=anchor-(anchor-.107*weave)*q;
    float tail=anchor-.077*smoothstep(.013,.345,down-drop);
    float edge=down<drop?arc:tail;
    float dist=(across-edge)*opening.x;
    float hem=1.-smoothstep(.012,.017+pix,abs(dist-.011));
    float compression=max(.171,q);
    float seam=phase*(across-edge)/compression;
    float attenuation=1.-smoothstep(.012,.063,pix/compression);
    float wave=sin(seam+.721*sin(seam*.487)+.237*down);
    float crease=attenuation*(.247*wave+.051*sin(seam*2.31+.519));
    float weight=.72+.262*hem;
    float band=1.-smoothstep(.011,.017+pix,abs(down-drop)*opening.y);
    fabric=smoothstep(-pix,pix,dist)*(weight+.139*crease);
    fold=.832+crease-.152*band;
    linen=mix(vec3(.212,.224,.223),vec3(.318,.289,.253),seed);
    translucency=.683;
  }else{
    float gather=smoothstep(.09,.6,abs(cloth.y-.141));
    float edgeM=abs(cloth.x-.164*(dye-.493))+.043*(1.-gather);
    float centreM=.027+.437*weave;
    float seam=phase*(edgeM-centreM);
    float wave=sin(seam+.684*sin(seam*.713)+.273*cloth.y);
    float hem=1.-smoothstep(.016,.018+pix,abs((edgeM-centreM)*opening.x-.017));
    fold=.731+fine*(.237*wave+.067*sin(seam*2.41+.783))-.16*hem;
    fabric=smoothstep(centreM-aa.x,centreM+aa.x,edgeM);
    if(dye<.627){
      // A second plane of gauze moves between the viewer and the drawn
      // curtains. It catches indirect light without hiding the room.
      float sheer=st.x+ray.x*.062/opening.x;
      scrim=.311+.133*fine*sin(sheer*121.37*opening.x);
    }
  }
  vec3 clothLight=linen*fold*(.512+.184*sunlit+.601*beam);
  colour=mix(colour,clothLight,fabric);
  colour=mix(colour,vec3(.127,.124,.118)*(.821+.566*beam),scrim);
`
