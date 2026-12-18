import {frame,word} from './architecture-frame.js'

// Hamer Street uses surveyed axes parallel to the quay. The old outlines
// predate the terminal, and split the office above its covered vehicle
// entrance into small disconnected buildings.
const yard=[442,-1977,-.83]
const iron=0x656b6d,white=0xdfdfda,cream=0xcbc8be,black=0x35383a
const chalk=0xebe9e4,steel=0x8c989c,light=0xb0b3af,brass=0xc8a748
function hit(b,x,z,w,d,site=yard){
  if(b.level===3)return
  b.at(site[0],0,site[1],-site[2],()=>b.hit(x,z,w,d))
}
function window(f,a,p,z,y,h,n,tint=0x43616a,form=0,rows=1){
  f.glass(tint,form,n,rows,[a,y,z],[p,y,z],[p,y+h,z],[a,y+h,z])
}
function cladding(f,a,p,z,y,h,col){
  f.face(col,[a,y,z],[p,y,z],[p,y+h,z],[a,y+h,z],27)
}
function roll(f,x,z,w,h,side,col=0x949b99,y=.047){
  const a=x-side*w*.5,p=x+side*w*.5
  f.box(x,y-.014,z,w+.329,h+.191,.088,black)
  f.face(col,[a,y,z+.06*side],[p,y,z+.06*side],[p,y+h,z+.06*side],[a,y+h,z+.06*side])
  f.box(x,y+h+.083,z,w+.353,.232,.291,iron)
  if(f.far)return
  for(const l of [a,p])f.box(l,y,z+side*.1,.166,h,.263,iron)
  for(let t=.088;t<h;t+=.137)f.strip([a,y+t,z+side*.077],[p,y+t,z+side*.077],.026,iron,[0,0,side])
}
// Architectus, SeaLink Ferry Terminal. Folded weathering-steel coloured
// screens, textured precast core walls and the two thin entry canopies.
function seaLink(b){
  const f=frame(b,yard,2.956)
  const dark=0x372d29,copper=0x966148,bronze=0x775342
  const wall=0xcabfa7
  const L=82.24,R=116.686,A=84.514,C=99.874
  const west=85.122,right=110.833,left=97.524
  f.box((west+left)*.5,-.59,92.139,left-west,6.649,14.737,wall,cream)
  f.box((right+R)*.5,-.671,92.161,R-right,6.753,14.646,wall,cream)
  hit(b,(west+left)*.5,92.139,left-west,14.737)
  hit(b,(right+R)*.5,92.161,R-right,14.646)
  f.box(100.921,5.591,92.149,31.328,.562,14.453,black,black,true)
  f.box(100.941,6.017,92.084,31.431,6.371,14.09,0x433732,0x434448,true)
  f.box(99.538,8.034,92.117,34.176,4.388,13.908,dark,0x454748,true)
  for(const side of [-1,1]){
    const z=side>0?C:A,t=side>0?1:-1
    const a=side>0?85.247:R,p=side>0?R:85.247
    window(f,a,p,z-.417*side,5.976,6.736,33,0x674e42,1,2)
    if(side===-1){
      window(f,97.503,85.112,84.732,.483,2.655,7)
      window(f,116.759,110.838,84.733,.594,2.847,4)
    }
    for(const y of [6.144,9.263,12.51])f.box((a+p)*.5,y,z-.386*t,Math.abs(a-p),.197,.318,dark)
    const n=41,w=(R-L)/n
    for(let i=0;i<n;i++){
      const x=L+i*w,y=i<4?7.971:i<18?4.465:5.647
      const h=13.217-y
      const paint=i%4===2?copper:bronze
      const l=x+w*.047,r=x+w*.933
      const face=(u,v,q,d,col,mode=26)=>{
        const a=[u,y,v],p=[q,y,d],c=[q,y+h,d],s=[u,y+h,v]
        if(side>0)f.face(col,a,p,c,s,mode)
        else f.face(col,p,a,s,c,mode)
      }
      face(l,z-.317*t,x+.201,z+.044*t,copper)
      face(x+.201,z+.044*t,x+.525,z+.044*t,paint)
      face(x+.525,z+.044*t,r,z-.317*t,dark)
      if(f.far)continue
      f.line([x+.196,y,z+.048*t],[x+.196,y+h,z+.048*t],.024,0xb27c51)
      f.line([x+.524,y,z+.048*t],[x+.524,y+h,z+.048*t],.027,0x5a463d)
      if(i>=4&&i<18)f.box(x+.395,4.239,z-.179*t,w,.19,.317,bronze)
    }
    // Abstract the continuous terminal emblem at long distances.
    const x=83.471
    for(let j=0;j<20;j++){
      const pair=(m,k)=>{
        const q=t*Math.PI*2*m/20
        return [x+k*Math.cos(q),12.162+k*Math.sin(q),z+t*.178]
      }
      const a=pair(j,.786),p=pair(j+1,.786)
      f.face(0xebe9df,[x,12.162,z+t*.178],a,p)
    }
    const u=z+t*.217
    for(const [i,y,j,h]of [[-.75,-.39,-.146,.096],[-.169,.084,.317,.132],[.302,.134,.75,.439]]){
      f.line([x+i,12.133+y,u],[x+j,12.133+h,u],.145,dark,.035)
    }
  }
  // A shallow pitched roof, with the two plant clusters close to its ridge.
  f.line([85.161,13.054,92.116],[116.692,13.054,92.116],.114,steel,.329)
  for(const u of [85.161,116.725]){
    const d=u<90?1:-1
    f.face(black,[u,12.362,92.116-d*7.081],[u,12.362,92.116+d*7.081],[u,13.066,92.116])
  }
  f.face(iron,[85.16,13.054,92.116],[116.729,13.054,92.116],[116.729,12.487,85.019],[85.16,12.487,85.019],27)
  f.face(iron,[85.16,12.487,99.128],[116.729,12.487,99.128],[116.729,13.054,92.116],[85.16,13.054,92.116],27)
  for(const x of [91.444,93.867,97.344,111.689])f.box(x,12.991,92.478,.96,.481,1.118,iron,light)
  const canopy=(left,right,A,C,H)=>{
    const width=right-left,d=C-A
    f.box((left+right)*.5,H,(A+C)*.5,width,.121,d,0xbfc4c4,0xa0a7a8,true)
    for(const x of [left+.126,right-.126])f.box(x,-.319,A+.116,.141,H+.376,.141,white)
    if(f.far)return
    for(let x=left;x<=right;x+=1.537)f.box(x,H-.056,(A+C)*.5,.122,.226,d+.08,white)
  }
  canopy(85.063,97.38,77.146,84.969,3.026)
  canopy(110.87,116.722,79.851,84.958,3.144)
  window(f,97.316,85.107,77.269,.102,2.97,6,0x445358)
  window(f,116.689,110.922,79.965,.102,2.979,6,0x56636c)
  for(const x of [85.135,97.359,110.994,116.693]){
    const v=x>100?79.963:77.233
    f.glass(0x48575c,0,4,1,[x,.122,v],[x,.122,84.916],[x,3.011,84.916],[x,3.011,v])
  }
  hit(b,91.234,81.039,12.341,7.692)
  hit(b,113.793,82.419,5.851,5.113)
  // Ground-floor ticket office. Keep a full 13.3 m through opening
  // between these two concrete cores for access to the ferry yard.
  window(f,85.09,89.115,99.553,.131,2.979,3)
  window(f,94.934,97.56,99.553,.131,2.979,2)
  f.glass(0x405b5e,0,7,1,[85.089,.331,84.841],[85.089,.331,99.52],[85.089,3.157,99.52],[85.089,3.157,84.841])
  f.box(91.518,3.008,100.571,13.334,.191,3.126,0xbbc1bc,0xb3bab8,true)
  f.box(106.632,5.107,100.389,22.378,.181,4.54,0xacafaa,0x778789,true)
  f.box(91.174,3.341,99.641,11.935,.877,.183,0x696560)
  word(f,'SEALINK',[88.844,3.517,99.781],.541,4.523,0xcf1724,[1,0])
  if(f.far)return
  for(const z of [87.475,92.695,97.87]){
    for(let i=0;i<6;i++){
      const x=98.25+2.341*i
      f.box(x,5.465,z,.166,.249,4.683,iron)
    }
  }
  for(let i=0;i<15;i++){
    const x=96.172+i*1.492
    f.box(x,4.946,100.391,.101,.246,4.392,iron)
    if(!(i%2))f.box(x,4.998,100.475,.052,.067,3.096,white)
  }
  for(const [a,p,h]of [[89.175,94.82,3],[110.885,116.53,5.054]]){
    for(let x=a+.222;x<p;x+=.581)for(let y=.519;y<h-.128;y+=.559){
      f.face(0x554c40,[x-.063,y,99.555],[x+.063,y,99.555],[x+.063,y+.191,99.555],[x-.063,y+.191,99.555])
    }
  }
  for(const x of [97.338,110.883]){
    f.box(x,-.131,92.154,.104,5.573,14.63,0x837864)
    for(let j=0;j<11;j++)f.box(x,j*.469,92.154,.137,.025,14.648,0x5c554c)
  }
  for(let i=0;i<8;i++)f.box(100.573+2.119*i,5.367,92.168,.112,.331,14.317,iron)
  
}


// A lightweight portal shed, parallel to the slipway. The folded roof
// pitches, ridge cap, barge boards and downpipes survive at street scale.
function shed(f,L,R,A,C,H,T,body,roof,options={}){
  const m=options.ridge??(L+R)*.5
  const y=options.base??-.387
  const dx=R-L,dz=C-A
  const wall=(v,side)=>{
    const a=side>0?L:R,p=side>0?R:L
    cladding(f,a,p,v,y,H-y,body)
    f.face(body,[a,H,v],[p,H,v],[m,T,v],null,27)
    if(!f.far){
      f.line([a,H,v],[m,T,v],.206,steel,.137)
      f.line([p,H,v],[m,T,v],.206,steel,.137)
    }
  }
  wall(A,-1)
  wall(C,1)
  for(const [u,a,p]of [[L,A,C],[R,C,A]]){
    f.face(body,[u,y,a],[u,y,p],[u,H,p],[u,H,a],27)
    f.line([u,H-.098,A],[u,H-.098,C],.219,iron,.175)
    if(f.far)continue
    const bays=Math.ceil(dz/8.427)
    for(let i=0;i<=bays;i++){
      const v=A+.186+(dz-.372)*i/bays
      f.box(u,y,v,.183,H-y,.166,steel)
      if(i%2===1)continue
      const x=u+(u===R?.176:-.176)
      f.line([x,y,v],[x,H-.314,v],.123,light)
      f.line([x,H-.314,v],[u,H-.135,v],.121,light)
      f.box(x,y,v,.167,.951,.167,iron)
    }
  }
  const slope=(x)=>H+(T-H)*(1-Math.abs(x-m)/(x<m?m-L:R-m))
  f.face(roof,[L,H,C],[m,T,C],[m,T,A],[L,H,A],27)
  f.face(roof,[m,T,C],[R,H,C],[R,H,A],[m,T,A],27)
  f.box(m,T-.063,(A+C)*.5,.342,.128,dz+.174,light)
  if(options.strips){
    const spacing=dz/options.strips
    for(let i=0;i<options.strips;i++){
      const z=A+spacing*(i+.5),r=options.radius??.477
      const a=L+.463,p=m-.477
      f.face(0x97a4a5,[a,slope(a)+.061,z+r],[p,slope(p)+.061,z+r],
        [p,slope(p)+.061,z-r],[a,slope(a)+.061,z-r])
    }
  }
  if(f.far)return
  for(let x=L+.456;x<R;x+=.817){
    const h=slope(x)+.028
    f.line([x,h,A],[x,h,C],.028,light,.041)
  }
  for(const z of [A,C]){
    f.box((L+R)*.5,y,z,dx+.029,Math.abs(y)+.344,.119,iron)
  }
}
function columnText(f,name,x,y,z,w,h,colour){
  const rotate=([u,v,k])=>[x+w-v,y+u,k]
  word({face(c,a,p,q,r,mode){
    f.face(c,rotate(a),rotate(p),rotate(q),rotate(r),mode)
  }},name,[h*.5,0,z],w,h,colour,[1,0])
}
function teamBase(b){
  const dir=.7473,site=[646.53-Math.sin(dir)*42.808,-2005.64+Math.cos(dir)*42.808,dir-Math.PI*.5]
  const f=frame(b,site,3.693)
  const tin=0xb0b4b6,roof=0xc5c6c2,blue=0x195f75,red=0xcc382f
  shed(f,.157,35.109,.012,54.228,9.087,10.837,tin,roof,{strips:12,ridge:23.33,base:-1.117})
  f.box(38.74,-1.113,26.98,7.526,8.671,53.752,tin,0xadafab)
  for(const p of [0,54.161]){
    const sign=p<1?-1:1
    const v=sign>0?53.919:.076
    cladding(f,38.871-3.699*sign,38.871+3.699*sign,v,-1.109,8.636,tin)
  }
  for(let i=0;i<4;i++){
    const x=38.864+Math.sin(i*1.473)*1.506
    f.box(x,7.527,9.43+i*7.673,1.902,.214,2.65,light,iron)
  }
  for(const z of [29.943,36.596,43.378]){
    for(const x of [6.348,16.88]){
      const y=9.087+(10.837-9.087)*(x-.157)/(23.33-.157)
      f.box(x,y-.063,z,.739,.483,.715,steel,white)
    }
  }
  // Northern office corner and wide translucent lift door facing Hamer.
  window(f,41.682,33.412,-.067,.898,6.281,6,0x475a5c,0,2)
  for(const x of [41.759,33.364])f.box(x,.576,-.132,.313,6.931,.132,white)
  for(const y of [.584,7.195])f.box(37.578,y,-.132,8.717,.286,.122,white)
  f.box(30.725,-.837,-.063,3.23,3.721,.169,iron)
  window(f,32.238,29.28,-.164,.067,2.619,2,0x37515a)
  f.box(30.78,2.78,-.852,3.94,.137,1.973,white,white,true)
  f.box(10.461,-.797,-.097,16.31,9.717,.224,iron)
  const frost=0x232b32
  for(let i=0;i<8;i++){
    f.box(3.438+i*2.014,.14,-.212,1.901,8.652,.093,frost)
    if(!f.far)for(let j=1;j<6;j++)f.box(3.438+i*2.014,.146+j*1.427,-.263,1.96,.051,.045,steel)
  }
  for(let i=0;i<23;i++){
    const t=i/22*2.74
    const blade=(k,j)=>[10.981+k*Math.cos(t+j),3.941+k*Math.sin(t+j),-.341]
    f.line(blade(2.477,.081),blade(3.885,-.02),.338,0x13afa4,.034)
  }
  word(f,'EMIRATES',[10.443,3.981,-.345],.547,5.744,white)
  word(f,'TEAM NEW ZEALAND',[10.02,2.818,-.369],.791,10.956,white)
  // Working hangar opening and sponsor panels at the wharf end.
  const z=54.374
  f.box(23.39,-.611,z,13.829,9.496,.291,black)
  cladding(f,16.717,30.102,z+.169,-.433,9.075,0x263338)
  f.box(23.39,8.514,z+.131,14.57,.377,.484,iron,light,true)
  f.box(14.714,-.483,z,3.284,9.618,.105,0x193347)
  f.box(31.999,-.483,z,3.355,9.618,.104,red)
  word(f,'TEAM NEW ZEALAND',[23.442,3.988,z+.219],.561,11.41,white,[1,0])
  columnText(f,'EMIRATES',30.918,2.716,z+.104,.712,5.474,white)
  columnText(f,'FLY BETTER',32.15,2.72,z+.106,.512,5.471,white)
  if(f.far)return
  for(let i=0;i<19;i++){
    const a=[14.65+.583*Math.cos(i*.122),7.275+.583*Math.sin(i*.122),z+.136]
    const p=[14.65+1.236*Math.cos(i*.122+.137),7.275+1.236*Math.sin(i*.122+.137),z+.136]
    f.line(a,p,.121,0x43adba,.062)
  }
  for(let i=0;i<28;i++){
    const y=2.395+i*.113
    for(let j=0;j<10;j++){
      const wave=t=>[13.09+t*.321,y+.132*Math.cos(t*.578+i*.051),z+.087]
      f.strip(wave(j),wave(j+1),.021,0x347da1,[0,0,1])
    }
  }
  for(const x of [14.63,32.11]){
    f.box(x,-.51,z+.124,1.088,2.683,.063,x<20?0x283237:0x932b29)
    f.box(x+.343,1.071,z+.157,.098,.164,.094,white)
  }
  for(const x of [4.1,11.771,18.637,26.825,34.47]){
    f.line([x,8.622,z],[x,9.141,z+.534],.072,iron)
    f.box(x,9.039,z+.54,.441,.156,.289,black)
  }
  for(let k=0;k<11;k++){
    const v=2.763+4.841*k
    f.box(.053,-.947,v,.107,9.969,.124,steel)
  }
  b.at(site[0],3.693,site[1],-site[2],()=>{
    b.label('TEAM NEW ZEALAND',14.65,6.714,z+.112,2.939,.572,0xecefe9,0x193347,'shop')
    b.at(35.943,5.336,-.241,Math.PI,()=>b.label('TEAM NEW ZEALAND',0,0,.024,3.873,.801,0xecefe9,0x193347,'shop'))
  })
}
function container(b){
  const site=[584.98,-1937.62,.7456]
  const f=frame(b,site,3.643),sea=0x4c8e84
  f.box(1.382,-.36,3.082,2.731,2.783,6.025,sea,0x74948a)
  for(const t of [-1,1]){
    const x=1.382+t*1.367,z=3.082+t*2.988
    f.box(x,2.292,3.08,.113,.178,6.07,0x497069)
    if(f.far)continue
    for(let j=0;j<23;j++)f.box(x,.061,.348+.242*j,.137,2.339,.109,sea)
    for(let j=0;j<4;j++)f.box(.483+j*.595,.041,z+t*.07,.043,2.313,.061,light)
  }
}


// The old kauri boatshed survives inside two silver roof pitches. The
// street wing is newer, with an almost flat roof behind a stepped parapet.
function percyVos(b){
  const f=frame(b,yard,2.886)
  const y=7.883,col=0xc3c0b5
  shed(f,56.954,68.928,60.116,99.541,5.346,7.418,0xb2b3af,0xc8c8be,{ridge:62.867})
  f.box(71.155,-.262,90.598,10.357,y+.258,18.791,col,0xb9b9b2)
  f.box(69.944,-.49,71.333,3.118,3.723,22.431,0xa8a6a2,light)
  hit(b,62.967,79.939,12.181,39.571)
  hit(b,71.171,90.595,10.359,18.815)
  hit(b,70.43,71.387,2.337,21.783)
  f.box(67.229,-.412,99.903,18.962,y+.979,.283,col,cream)
  cladding(f,57.761,76.687,100.058,-.227,8.765,col)
  f.box(67.216,8.487,99.899,19.292,.135,.396,white)
  f.box(60.686,6.009,99.708,6.187,2.514,.394,col)
  f.box(74.492,6.01,99.716,4.368,2.488,.413,iron)
  f.box(74.492,7.721,94.869,4.211,.712,10.111,iron)
  f.box(74.492,8.412,94.869,4.314,.131,10.156,light)
  f.box(73.348,8.012,92.005,.309,.491,4.238,light)
  f.box(67.216,5.699,100.135,12.733,2.339,.092,white)
  word(f,'P VOS LTD',[67.241,6.843,100.205],.682,6.813,0xa04438,[1,0])
  word(f,'BOAT BUILDERS',[67.241,6.027,100.204],.458,8.114,0x5c5b54,[1,0])
  window(f,58.136,61.832,100.156,1.277,4.278,4,0x46565b,2,3)
  window(f,64.233,67.728,100.154,3.767,1.26,4,0x536362)
  window(f,68.043,70.141,100.152,3.767,1.26,3,0x536362)
  window(f,72.672,75.881,100.151,6.278,1.366,4,0x445456)
  roll(f,61.437,100.171,3.127,2.888,1,0xadafaa)
  roll(f,74.53,100.159,3.773,3.332,1,0x717779)
  f.box(68.775,-.186,100.132,1.473,2.947,.143,0x757872)
  f.box(68.775,.025,100.219,1.301,2.475,.084,cream)
  window(f,68.25,69.325,100.271,1.376,.971,1)
  roll(f,62.715,60.114,4.671,5.7,-1,0x9ba7a8)
  f.box(61.684,7.028,62.087,9.299,.546,4.494,0xacaeaa,light)
  if(f.far)return
  f.box(75.291,7.654,90.722,.149,.395,18.592,light)
  for(const x of [67.856,68.614,70.109]){
    f.box(x,7.884,87.408,.644,.508,.735,steel,white)
    f.box(x,8.372,87.408,.418,.042,.538,iron)
  }
  for(const x of [57.841,63.061,72.232,76.492]){
    f.box(x,0,100.122,.137,8.421,.173,light)
    f.box(x,.158,100.228,.067,.71,.053,0x92918b)
  }
  for(const y of [3.262,5.541])f.box(67.212,y,100.121,18.748,.081,.126,white)
  f.box(70.69,5.233,100.231,.526,.163,.253,black)
  f.box(70.691,5.217,100.362,.412,.085,.053,white)
  // Slim service roof along the slipway, open on the landward side.
  f.box(77.415,2.516,84.331,2.072,.081,25.974,iron,light,true)
  for(let v=71.474;v<97.492;v+=3.712){
    f.box(78.337,-.262,v,.097,2.792,.117,steel)
    hit(b,78.337,v,.132,.132)
  }
}
function wilco(b){
  const f=frame(b,yard,2.861)
  // The marine work shelter is a pale temporary skin over a regular
  // frame. Split the ridge to give the tensioned canvas its shallow arc.
  const L=32.536,R=46.917,A=46.18,C=78.157
  const heights=[[L,8.039],[33.489,8.767],[36.881,9.477],[39.673,9.614],[42.416,9.481],[46.077,8.741],[R,7.842]]
  for(const [x,z,v,h]of [[L,A,C,8.06],[R,C,A,7.873]]){
    f.face(cream,[x,-.452,z],[x,-.452,v],[x,h,v],[x,h,z])
    f.box(x,-.493,62.198,.218,.918,32.073,iron)
  }
  for(const z of [A,C]){
    const a=z===C?L:R,p=z===C?R:L
    f.face(cream,[a,-.346,z],[p,-.346,z],[p,7.846,z],[a,7.846,z])
    roll(f,39.628,z,10.813,7.188,z===C?1:-1,0xa8aaa4)
  }
  for(let j=1;j<heights.length;j++){
    const [x,y]=heights[j-1],[u,h]=heights[j]
    f.face(j%2?0xdbd8cc:0xcec9be,[x,y,C],[u,h,C],[u,h,A],[x,y,A])
    for(const z of [A,C]){
      const a=[x,7.825,z],p=[u,7.825,z],k=[u,h,z],q=[x,y,z]
      if(z===C)f.face(cream,a,p,k,q)
      else f.face(cream,p,a,q,k)
    }
    if(!f.far)for(let i=0;i<=8;i++){
      const v=A+(C-A)*i/8
      f.line([x,y+.014,v],[u,h+.014,v],.061,light,.09)
    }
  }
  for(const x of [L,R]){
    for(let v=A;v<=C+.01;v+=(C-A)/8)f.box(x,-.357,v,.174,8.403,.122,light)
  }
  f.box(35.756,-.386,80.253,12.559,3.347,4.638,0x6c7878,0x939797)
  window(f,30.003,41.508,82.584,.822,1.576,7)
  f.box(35.711,2.521,82.625,12.075,.541,.171,cream)
  word(f,'WILCO MARINE',[35.794,2.626,82.742],.341,4.417,0x325572,[1,0])
}
function berthOffice(b){
  const f=frame(b,yard,2.829)
  f.box(9.916,-.511,96.948,15.436,5.974,4.206,light,0x828682)
  f.box(13.988,-.514,93.505,7.561,4.093,5.707,light,0x828682)
  cladding(f,2.199,17.674,99.111,-.437,5.432,light)
  window(f,4.101,11.019,99.146,3.006,1.569,4)
  window(f,2.919,5.826,99.146,.829,1.432,2)
  window(f,9.328,12.933,99.146,.929,1.332,3)
  roll(f,15.737,99.18,3.207,4.157,1,iron)
  f.box(7.199,-.115,99.164,1.117,2.428,.109,iron)
  f.box(7.199,2.337,99.578,1.832,.089,1.08,iron,light,true)
}


// Remaining Wynyard workshops and aggregate stock sheds. The steep DSM
// ridge inland of the terminal is the batching tower, not office floors.
function towerPlant(b){
  const f=frame(b,yard,3.016)
  const tin=0xd4cfc3
  for(let j=0;j<3;j++){
    const x=149.807,v=61.831+j*4.436
    const h=j===2?11.371:10.169
    const n=f.far?10:22
    const q=(i,r,y)=>[x+Math.cos(-i*2*Math.PI/n)*r,y,v+Math.sin(-i*2*Math.PI/n)*r]
    for(let i=0;i<n;i++){
      const s=i+1
      f.face(iron,q(i,.31,3.623),q(s,.31,3.623),q(s,1.869,5.914),q(i,1.869,5.914))
      f.face(tin,q(i,1.869,5.914),q(s,1.869,5.914),q(s,1.869,h),q(i,1.869,h),25)
      f.face(chalk,q(i,1.869,h),q(s,1.869,h),[x,h+.124,v])
    }
    for(const d of [-1,1])for(const l of [-1,1]){
      const u=x+1.424*d,z=v+1.424*l
      f.box(u,-1.024,z,.204,7.226,.198,steel)
      if(f.far)continue
      f.line([u,1.493,z],[x-1.412*d,5.877,z],.093,iron)
      f.box(u,0,z,.357,1.294,.385,brass)
    }
    hit(b,x,v,3.182,3.378)
  }
  f.box(150.339,6.453,74.307,3.591,6.811,4.195,iron,light,true)
  f.box(150.339,13.118,74.307,4.341,.281,4.671,iron,light,true)
  f.box(150.337,13.38,74.501,1.387,1.577,2.431,tin)
  for(const x of [148.74,151.893])for(const z of [72.731,75.936]){
    f.box(x,-.478,z,.33,7.682,.33,steel)
    if(!f.far)f.line([x,.389,z],[x,5.832,148.657-z],.088,black)
  }
  hit(b,150.339,74.307,3.643,4.318)
  for(const x of [147.88,152.16]){
    f.line([x,10.377,59.658],[x,10.377,68.96],.192,iron,.192)
    f.line([x,10.377,68.96],[x,13.367,73.374],.217,iron)
    if(f.far)continue
    for(const y of [10.897,11.38]){
      f.line([x,y,59.788],[x,y,68.769],.049,brass)
      f.line([x,y,68.769],[x,y+2.992,73.37],.055,brass)
    }
    for(let j=0;j<7;j++)f.box(x,10.277,59.803+1.471*j,.062,1.148,.062,iron)
  }
  f.line([150.677,7.912,63.449],[164.329,3.983,63.186],1.443,iron,2.284)
  f.line([150.327,8.614,63.449],[164.329,4.716,63.186],.426,light,2.297)
  for(let x=154.343;x<170.562;x+=4.372){
    f.box(x,.183,63.221,3.789,3.094,4.111,0xa4a199,0x90857b)
    for(const d of [-1,1])f.box(x+d*1.975,-.627,63.271,.237,4.306,5.584,light)
  }
  for(const v of [59.833,71.771])f.box(150.892,-.281,v,.156,10.908,.162,0x757c7e)
}
function firth(b){
  const f=frame(b,[617.79,-2050.61,.7337],3.127)
  shed(f,.03,19.769,.029,31.588,4.055,6.281,0xb5b0a4,0xcfc7b6,{ridge:10.463})
  for(let z=1.007;z<30.624;z+=6.186){
    f.box(19.821,.175,z+1.75,.122,3.246,3.799,0x717575)
    if(f.far)continue
    for(let j=0;j<13;j++)f.box(19.909,.326+j*.219,z+1.743,.053,.049,3.57,0x454a4c)
  }
  f.box(19.857,2.605,6.373,.147,.991,5.524,0x1c526a)
  word(f,'FIRTH',[19.974,2.841,6.378],.539,3.499,white,[0,-1])
  f.box(17.118,-.433,36.81,1.996,4.064,10.517,light)
  f.box(2.944,-.293,31.845,5.803,2.876,.411,iron)
  const canopy=frame(b,yard,2.831)
  canopy.box(154.529,3.154,76.244,34.651,.188,6.817,light,0xc3c0b2,true)
  for(let x=137.641;x<172.1;x+=5.636){
    canopy.box(x,-.423,72.898,.192,3.735,.192,steel)
    hit(b,x,72.898,.204,.204)
  }
}
function alliance(b,street){
  if(street){
    const f=frame(b,[639.34,-2073.94,-.7784],3.54)
    // Cross the eaves to align with the surveyed ridge.
    f.box(13.309,-.561,9.693,26.511,5.432,16.247,cream)
    for(const t of [-1,1]){
      const z=9.638+t*8.213,r=t>0?26.787:0,p=26.787-r
      f.face(0xaaa99f,[p,4.811,z],[r,4.811,z],[r,8.259,9.627],[p,8.259,9.627],27)
      for(const x of [7.023,19.713])roll(f,x,z,8.987,4.266,t,iron)
      const x=t>0?26.566:.038
      f.face(cream,[x,4.756,z],[x,4.756,19.225-z],[x,8.259,9.627])
      if(f.far)continue
      for(let k=0;k<6;k++){
        const x=2.298+k*4.387
        f.line([x,4.898,z],[x,8.301,9.627],.063,light,.868)
      }
    }
    f.box(29.279,-.744,9.951,5.899,4.551,10.065,light,iron)
  }else{
    const f=frame(b,[639.12,-2094.12,.7636],3.581)
    f.box(7.394,-.973,7.251,14.789,5.607,14.341,cream,iron)
    f.box(7.397,4.587,7.251,15.171,.153,14.66,steel,0xbebbb4)
    f.box(6.47,4.738,6.481,2.483,.573,1.435,light,cream)
    window(f,13.907,1.082,.017,.935,2.439,7)
    window(f,1.207,9.421,14.481,1.226,1.986,5)
  }
}
function frameCanopy(b,x,z,w,d,base,top){
  const f=frame(b,yard,0)
  f.box(x,base-.467,z,w,.485,d,iron,0x9e9b91,true)
  f.box(x,top-.213,z,w+.169,.244,d+.171,steel,0xb8bdb8,true)
  for(const s of [-1,1])for(const t of [-1,1]){
    const u=x+s*(w*.5-.091),v=z+t*(d*.5-.091)
    f.box(u,-1.227,v,.299,base+1.047,.298,0x4b4741)
    f.box(u,base-.144,v,.167,top-base,.176,steel)
    hit(b,u,v,.194,.207)
  }
}
function arrival(b,id){
  const f=frame(b,yard,2.474)
  if(id===-1215900356){
    frameCanopy(b,110.321,45.509,6.262,2.611,2.459,5.287)
  }else{
    f.box(116.698,-.466,48.106,3.446,3.362,7.721,light,white)
    f.box(116.723,2.872,48.071,3.809,.145,7.939,iron,light)
    window(f,118.328,115.029,44.204,.885,1.382,2)
    window(f,115.017,118.352,52.041,.886,1.423,2)
    word(f,'SEALINK',[116.649,2.439,44.147],.309,2.587,0xc02029)
  }
}


// Titan Marine's working slip and workshops below the gantry. The long
// survey object along the ways is the superstructure of a vessel under
// repair. The hull and support frame follow the surveyed slipway grade.
function titan(b){
  const f=frame(b,yard,2.824)
  shed(f,-34.886,-4.416,68.522,99.178,6.618,8.355,0xb6b8b9,0xd4d0c9,{ridge:-21.791})
  shed(f,-34.997,-27.361,38.031,68.85,5.057,6.503,0xb4b8b9,0xc2c4c2)
  for(let k=0;k<6;k++){
    const z=71.11+k*4.823
    for(const x of [-33.935,-21.453]){
      const r=x< -30?-22.193:-5.146,s=x< -30?6.813:8.367,t=x< -30?8.364:6.817
      f.line([x,s,z],[r,t,z],.083,0x819194,1.062)
    }
  }
  for(const x of [-30.376,-21.476,-11.454]){
    roll(f,x,99.232,7.113,5.665,1,0x959e9e)
    roll(f,x,68.497,6.421,5.314,-1,0x818b8f)
  }
  f.box(-18.804,5.866,99.382,16.117,1.283,.196,0x294557)
  word(f,'TITAN MARINE',[-18.804,6.105,99.527],.726,10.731,white,[1,0])
  f.box(-18.828,-.386,53.12,15.973,5.585,11.687,0xb5babc,0xbfc4c2)
  shed(f,-26.856,-10.744,47.23,59.169,5.111,7.248,0xb5b8b8,0xcecfc8)
  hit(b,-18.828,53.12,15.973,11.687)
  f.box(-17.187,-.391,63.781,5.466,4.849,8.953,light,steel)
  f.box(-9.762,-.46,41.713,3.695,3.264,6.345,steel,0x82918f)
  hit(b,-17.187,63.781,5.466,8.953)

}
function slipway(b){
  const f=frame(b,yard,0)
  const centre=13.565
  const stations=[
    [28.362,4.281,7.414],[34.276,5.49,7.681],[48.893,5.837,8.464],
    [64.627,5.594,9.508],[72.826,4.863,10.312],[78.721,3.424,10.91],
    [84.264,1.589,11.611],[88.046,.18,12.291]
  ]
  const trace=(q,s,i)=>{
    const [v,w,t]=q
    const low=1.187+(v-28.362)*.044
    const d=t-low
    return [centre+w*s*[.341,.737,.913,1,1,.975][i],low+d*[0,.147,.282,.448,.902,1][i],
      v-(1-i*.2)*Math.max(0,v-74.118)*.416]
  }
  for(let j=1;j<stations.length;j++){
    const a=stations[j-1],p=stations[j]
    for(const s of [-1,1]){
      const left=s<0?a:p,right=s<0?p:a
      for(let i=0;i<5;i++){
        const colour=[0x282c2f,0x603d36,0x143244,0xeeeeea,0xd2d4d4][i]
        f.face(colour,trace(left,s,i),trace(right,s,i),trace(right,s,i+1),trace(left,s,i+1))
      }
      f.line(trace(a,s,5),trace(p,s,5),.161,0xb2b6ae)
      if(!f.far){
        const off=(v,d)=>[v[0],v[1]+d,v[2]]
        for(const h of [.523,.967])f.line(off(trace(a,s,5),h),off(trace(p,s,5),h),.041,steel)
        const n=Math.ceil((p[0]-a[0])/1.585)
        for(let k=0;k<n;k++){
          const q=a.map((x,i)=>x+(p[i]-x)*k/n),u=trace(q,s,5)
          f.line(u,off(u,1.021),.041,light)
        }
      }
    }
    f.face(cream,trace(p,-1,5),trace(p,1,5),trace(a,1,5),trace(a,-1,5))
    f.face(black,trace(a,-1,0),trace(a,1,0),trace(p,1,0),trace(p,-1,0))
    hit(b,centre,(a[0]+p[0])*.5,a[1]+p[1],p[0]-a[0])
  }
  for(const [q,s]of [[stations[0],-1],[stations.at(-1),1]]){
    for(let i=0;i<5;i++)f.face(i<3?0x31383d:white,trace(q,-s,i),trace(q,s,i),trace(q,s,i+1),trace(q,-s,i+1))
  }
  // Every upper deck narrows into the bow. Raked glazing, open terraces
  // and the curved edge of each sun pad follow the pitch of the keel.
  const level=z=>7.362+(z-28)*.06981
  const pos=(x,h,z)=>[centre+x,level(z)+h,z]
  const broad=0xefeeea,sail=0xdbdcd9,teak=0xad916d,night=0x293b42
  const rail=(a,p)=>{
    if(f.far)return
    const post=(d,y)=>[a[0]+d*(p[0]-a[0]),a[1]+d*(p[1]-a[1])+y,a[2]+d*(p[2]-a[2])]
    for(const h of [.49,.979])f.line(post(0,h),post(1,h),.051,steel)
    const n=Math.ceil(Math.hypot(a[0]-p[0],a[2]-p[2])/1.592)
    for(let j=0;j<n;j++)f.line(post(j/n,0),post(j/n,.98),.044,steel)
  }
  function tier(stops,base,h,lean,cover){
    const profile=(i,side,t,d=0)=>{
      const [v,w,k]=stops[i]
      return pos(side*(w+d-.273*t),base+t*h,v-lean*k*t)
    }
    for(let j=1;j<stops.length;j++){
      const l=j-1
      for(const s of [-1,1]){
        const a=s>0?j:l,p=s>0?l:j
        const edge=(i,t,d)=>profile(i,s,t,d)
        const field=(y,t,d,col)=>f.face(col,edge(a,y,d),edge(p,y,d),edge(p,t,d),edge(a,t,d))
        field(0,.257,0,sail)
        const length=Math.hypot(stops[j][0]-stops[l][0],stops[j][1]-stops[l][1])
        f.glass(night,0,Math.max(1,Math.round(length/1.37)),1,edge(a,.257),edge(p,.257),edge(p,.903),edge(a,.903))
        field(.903,1,0,broad)
        field(.947,1.037,.258,white)
        f.face(0x989a92,edge(a,.947),edge(p,.947),edge(p,.947,.258),edge(a,.947,.258))
        f.line(edge(a,.187),edge(a,.978),.173,broad)
        if(!f.far&&length>5){
          const p0=edge(a,.279),p1=edge(p,.869)
          const u=(p0[2]+p1[2])*.5
          const p2=edge(a,.917),p3=edge(p,.273)
          f.line(p0,[(p2[0]+p1[0])*.5,(p2[1]+p1[1])*.5,u],.103,sail)
          f.line(p3,[(p2[0]+p1[0])*.5,(p2[1]+p1[1])*.5,u],.103,sail)
        }
      }
      f.face(cover?0xdbc7a5:0xecece5,profile(j,-1,1.037,.258),profile(j,1,1.037,.258),
        profile(l,1,1.037,.258),profile(l,-1,1.037,.258))
    }
    for(const [i,side] of [[0,-1],[stops.length-1,1]]){
      const q=(s,t)=>profile(i,s*side,t)
      f.face(broad,q(-1,0),q(1,0),q(1,.246),q(-1,.246))
      f.glass(night,0,4,1,q(-1,.246),q(1,.246),q(1,.89),q(-1,.89))
      f.face(broad,q(-1,.89),q(1,.89),q(1,1.034),q(-1,1.034))
    }
  }
  function terrace(v,a,w,h,rear){
    const points=[[v,1.28],[v+.39,w*.711],[v+1.37,w*.96],[v+2.821,w],[a,w*.979]]
    const edge=(i,d,y)=>pos(d*points[i][1],h+y,points[i][0])
    for(let i=1;i<points.length;i++){
      const j=i-1
      f.face(teak,edge(i,-1,0),edge(i,1,0),edge(j,1,0),edge(j,-1,0))
      f.face(0xc1c2bd,edge(j,-1,-.267),edge(j,1,-.267),edge(i,1,-.267),edge(i,-1,-.267))
      for(const d of [-1,1]){
        const p=d>0?i:j,q=d>0?j:i
        f.face(broad,edge(p,d,-.267),edge(q,d,-.267),edge(q,d,0),edge(p,d,0))
        rail(edge(p,d,0),edge(q,d,0))
      }
    }
    f.face(broad,edge(0,1,-.267),edge(0,-1,-.267),edge(0,-1,0),edge(0,1,0))
    rail(edge(0,1,0),edge(0,-1,0))
    if(rear)for(const d of [-1,1]){
      f.line(pos(d*w*.86,h-(h>5?2.996:3.876),v+2.436),pos(d*w*.825,h-.233,v+3.728),.209,white)
      f.line(pos(d*w*.82,h-2.513,v+2.631),pos(d*w*.763,h-.173,v+6.923),.159,steel)
    }
  }
  tier([[42.114,3.633,-.422],[47.816,4.382,0],[61.682,4.639,0],[68.211,3.842,.351],[72.914,2.13,.716],[73.783,.859,1]],-.608,3.808,1.889,false)
  terrace(34.573,42.966,4.126,3.268,true)
  tier([[46.747,3.707,-.21],[53.394,3.956,0],[61.974,3.616,.183],[64.713,2.489,.641],[66.182,.938,1]],3.175,2.614,1.682,false)
  terrace(39.192,47.236,3.768,5.824,true)
  tier([[49.379,2.84,-.39],[56.77,3.092,.099],[58.89,2.185,.678],[59.72,1.163,1]],5.831,2.488,1.783,true)
  for(const d of [-1,1]){
    const a=pos(2.992*d,5.864,48.839),p=pos(1.217*d,9.627,46.593)
    f.line(a,p,.413,white,.361)
    f.line(pos(d*3.182,3.426,67.414),pos(d*2.958,5.783,61.625),.354,broad)
    f.line(pos(d*2.972,6.046,57.817),pos(d*2.967,7.938,55.183),.266,broad)
    if(f.far)continue
    for(let n=0;n<9;n++){
      const x=28.203-n*.031
      f.line([centre+2.522*d,7.278-n*.194,x],[centre+d*3.517,7.278-n*.194,x],.151,teak,.333)
    }
    f.line(pos(d*2.716,5.922,42.751),pos(3.229*d,7.624,47.254),.107,steel)
  }
  f.line(pos(-1.252,9.527,46.674),pos(1.252,9.527,46.674),.389,white,.768)
  f.line(pos(0,9.613,46.607),pos(0,12.476,45.114),.237,iron)
  f.line(pos(-1.748,11.883,45.327),pos(1.748,11.883,45.327),.143,white,.487)
  for(const x of [-1.722,0,1.722]){
    const point=(i,j)=>{
      const a=-i*Math.PI*.25,v=j*Math.PI/8
      return pos(x+.536*Math.cos(a)*Math.cos(v),8.823+.592*Math.sin(v),51.521+.536*Math.sin(a)*Math.cos(v))
    }
    for(let i=0;i<8;i++)for(let j=-3;j<4;j++)f.face(white,point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1))
  }
  for(let i=0;i<10;i++){
    const a=11.779+i*.349
    f.line([a,5.778,28.312],[a,6.424,28.312],.283,0x23363d,.121)
  }
  f.box(centre,4.68,27.842,7.719,.313,1.83,white,teak,true)
  for(const s of [-1,1]){
    f.line([centre+s*4.711,-.591,25],[centre+s*4.715,3.851,91.882],.348,iron)
    for(let v=31;v<=80;v+=5.143){
      const h=2.488+(v-30)*.047
      f.line([centre+s*6.178,h-2.517,v],[centre+s*3.009,h+.713,v],.337,iron)
      f.line([centre+s*5.312,h-2.062,v],[centre+s*5.312,-.732,v],.35,iron)
      if(s>0)f.line([centre-6.27,h-2.401,v],[centre+6.27,h-2.401,v],.25,steel)
    }
  }
  // Side access gantry for the yard workers.
  f.box(20.709,15.41,58.637,1.824,.265,24.399,0x7d7968,0xaba69b,true)
  for(let i=0;i<6;i++){
    const v=46.718+i*4.797
    f.box(21.347,.161,v,.243,15.338,.263,iron)
    if(i)f.line([21.347,11.783,v-4.793],[21.347,15.511,v],.157,iron)
    hit(b,21.347,v,.274,.271)
  }
}
export function marineLane(id){
  return id===3954703||id===3954654||id===3954656||id===3954657||
    id===3954680||id===-1343708336||id===-1131120789||id===-1215900356||id===-164252917460||id===3954678||id===-942096655
}
export function hamer(b,id){
  if(id===3954703)seaLink(b)
  else if(id===-817442004)teamBase(b)
  else if(id===-1316664168)container(b)
  else if(id===3954680)percyVos(b)
  else if(id===3954726)wilco(b)
  else if(id===3954676)berthOffice(b)
  else if(id===3954659)firth(b)
  else if(id===3954657)towerPlant(b)
  else if(id===3954723||id===3954724)alliance(b,id===3954724)
  else if(id===-1131120789)frameCanopy(b,37.46,29.897,4.865,6.223,2.489,7.643)
  else if(id===-1215900356||id===-1215900361)arrival(b,id)
  else if(id===3955013)titan(b)
  else if(id===-164252805533)slipway(b)
  else if(id===3954678)frameCanopy(b,72.48,48.648,4.825,11.931,2.237,4.979)
  else if(id===-164252917460)frameCanopy(b,120.998,69.761,5.106,7.976,2.963,5.655)
  else if(!marineLane(id)&&id!==3954727&&id!==3954728&&id!==3954729&&id!==3955017&&id!==-942096655)return false
  return true
}
