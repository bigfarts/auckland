// Shop bays span different widths and heights, and recessed entrances
// contain angled side panels. Trace in one room coordinate system for
// every panel in a tenancy. Projection onto the actual glass normal is
// reserved for reflections.
export const roomRay=`
    vec2 pitch=house?vec2(.438,.343):vec2(.464,.318);
    vec2 ray=travel*pitch;
    float back=1.;
    float inset=abs(shopEntry.x);
    bool realFront=shopEntry.y>63.;
    float entrance=shopEntry.y-(realFront?64.:0.);
    if(retail){
      // Derive metres per texture unit before applying the foreshortening.
      // View-space differences retain precision far from the map origin.
      vec3 dx=transpose(mat3(viewMatrix))*dFdx(vViewPosition);
      vec3 dy=transpose(mat3(viewMatrix))*dFdy(vViewPosition);
      vec2 du=-vec2(dot(dx,Uworld),dot(dy,Uworld));
      vec2 dv=vec2(dx.y,dy.y);
      vec2 width=max(vec2(.000001),vec2(length(du),length(dv)));
      vec2 grad=vec2(length(vec2(dFdx(pane.x),dFdy(pane.x))),
                     length(vec2(dFdx(pane.y),dFdy(pane.y))));
      float slope=dot(du,vec2(dFdx(inset),dFdy(inset)))/max(.00000001,dot(du,du));
      slope=clamp(slope,-.992,.992);
      float normalRun=sqrt(1.-slope*slope);
      pitch=clamp(grad/(width*vec2(normalRun,1.)),vec2(.311,.242),vec2(1.439,.627));
      vec3 axisU=Uworld*normalRun+Nworld*slope;
      vec3 axisN=Nworld*normalRun-Uworld*slope;
      float along=dot(axisN,eyeM);
      float divisor=max(.041,abs(along));
      back=along/divisor;
      ray=-vec2(dot(eyeM,axisU),eyeM.y)*pitch/divisor;
    }
    float frontage=retail?max(mod(salt,64.),1.):2.;
    float halfWidth=frontage*.5;
    float depth=retail?3.897+2.493*key:4.24;
    vec2 room=vec2(retail?pane.x-halfWidth:mod(pane.x+mod(salt,2.),2.)-1.,point.y-.5);
    vec2 reach=(vec2(halfWidth,.478)-room*sign(ray))/max(abs(ray),vec2(.00018));
    float stop=(back>=0.?depth-inset:inset)/max(.0001,abs(back));
    float path=clamp(min(reach.x,reach.y),0.,stop);
    vec2 wall=room+path*ray;
    float journey=inset+path*back;
`

export const retailCeiling=`
      // Light fittings are spaced in metres. A dim pool surrounds a
      // recessed downlight, while office strips sit in a square grid.
      bool warmRoom=form==18.||form==19.||form==30.||form==22.||(form>=41.&&form<44.);
      bool downlights=warmRoom||key<.354;
      vec2 period=downlights?vec2(1.931,1.894):vec2(1.812,2.416);
      vec2 lampWorld=vec2(wall.x/pitch.x,journey);
      vec2 offsetM=lampWorld/period+vec2(.371*key,0.);
      vec2 sourceM=abs(fract(offsetM)-.5)*period;
      float aaM=clamp(length(fwidth(lampWorld))*.353,.004,.287);
      vec2 halfLight=downlights?vec2(.071):key>.691?vec2(.519,.087):vec2(.243,.216);
      vec2 deltaM=sourceM-halfLight;
      float lampDist=downlights?length(sourceM)-.087:max(deltaM.x,deltaM.y);
      float bezel=band(.027-lampDist,aaM);
      float activeLamp=roomKey(floor(offsetM)+salt);
      lamp=band(-lampDist,aaM)*smoothstep(.033,.104,activeLamp);
      float glow=1./(1.+dot(sourceM,sourceM)*(downlights?8.56:4.92));
      vec2 gridM=abs(fract(lampWorld/.604)-.5)*.604;
      float groove=downlights?0.:band(.007-min(gridM.x,gridM.y),aaM);
      groove*=1.-smoothstep(.019,.074,aaM);
      float corner=smoothstep(.009,.429,min((halfWidth-abs(wall.x))/pitch.x,depth-journey));
      vec3 bulb=warmRoom?vec3(1.,.755,.467):vec3(.92,.942,.914);
      float soffit=mix(.011,.044,corner)*(warmRoom?.542:1.);
      vec3 lining=bulb*(soffit*(1.-.38*groove)+glow*.019-bezel*.016+lamp*.617);
      roomLight=mix(roomLight,max(vec3(.002),lining),ceiling);
`

export const retailFloor=`
      vec2 floorM=vec2(wall.x/pitch.x,journey);
      bool boards=warmRoom&&form!=30.||form==27.||form==20.;
      vec2 tiles=floorM/(boards?vec2(.178,1.448):vec2(.553));
      if(boards)tiles.y+=floor(tiles.x)*.617;
      vec2 joints=abs(fract(tiles+.5)-.5);
      vec2 seam=boards?vec2(.008,.0017):vec2(.0056);
      vec2 smoothness=clamp(fwidth(tiles)*.35,vec2(.002),vec2(.25));
      float mortar=reveal(joints-seam,smoothness);
      float pattern=roomKey(floor(tiles+.5)+salt);
      float tileTone=(boards?.871:.937)+(pattern-.5)*(boards?.236:.094);
      float tiling=mix(tileTone*(.658+.342*mortar),.872,smoothstep(.021,.122,max(aa.x,aa.y)));
      float counterShade=.454+.546*smoothstep(.081,.914,abs(journey-nearZ));
      float wallContact=.367+.633*smoothstep(.009,.497,min((halfWidth-abs(wall.x))/pitch.x,depth-journey));
      vec3 floorTile=boards?vec3(.091,.06,.039):mix(vec3(.041,.038,.031),vec3(.063,.063,.061),key);
      vec3 floorLight=floorTile*(.873+.283*glow)*wallContact*counterShade*tiling;
      // Low-sheen highlights from the lamps remain fixed on the floor
      // when the viewer walks along the side of a display case.
      float bounce=.951/max(.001,abs(ray.y));
      vec2 hit=floorM+bounce*vec2(ray.x/pitch.x,back);
      vec2 reflectM=abs(fract(hit/period+vec2(.371*key,0.))-.5)*period;
      vec2 radial=max(vec2(0.),reflectM-halfLight*.892);
      float spec=1./(1.+dot(radial,radial)*14.);
      float roomBounds=min(halfWidth/pitch.x-abs(hit.x),depth-hit.y);
      floorLight+=bulb*spec*smoothstep(-.246,.422,roomBounds)*(boards?.019:.029);
      if(entrance>=0.){
        float matX=abs((wall.x+halfWidth-entrance)/pitch.x);
        float matY=abs(journey-.893);
        float runner=reveal(vec2(.624-matX,.471-matY),vec2(aaM));
        floorLight=mix(floorLight,vec3(.011,.01,.009),runner);
      }
      roomLight=mix(roomLight,floorLight,floorHit);
`
