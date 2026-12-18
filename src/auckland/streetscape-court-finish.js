// RGB roles in the supplemental ground mask. Red controls worn line
// coverage, green separates white from school-court yellow, blue selects
// a pigment family from the median LINZ survey colour. The larger reserve
// and harbour masks use either much higher green or zero red here.
export const pitchFinish=`
  if(ids.r>.028&&ids.r<.184&&label>.739&&label<.835&&ids.b>.258){
    constructed=1.;
    hardstand=1.;
    float family=(ids.b*255.-72.)/16.;
    vec3 pigment;
    if(family<.5)pigment=vec3(.072,.079,.078);
    else if(family<1.5)pigment=vec3(.133,.143,.145);
    else if(family<2.5)pigment=vec3(.259,.263,.249);
    else if(family<3.5)pigment=vec3(.029,.083,.054);
    else if(family<4.5)pigment=vec3(.063,.147,.094);
    else if(family<5.5)pigment=vec3(.021,.129,.049);
    else if(family<6.5)pigment=vec3(.012,.071,.156);
    else if(family<7.5)pigment=vec3(.023,.115,.237);
    else if(family<8.5)pigment=vec3(.026,.149,.152);
    else if(family<9.5)pigment=vec3(.196,.056,.032);
    else pigment=vec3(.183,.191,.096);
    float ink=clamp((ids.r*255.-11.)/32.,0.,1.);
    float yellow=clamp((208.-label*255.)/max(16.*ink,1.),0.,1.);
    vec3 chalk=mix(vec3(.754,.745,.684),vec3(.788,.486,.081),yellow);
    vec3 gritCoat=stoneLayer(xz*.835,4.);
    float fleck=clamp(.65+gritCoat.r*1.46,.684,1.28);
    float fade=clamp(.097*(soil-.24)+.062*old,0.,.24);
    if(family>2.5)fade*=.43;
    vec3 coat=mix(pigment,vec3(.371,.366,.339),fade);
    coat=mix(coat,chalk,ink*(.792+.136*fleck-.173*soil));
    landSlope*=.773;
    landRoughness=.836+.084*soil-.071*ink;
    return coat*fleck*(1.-crack*.31*soil)*(.821+.238*old);
  }
`
