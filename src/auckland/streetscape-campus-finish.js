// Two grids meet on Alfred Street. Bricks along Albert Park and stone on
// the Princes side follow Old Arts. The library and science courts follow
// the Symonds Street buildings. Derivatives keep fine joints stable in
// aerial views. B values are shared with streetscape-campus-paving.js.
export const campusFinish=`
  if(ids.r>.067&&ids.r<.096&&label>.867&&ids.b>.26
      &&xz.x>1484.&&xz.x<2185.&&xz.y> -846.&&xz.y< -201.){
    constructed=1.;
    hardstand=1.;
    float family=(ids.b*255.-74.)/28.;
    if(family<.5){
      vec2 uv=binderUV(xz);
      vec3 chip=texture2D(roadbed,uv).rgb;
      sealedTar=.84;
      landRoughness=.874;
      landSlope*=.58;
      vec3 fleck=stoneLayer(xz*.573,4.);
      float grain=.832*chip.r+.168*dot(fleck,vec3(.31,.57,.12));
      return grain*vec3(.293,.296,.282)*(.79+.38*old)*(1.-.256*crack*soil);
    }
    bool brick=family>2.5&&family<3.5;
    bool grid=label>.923;
    vec2 basis=grid?vec2(.765159,.643842):vec2(.933175,.359423);
    vec2 p=xz-(grid?vec2(1707.9,-507.85):vec2(1743.1,-683.85));
    vec2 q=vec2(dot(p,basis),dot(p,vec2(-basis.y,basis.x)));
    if(family>4.5){
      // Short synthetic pile, with a slight directional change where
      // neighbouring rolls were laid down in the opposite direction.
      float band=.951+.045*mod(floor((q.x+31.66)/3.682),2.);
      vec3 pile=stoneLayer(q*.472,4.);
      landRoughness=.945;
      landSlope*=.824;
      return vec3(.033,.104,.037)*band*(.66+1.94*pile.g)*(.923+.13*old);
    }
    vec2 span=brick?vec2(.222,.113):family>3.5?vec2(.606,.401):
      family>1.5?vec2(.483,.322):vec2(1.54,1.54);
    vec2 pixel=max(fwidth(q),vec2(.000001));
    vec2 tile=q/span;
    if(brick||family>1.5)tile.x+=mod(floor(tile.y),2.)*.5;
    vec2 inner=(.5-abs(fract(tile)-.5))*span;
    float joint=brick?.0042:family<1.5?.0055:.0033;
    vec2 seam=1.-smoothstep(joint-.54*pixel,joint+.54*pixel,inner);
    seam*=1.-smoothstep(span*.11,span*.63,pixel);
    float border=max(seam.x,seam.y);
    float tone=fract(dot(fract(floor(tile)*vec2(.1031,.11369)),vec2(24.2471,19.19)));
    vec3 tintBlock=brick?vec3(.57,.292,.218):family>3.5?vec3(.796,.903,.983):
      family>1.5?vec3(.441,.514,.562):vec3(.958,1.118,1.29);
    float wobble=(tone-.5)*(brick?.38:.139)*(1.-smoothstep(.117,.736,length(pixel)));
    vec3 coat=stoneLayer(xz/2.236,9.)*tintBlock;
    coat*=(.818+.228*old+.069*soil+wobble)*(1.-.221*crack*soil);
    landRoughness=.774+.106*soil+.108*border;
    landSlope+=vec2(seam.x,seam.y)*sign(fract(tile)-.5)*.102;
    return coat*(1.-.553*border);
  }
`
