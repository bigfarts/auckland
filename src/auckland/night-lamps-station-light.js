// The deck is a broad secondary source under an open-sided shelter.
// Integrate a cosine-weighted patch rather than lighting the back wall
// with the hard cut-off of the lamp itself. Normalise by mounting height
// so a mast has a wider, weaker return than a short under-canopy strip.
export const platformReturn=`
vec3 deckReturn(vec2 radius,float drop,vec3 n,vec3 film,bool mast){
  float edge=smoothstep(-.238,-.095,drop)*(1.-smoothstep(1.07,1.37,drop));
  float radial=radius.x*radius.x+radius.y*radius.y;
  edge*=1.-smoothstep(.381,.891,n.y);
  edge*=1.-smoothstep(.563,mast?1.14:1.91,radial);
  vec3 deck=vec3(-radius.x,-max(.059,1.-drop),-radius.y);
  float width=1./(1.+dot(deck,deck));
  float proj=dot(deck,n)*sqrt(width);
  float area=.5*(proj+sqrt(proj*proj+.448*width));
  vec3 base=clamp(film,.008,.314);
  vec3 tint=base+.146*sqrt(base);
  return tint*(edge*width*area*(mast?.151:.367));
}
`

// One continuous finite source per built section. The eighth field of
// a handrail instance is its signed rise per horizontal metre. Shearing
// the volume preserves coverage at steep flights without exposing the
// underside of the stairs or the platform below an overpass.
export const railVertex=`
#ifdef ENTRY_LIGHTS
  if(kind==40.){
    if(d>162.){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }
    vec3 p=fixture.xyz;
    vec2 along=vec2(-direction.y,direction.x);
    float u=position.z*(h*.5+2.264)*1.227;
    float a=1.277+position.x*2.421;
    p.xz+=direction.xy*a+along*u;
    float extra=2.245*abs(direction.w);
    p.y+=u*direction.w+.45+extra+position.y*(2.16+2.*extra);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    spectrum=vec3(.963,.982,.994)*(1.-smoothstep(97.,162.,d));
    emitter=fixture;
    aim=direction;
    return;
  }
#endif
`

export const railFragment=`
#ifdef ENTRY_LIGHTS
  if(kind==40.){
    vec2 along=vec2(-aim.y,aim.x);
    float u=dot(v.xz,along);
    float f=dot(v.xz,aim.xy);
    float l=clamp(u,-h*.5,h*.5);
    float y=l*aim.w-v.y;
    float gap=abs(u-l);
    if(gap>2.02||f<-.248||f>3.14||y<-.27||y>1.46)discard;
    vec4 film=textureLod(lampScene,uv,0.);
    if(abs(film.a-.775)<.027||abs(film.a-.625)<.012)discard;
    vec3 N=litNormal(uv,ray,z);
    vec2 horizontal=along*(l-u)-aim.xy*f;
    vec3 L=vec3(horizontal.x,y,horizontal.y);
    float rr=f*f+y*y+.042;
    // Integral over a finite strip. Adjacent sections add up to a
    // continuous profile even at the cut between two stream blocks.
    vec2 ends=vec2(.5*h-u,.5*h+u);
    vec2 projected=ends*inversesqrt(ends*ends+rr);
    float mask=.5*(projected.x+projected.y);
    mask*=smoothstep(-.248,.033,f)*(1.-smoothstep(2.08,3.14,f));
    mask*=smoothstep(-.27,.106,y)*(1.-smoothstep(1.19,1.46,y));
    mask*=1.-smoothstep(1.013,2.02,gap);
    float nl=max(0.,dot(N,L)*inversesqrt(rr+gap*gap));
    // A diffusing insert throws light inward. The low reflected term
    // returns a small amount of tread light to risers and metalwork.
    float beam=.58+.42*smoothstep(-.021,.77,f);
    float direct=(.076+.512*nl)*beam/(1.+.671*rr);
    float riser=abs(dot(N.xz,along));
    float bounce=.024+.037*max(0.,-N.y)+.049*riser;
    vec3 albedo=clamp(film.rgb,.004,.69);
    float luma=dot(albedo,vec3(.213,.715,.072));
    albedo=albedo*(.753+.179/(.142+luma))+.023*(1.-smoothstep(.0,.061,luma));
    gl_FragColor=vec4(albedo*spectrum*mask*(direct+bounce),1.);
    return;
  }
#endif
`
