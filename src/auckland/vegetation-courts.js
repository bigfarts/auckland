// Register formal flower beds, hard surfaces and water features in a
// common metre frame. Positions follow the OSM pond rings and the 2024
// LINZ colour survey. The pond still uses the measured level at runtime.
export const albert={x:1617.15,z:-642.8,angle:.371}
export const winter={x:2146.9,z:437.6,angle:-.464}
export function formalGarden({x,z}){
  if(Math.abs(x-albert.x)<.48&&Math.abs(z-albert.z)<.48)return albert
  if(Math.abs(x-winter.x)<.48&&Math.abs(z-winter.z)<.48)return winter
}
export function gardenPoint(frame,u,v){
  const c=Math.cos(frame.angle),s=Math.sin(frame.angle)
  return [frame.x+c*u-s*v,frame.z+s*u+c*v]
}

// The excavated yard on the south side of Maungarei is inside the
// reserve boundary. Mask its service court and loose stone stock area.
function quarry(g){
  const area=(fill,p)=>{
    g.beginPath()
    for(let j=0;j<p.length;j+=2)g.lineTo(p[j],p[j+1])
    g.fillStyle=g.strokeStyle=fill
    g.fill()
    if(fill==='#00c456'){
      g.save()
      g.lineJoin='round'
      for(const [w,t] of [[6.26,.151],[4.377,.213],[2.713,.361],[1.714,.593],[.918,.773]]){
        g.lineWidth=w;g.globalAlpha=t;g.stroke()
      }
      g.restore()
    }
  }
  area('#00c4b1',[8448,4317,8455,4307,8474,4299,8487,4302,8517,4302,
    8527,4311,8530,4324,8542,4331,8557,4337,8574,4354,8570,4371,
    8567,4385,8557,4381,8547,4384,8548,4379,8527,4370,8518,4351,
    8508,4347,8493,4353,8477,4349,8461,4351,8452,4344])
  area('#00c456',[8415,4297,8423,4288,8434,4291,8441,4299,8459,4294,
    8476,4304,8469,4312,8478,4324,8465,4326,8469,4338,8459,4346,
    8441,4343,8441,4336,8426,4327,8420,4319])
}

// A red-brown asphalt ring with four radial aisles. Keep grass around
// the curved planting beds, especially in the gaps between bench pads.
function park(g){
  const path='#00c411'
  const arc=(a,b,gap,fill)=>{
    const da=Math.asin(gap/a),db=Math.asin(gap/b)
    g.beginPath()
    g.arc(0,0,b,db,Math.PI*.5-db)
    g.arc(0,0,a,Math.PI*.5-da,da,true)
    g.closePath()
    g.fillStyle=fill
    g.fill()
  }
  g.beginPath()
  g.arc(0,0,23.598,0,Math.PI*2)
  g.fillStyle=path
  g.fill()
  for(let j=0;j<4;j++){
    arc(12.316,18.063,1.741,'#002000')
    arc(13.371,16.872,2.719,'#000bcf')
    g.rotate(Math.PI*.5)
  }
}

function garden(g){
  g.fillStyle='#00c42a'
  g.fillRect(-35.576,-15.807,71.152,31.238)
  g.beginPath()
  g.arc(0,10.24,9.433,0,Math.PI)
  g.fill()
  g.fillStyle='#002000'
  g.beginPath()
  g.arc(0,10.24,2.744,0,Math.PI*2)
  g.fill()
  for(const a of [0,Math.PI*.5]){
    g.beginPath()
    g.arc(0,10.24,7.818,a+.072,a+Math.PI*.5-.125)
    g.arc(0,10.24,5.727,a+Math.PI*.5-.168,a+.105,true)
    g.fill()
  }
}

export function gardenCourts(g,b,pad){
  const {cx,cz}=b,r=b.size*.5+pad
  if(Math.abs(cx-1571.34)<r+14&&Math.abs(cz+526.5)<r+14){
    g.save()
    g.beginPath()
    g.arc(1571.339,-526.504,12.106,0,2*Math.PI)
    g.fillStyle='#00c411'
    g.fill()
    g.restore()
  }
  if(Math.abs(cx-8495)<r+82&&Math.abs(cz-4336)<r+51){
    g.save()
    quarry(g)
    g.restore()
  }
  for(const frame of [albert,winter]){
    const extent=r+(frame===albert?26:42)
    if(Math.abs(cx-frame.x)>extent||Math.abs(cz-frame.z)>extent)continue
    g.save()
    g.translate(frame.x,frame.z)
    g.rotate(frame.angle)
    if(frame===albert)park(g)
    else garden(g)
    g.restore()
  }
}

export const gardenFinish=`
  if(label>.713&&ids.r<.009&&ids.b>.273&&abs(xz.x-8495.)<89.&&abs(xz.y-4336.)<56.){
    vec2 uv=binderUV(xz);
    float edge=flecks(xz*.354)+.33*flecks(xz*3.867);
    float grain=flecks(xz*1.367)+.27*flecks(xz*15.73);
    vec3 base=texture2D(roadbed,uv).rgb*vec3(.421,.454,.412);
    vec3 mixin=stoneLayer(xz*.627,5.)*vec3(.428,.349,.256);
    float yard=smoothstep(.366,.651,ids.b+.146*(edge-.637)+.193*(grain-.627));
    landSlope=mix(relief(xz*.627,4.),relief(uv,0.)*.62,yard);
    landRoughness=.876;
    return mix(mixin,base,yard)*(.611+.316*edge+.32*grain);
  }
  if(label>.713&&label<.829&&ids.r<.011&&ids.b>.038&&ids.b<.213){
    vec2 lane=xz-vec2(1617.15,-642.8);
    vec2 band=xz-vec2(1571.339,-526.504);
    if(dot(lane,lane)<573.||dot(band,band)<155.){
      vec2 uv=binderUV(xz);
      vec3 asphalt=texture2D(roadbed,uv).rgb;
      float foot=length(lane);
      float worn=flecks(xz*.249)+.421*flecks(xz*1.837);
      float sweep=1.-smoothstep(.033,.161,abs(foot-5.12));
      vec3 red=weatheredChip(xz,uv,asphalt*vec3(.369,.226,.212),fracture,1.,0.);
      red*=.796+.281*worn-.165*sweep;
      landSlope=relief(uv,0.)*.713;
      landRoughness=.858;
      return red;
    }
    vec2 court=xz-vec2(2146.9,437.6);
    if(dot(court,court)<1742.){
      vec2 uv=mat2(.894273,.447525,-.447525,.894273)*court;
      vec2 slabs=uv/vec2(.761,.743);
      vec2 joint=abs(fract(slabs+.5)-.5);
      float width=max(.0007,max(fwidth(slabs.x),fwidth(slabs.y)));
      float vein=(1.-smoothstep(.003,.012+width,min(joint.x,joint.y)))*min(1.,.032/width);
      float chip=fleckHash(floor(slabs));
      vec3 base=stoneLayer(xz*.418+chip*.041,9.)*vec3(.574,.762,1.002);
      base*=.761+.212*chip+.251*flecks(xz*.285);
      landSlope=relief(xz*.418,2.)*.617;
      landRoughness=.799+.071*chip;
      return mix(base,vec3(.293,.299,.253),.691*vein);
    }
  }
`
