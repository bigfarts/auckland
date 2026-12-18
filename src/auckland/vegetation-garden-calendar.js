// Deciduous beds and raised garden flowers vary with the same Auckland
// calendar as the tree canopy. Timing is indicative, not an observation
// for a particular garden. NZPCN documents the summer agapanthus, flax
// and toetoe spikes. Scarlet sage follows Auckland Botanic Gardens.
// Mophead blooms hang on as dry bracts until pruning (Tui garden guide).
import {clamp} from './world.js'
import {kawakawaLight} from './vegetation-kawakawa.js'
import {underleafLight} from './vegetation-underleaf-light.js'

export const habit={
  agapanthus:1,mophead:2,scarlet:3,pairedLeaves:4,plume:5,flax:6,
  camellia:7,meyer:8,citrusBloom:9,karamu:10,hebe:11,crane:12,cordyline:13
}

// A stalk or flower opens from its attachment to the plant. Keep each
// attachment identical across its faces, the three levels and the sun
// pass. Pack its local coordinates into the existing two float UVs so
// an ordinary unmarked frond doesn't need another vertex attribute.
// Each coordinate is 9 bits. The original UVs keep 6 bits per axis.
const quantise=x=>clamp(Math.round(x),0,511)
export function seasonalPart(g,from,kind,anchor){
  const x=quantise(anchor.x*40+256),z=quantise(anchor.z*40+256),y=quantise(anchor.y*40+60)
  const uBase=kind*32768+x,vBase=z*512+y
  for(let j=from;j<g.uv.length;j+=2){
    const u=g.uv[j]<0?0:1+Math.round(62*clamp(g.uv[j],0,1))
    const v=Math.round(63*clamp(g.uv[j+1],0,1))
    g.uv[j]=-uBase-u*512
    g.uv[j+1]=vBase+v*262144
  }
}

const calendar=`
uniform float gardenDay;
float gardenWindow(vec4 edges,float d){
  return smoothstep(edges.x,edges.y,d)*(1.-smoothstep(edges.z,edges.w,d));
}
`

// Anchor all marked vertices together, including their shadow, and do
// not collapse the supporting woody stem when last year's heads dry.
const growth=`
  float bloom=1.;
  if(uv.x<=-32768.){
    float habit=floor(-uv.x/32768.);
    vec3 anchor=(vec3(mod(-uv.x,512.),mod(uv.y,512.),mod(floor(uv.y/512.),512.))
      -vec3(256.,60.,256.))*.025;
    leafUV=vec2((mod(floor(-uv.x/512.),64.)-1.)/62.,floor(uv.y/262144.)/63.);
    vec2 root=floor((modelMatrix*instanceMatrix[3]).xz*2.+.5);
    float phase=fract(dot(fract(root*vec2(.1031,.11369)),vec2(6.731,8.731)));
    float delay=fract(dot(anchor,vec3(.712,.217,.541)));
    // Put summer in the middle of the period, uninterrupted in January.
    float offset=24.*(phase-.5)+19.*(delay-.5);
    float d=mod(gardenDay+182.5+offset,365.)-182.5;
    float faded=0.;
    if(habit==1.){
      bloom=gardenWindow(vec4(-48.,-9.,63.,101.),d);
      faded=smoothstep(56.,86.,d);
    }else if(habit==2.){
      bloom=gardenWindow(vec4(-67.,-18.,132.,169.),d);
      faded=smoothstep(62.,124.,d);
    }else if(habit==3.){
      bloom=gardenWindow(vec4(-117.,-76.,112.,155.),d);
      faded=smoothstep(108.,157.,d);
    }else if(habit==4.){
      bloom=gardenWindow(vec4(-119.,-73.,131.,170.),d);
      faded=smoothstep(98.,153.,d);
    }else if(habit==5.){
      // Older seed heads persist above the tussock over winter.
      float t=mod(d+109.,365.);
      bloom=delay<.32?.786:mix(.387,1.,gardenWindow(vec4(0.,49.,317.,365.),t));
      faded=1.-gardenWindow(vec4(0.,31.,97.,163.),t);
    }else if(habit==6.){
      faded=1.-gardenWindow(vec4(-98.,-39.,18.,78.),d);
    }else if(habit==7.){
      bloom=gardenWindow(vec4(96.,146.,277.,316.),mod(d+365.,365.));
    }else if(habit==8.){
      // Most Meyer lemons ripen in winter and spring, but a few
      // persist through summer in a sheltered Auckland garden.
      float growing=mod(d+365.,365.);
      bloom=delay<.194?.913:gardenWindow(vec4(17.,152.,316.,357.),growing);
      #ifdef USE_COLOR
        float ripe=delay<.194?1.:smoothstep(107.,184.,growing);
        vColor.rgb*=mix(vec3(.151,.554,1.197),vec3(1.),ripe);
      #endif
    }else if(habit==9.){
      bloom=gardenWindow(vec4(-64.,-21.,39.,76.),d);
    }else if(habit==10.){
      // NZPCN records most C. robusta fruit in April and May. Only a
      // subset of the stand bears fruit. Maintain the same plants as
      // the camera moves. Neighbouring clusters ripen independently.
      float growing=mod(d+365.,365.);
      bloom=phase<.513?gardenWindow(vec4(41.,78.,145.,199.),growing):0.;
      #ifdef USE_COLOR
        vColor.rgb*=mix(vec3(.131,.783,1.214),vec3(1.),smoothstep(63.,103.,growing));
      #endif
    }else if(habit==12.){
      // Bird of paradise flowers mostly through winter and spring,
      // with the last spathes persisting into the first summer weeks.
      bloom=gardenWindow(vec4(124.,173.,353.,399.),mod(d-49.,365.)+49.);
    }else if(habit==13.){
      // Tī kōuka flowers open in spring. Pale fruit lingers into
      // late summer. Retain the evergreen leaves through winter.
      bloom=gardenWindow(vec4(-112.,-69.,39.,94.),d);
      faded=.69*smoothstep(11.,74.,d);
    }else{
      // White and rose Wiri hebes flower in late spring or summer.
      // A few spikes open again in autumn, especially on rose forms.
      float rose=smoothstep(.592,.691,phase);
      float summer=gardenWindow(vec4(-78.,-42.,14.,47.),d-16.*rose);
      float autumn=gardenWindow(vec4(67.,98.,124.,151.),d-7.*rose);
      bloom=max(summer,delay<.224+.294*rose?autumn:0.);
      #ifdef USE_COLOR
        float petals=smoothstep(.217,.391,vColor.g);
        vColor.rgb*=mix(vec3(1.),vec3(.648,.114,.387),rose*petals);
      #endif
    }
    transformed=mix(anchor,transformed,bloom);
    #ifdef USE_COLOR
      float light=dot(vColor.rgb,vec3(.312,.544,.144));
      vec3 dried=habit==4.?vec3(1.58,.911,.286):habit==6.?vec3(.686,.456,.307):
        habit==5.?vec3(.789,.536,.297):vec3(.809,.581,.382);
      vColor.rgb=mix(vColor.rgb,dried*light,faded);
    #endif
  }
`

export function seasonalGarden(s,mat){
  kawakawaLight(s)
  underleafLight(s)
  s.uniforms.gardenDay=mat.weather?.canopyDay||{value:46}
  s.vertexShader=calendar+s.vertexShader
    .replace('leafUV=uv;','leafUV=uv;\n'+growth)
    .replace('#include <clipping_planes_vertex>',`
      if(bloom<.006)gl_Position=vec4(0.,0.,-2.,1.);
      #include <clipping_planes_vertex>
    `)
}
