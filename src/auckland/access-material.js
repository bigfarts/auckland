export const accessDetail=`
vec3 accessMaterial(vec2 xz,vec3 path,vec3 mask,float crack,float weather){
  float ink=clamp(mask.r*5.796,0.,1.);
  float kind=mask.b*255.;
  float fade=1.-smoothstep(.132,.544,length(fwidth(xz)));
  float age=flecks(xz*.226)+.34*flecks(xz*1.329);
  float soot=smoothstep(.56,.852,age);
  float lichen=smoothstep(.894,1.153,age+.136*weather);
  float dark=1.-.22*soot;
  vec3 finish=path;
  if(kind>12.8){
    vec2 st=xz*.914;
    vec3 mineral=stoneLayer(st,5.);
    float seed=clamp(.354+mineral.g*1.45,0.,1.);
    if(kind<23.){
      // Exposed aggregate in a warm cement binder.
      finish=mix(path*.844,mineral*vec3(.948,1.038,1.104),.416);
      finish*=.645+.52*seed;
      landSlope+=relief(st,4.)*.415;
    }else if(kind<43.){
      vec3 oxide=kind<33.?vec3(.71,.315,.197):vec3(.452,.433,.423);
      finish=mix(path,vec3(.292),.36)*oxide*(.784+.341*seed);
      finish*=.896+.17*flecks(xz*6.4);
      landSlope+=relief(st*.44,4.)*.242;
    }else{
      finish=texture2D(roadbed,binderUV(xz)).rgb*vec3(.313,.333,.331);
      finish*=.844+.233*seed;
      landSlope=relief(xz/4.65,0.)*.446;
    }
  }else finish*=vec3(.949,.93,.877);
  finish*=dark*(1.-ink*(.512+.127*fade))*(1.-crack*.241*soot);
  finish*=mix(vec3(1.),vec3(.719,.773,.544),lichen*.782);
  landRoughness=clamp(.921-.095*age+.171*ink,.67,.986);
  return finish;
}
`

// R contains the slab finish only where B is clear of private access,
// courts and wharf materials. G can vary between two paving types at
// their shared edge. Keep that transition in the same mineral palette.
export const publicPathFinish=`
  if(label>.745&&ids.b<.012&&ids.r<.188){
    float tone=ids.r*255.;
    float aged=flecks(xz*.397)+.328*flecks(xz*2.745);
    float stain=smoothstep(.713,1.19,aged+.116*soil+.13*stemShade);
    float poured=smoothstep(.08,1.51,tone);
    float cut=smoothstep(14.3,35.,tone);
    float change=clamp((9.6-tone)*.029,-.276,.203)*poured;
    // A replacement panel has a fresh coat of pale cement. Old pours
    // lose fines unevenly and show dark and light faces of the aggregate.
    float oldPour=smoothstep(3.5,12.,tone)*poured;
    float lime=flecks(xz*.114)+.438*flecks(xz*.792);
    float openStone=smoothstep(.43,1.12,.61*lime+.48*oldPour+.22*aged);
    float sheltered=smoothstep(.014,.501,stemShade);
    float wash=clamp(.34*stain+.63*cut+.77*sheltered,0.,1.);
    // Recover a local grass edge from the lower mips of the actual
    // footpath imprint. The dark band should end where an adjoining
    // driveway, paved shoulder or concrete forecourt meets the path.
    float border=0.;
    if(sharp>.83&&focusPatch.z>0.&&poured>.001){
      float level=log2(max(1.,float(textureSize(finePaint,0).x)*focusPatch.z*.419));
      vec3 across=textureLod(finePaint,fineUV+.5,level).rgb;
      border=(1.-smoothstep(.613,.974,across.g+across.r))*smoothstep(.83,.99,sharp);
    }
    vec3 paste=path*vec3(.813,.877,.963);
    vec3 stone=stoneLayer(xz*.761,7.);
    // Older pours lose the pale cement paste. Their darker, rounded
    // aggregate is strongest at the margin and in the roughest slabs.
    float washed=clamp(.48*openStone+.52*smoothstep(.411,1.066,.467*soil+.368*aged+.019*tone),0.,1.);
    vec2 sx=dFdx(xz),sy=dFdy(xz);
    float area=sx.x*sy.y-sx.y*sy.x;
    float footprint=sqrt(abs(area));
    float reliefWeight=1.-smoothstep(.012,.076,footprint);
    vec3 aggregate=stoneLayer(xz*.83,5.);
    float mineral=smoothstep(.115,.324,aggregate.g);
    float broken=smoothstep(.068,.152,stone.r);
    float speckle=clamp(.611+1.61*mineral+.932*broken,.517,2.117);
    paste*=.621+.394*aged+.847*stone.r;
    // Use the two measured stone scans at different scales. Separate
    // chips and pits before shading, then converge to the filtered mean.
    float inclusions=clamp(5.35*(aggregate.g-.201)+6.27*(stone.r-.065),-.744,1.77);
    float bruise=clamp(3.98*(stone.g-.044)+1.85*(aggregate.r-aggregate.g-.059),-.348,.624);
    float strength=reliefWeight*(.346+.523*washed);
    paste*=1.+strength*(inclusions+bruise);
    paste*=mix(vec3(.959,.984,1.012),vec3(.78,.759,.756),openStone);
    paste*=mix(vec3(1.),vec3(.49,.542,.405),wash*(.51+.32*soil));
    paste*=mix(vec3(1.),vec3(.661,.712,.564),stain*.718);
    paste*=mix(1.,.568+.377*speckle,washed*reliefWeight);
    paste*=1.+change-.189*washed-.384*cut;
    // Moisture and fines spread from open joints. Grey aggregate shows
    // through worn cement in clumps, especially beside the verge. Tie the
    // variation to the stone field so it stays in place as the camera moves.
    float soaking=smoothstep(.512,1.289,.626*aged+.412*lime+.176*soil);
    float edgePatina=border*(.31+.46*soaking+.312*mineral);
    float dried=mix(.184,.442,soaking)*smoothstep(.714,1.043,soil);
    float fissure=(1.-smoothstep(.024,.057,fracture.g))*reliefWeight*oldPour;
    paste*=1.-.213*cut*(1.-mineral)-fissure*(.397+dried);
    paste*=mix(vec3(1.),vec3(.528,.554,.418),edgePatina);
    paste*=mix(vec3(1.071,1.059,1.021),vec3(.893,.874,.863),oldPour);
    paste*=1.-.144*soaking*stain;
    landSlope+=relief(xz*.83,4.)*(.224+.537*washed+.22*fissure)*reliefWeight;
    // The chamfer and broom finish disturb reflected light even when
    // the concrete is wet. Recover a metric gradient from the mask.
    vec2 edge=dFdx(tone)*vec2(sy.y,-sy.x)+dFdy(tone)*vec2(-sx.y,sx.x);
    edge*=.00017*sign(area)/max(.0000007,abs(area));
    landSlope+=clamp(edge,vec2(-.139),vec2(.139));
    landRoughness=clamp(.811+.074*stain+.14*cut-.076*old-.092*inclusions*strength,.594,.988);
    return paste;
  }
`
