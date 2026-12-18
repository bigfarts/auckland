import {roof} from './roofs.js'
import {elevation} from './architecture-elevation.js'
import {signature} from './architecture-signature.js'
import {portico,forecourt} from './architecture-portico.js'

const pi=Math.PI,white=0xe2ddce,cream=0xd9d4c6,grey=0x86877e,metal=0x484943,roofing=0x727471
const steps=0xaaa69a

function strip(b,x,y,z,w,h,col){
  const l=x-w*.5,r=x+w*.5,d=y-h*.5,e=y+h*.5
  b.face('paint',col,[l,d,z],[r,d,z],[r,e,z],[l,e,z],null,[.762,.762,1,1])
}
function wing(b,e,base){
  const w=e.w,half=w*.5
  const curve=e.cz>541.67&&Math.abs(e.cx-2476)<30.78&&w<5
  const ornate=b.level<2||e.cz<444
  const door=curve&&Math.abs(e.cx-2476)<7.86
  const sill=curve?1.14:1.63
  const n=curve?1:Math.round(w/4.69)
  const h=curve?15.1:16.63
  const bottom=Math.min(-1.21,b.ground(e.x,e.z)-base-.36,b.ground(e.u,e.v)-base-.36)
  b.face('plaster',cream,[-half,bottom,0],[half,bottom,0],[half,h,0],[-half,h,0],null,[.777,.777,.968,.968])
  if(!door)b.box(0,(bottom+.68)*.5,.041,w,.68-bottom,.091,0xaba99f,'plaster',.469)
  for(const [y,d,c,r] of [[.839,.232,cream,.32],[h-3.88,.161,0xd3cab8,.23],
    [h-2.768,.173,white,.31],[h-2.21,.456,cream,.168],
    [h-1.758,.195,white,.364],[h-1.499,.259,white,.464],[h-.192,.282,white,.324]]){
    b.box(0,y,r*.5,w+.077,d,r,c)
  }
  if(w<1.31||n<1)return
  for(let j=0;j<n;j++){
    const dx=w/n,x=(j+.5)*dx-half
    const span=curve?Math.min(dx*.514,1.672):Math.min(dx*.39,1.767)
    const end=door&&j===0
    const pitch=curve?5.285:5.452
    const over=dx*.646
    if(!curve&&j>0)b.box(x-dx*.5,7.09,.085,dx*.281,11.864,.193,cream,'plaster',.791)
    for(let i=0;i<2;i++){
      const enter=end&&i===0
      const y=enter?.046:sill+pitch*i,ww=enter?w-.127:span
      const height=enter?4.107:curve?3.103:3.514
      elevation(b,x-ww*.5,y,x+ww*.5,y+height,.063,16,21+j*17,0x56605f,1,enter?2:1)
      if(!ornate)continue
      for(const side of [-1,1]){
        const edge=x+side*(ww*.5+.017)
        strip(b,edge,y+height*.5,.141,.083,height+.053,metal)
        if(!enter)b.box(edge+.073*side,y+height*.5,.119,.114,height+.234,.222,cream)
      }
      strip(b,x,y+height*.835,.137,ww,.071,metal)
      if(!enter){
        b.box(x,y-.083,.174,ww+.21,.17,.429,grey)
        b.box(x,y+height+.107,.144,over,.133,.267,cream)
      }
    }
    if(!curve&&ornate){
      b.box(x,6.247,.097,over,.791,.143,0xd9cdb4)
      b.pipe([x,6.256,.143],[x,6.256,.213],.166,0x716e62,'paint',.118,10)
      for(const side of [-1,1]){
        b.box(x+over*.39*side,6.251,.183,over*.16,.519,.083,cream)
      }
      for(let k=0;k<4;k++)b.box(x+dx*(k-1.5)*.22,h-2.147,.217,.274,.779,.278,cream)
    }
  }
}
function column(b,x){
  const n=b.level===2?10:18
  const base=1.203,top=12.932,z=-.21
  for(const [y,h,w,col] of [[1.28,.199,2.031,cream],[12.841,.247,2.11,cream],[13.051,.117,2.25,white]]){
    b.box(x,y,z,w,h,w,col)
  }
  const point=(a,y,r)=>[x+Math.cos(a)*r,y,z-Math.sin(a)*r]
  // Fluted stone shafts. The long arrises are sharp while the recess is
  // approximated by three angled planar facets in the walking mesh.
  const flutes=b.level===2?[0,1]:[0,.29,.71,1]
  for(let j=0;j<n;j++)for(let k=0;k<flutes.length-1;k++){
    const s=flutes[k],t=flutes[k+1],a=(j+s)*pi*2/n,c=(j+t)*pi*2/n
    const ds=s===0?0:.036,dt=t===1?0:.036
    b.face('plaster',white,point(a,base,.927-ds),point(c,base,.927-dt),
      point(c,12.424,.773-dt),point(a,12.424,.773-ds),null,[.593,.593,.924,.924])
  }
  b.pipe([x,12.354,z],[x,top,z],.769,white,'paint',.99,n)
  if(b.level<2)for(let k=0;k<3;k++)b.pipe([x,12.21+k*.087,z],[x,12.267+k*.087,z],.804+k*.031,cream,'paint',.808+k*.031,n)
}
function entrance(b){
  const half=15.217
  b.box(0,6.188,-4.506,30.45,13.826,.572,0xbdb6a6,'plaster',.764)
  b.box(0,13.179,-1.861,31.04,.968,5.957,cream,'plaster',.666)
  b.box(0,1.076,-1.951,30.63,.288,5.917,0xada99f)
  for(const side of [-1,1]){
    b.box(half*side,6.907,-2.133,.488,12.866,4.287,cream,'plaster')
    b.box(17.131*side,10.512,-4.511,3.728,18.742,2.564,cream,'plaster',.791)
    for(let j=0;j<2;j++)elevation(b,17.101*side-.201,1.361+5.58*j,17.101*side+.201,4.129+5.58*j,-3.202,16,56+j,0x29363d,1,1)
  }
  for(let i=0;i<8;i++)column(b,(i-3.5)*4.004)
  for(let i=-3;i<=3;i++){
    const x=i*4.12,door=Math.abs(i)<=1
    const span=door?2.131:.961
    elevation(b,x-span*.5,1.201,x+span*.5,3.652,-4.128,16,i+11,0x493e39,1,door?2:1)
    if(door)for(let k=0;k<3;k++)b.box(x+(k-1)*1.108,2.45,-4.09,.092,2.5,.13,0x49332a)
    if(Math.abs(i)<3){
      elevation(b,x-1.252,9.49,x+1.252,12.118,-4.173,16,i+86,0x53606e,1,1)
      b.box(x,9.401,-4.102,2.786,.213,.489,grey)
    }
  }
  for(const [y,h,z,w,col] of [[13.709,.186,.287,31.253,white],[14.469,1.081,.206,30.991,cream],
    [15.238,.368,.344,31.07,cream],[15.542,.226,.581,31.687,white],
    [15.768,.182,.647,31.866,white],[19.211,.157,.261,30.971,white],[19.691,.177,.48,31.353,white],
    [22.486,.272,-4.063,38.641,white],[23.281,.235,-3.98,38.807,white]]){
    b.box(0,y,z-.309,w,h,.826,col)
  }
  {
    for(let i=-7;i<=7;i++){
      const x=i*2.063
      for(let j=-1;j<=1;j++)b.box(x+j*.241,14.48,.385,.179,1.183,.264,white)
      for(let j=-2;j<=2;j++)b.box(x+j*.16,13.58,.353,.124,.17,.277,cream)
      for(let j=-4;j<=4;j++)b.box(x+j*.201,15.305,.577,.133,.236,.175,white)
    }
    b.label('MCMXIV      MCMXVIII',0,18.573,.039,5.816,.547,0x827c6f,0xd7d2c4,'shop')
    b.label('THE WHOLE EARTH IS THE SEPULCHRE OF FAMOUS MEN',0,17.987,.041,15.098,.537,0x83796d,0xd7d2c4,'shop')
    for(let j=0;j<3;j++){
      const w=[23.91,21.684,12.21][j]
      let x=-w*.5
      while(x<w*.5-.249){
        const span=Math.min(w*.5-x,.481+Math.abs(Math.sin(x*6.196))*.692)
        strip(b,x+span*.5,17.447-.49*j,.032,span,.08,0xb8b2a6)
        x+=span+.179
      }
    }
    for(let i=-4;i<=4;i++)b.box(i*4.085,22.212,-4.017,.489,.729,.333,cream)
    for(let i=-2;i<=2;i++)b.box(i*4.107,24.532,-4.883,.435,.652,.641,cream)
  }
  flag(b)
}
function flag(b){
  b.pipe([0,25.35,-7.86],[0,31.413,-7.86],.081,0xe3ded3,'paint',.048,7)
  const point=(u,v)=>[u*2.603,31.31-v*1.308-.147*u+.037*Math.sin(u*4+v),-7.86+.163*Math.sin(u*6+v*.431)]
  for(let i=0;i<9;i++){
    const a=i/9,c=(i+1)/9
    b.face('paint',0x193260,point(a,1),point(c,1),point(c,0),point(a,0))
  }
  const line=(a,c,d,e,w,col)=>{
    const count=Math.ceil(Math.hypot(d-a,e-c)*12)
    for(let i=0;i<count;i++){
      const u=point(a+(d-a)*i/count,c+(e-c)*i/count)
      const v=point(a+(d-a)*(i+1)/count,c+(e-c)*(i+1)/count)
      const offset=w<.072?.046:.029
      b.line(u[0],u[1],u[2]+offset,v[0],v[1],v[2]+offset,w,.012,col)
    }
  }
  for(const [a,c,d,e] of [[0,0,.48,.46],[0,.48,.48,0],[.237,0,.237,.47],[0,.237,.48,.237]])line(a,c,d,e,.086,0xf5efe2)
  for(const [a,c,d,e] of [[.237,0,.237,.47],[0,.237,.48,.237]])line(a,c,d,e,.056,0xbb3032)
  for(const [x,y] of [[.72,.199],[.593,.463],[.84,.406],[.722,.814]]){
    const [u,v,z]=point(x,y)
    b.pipe([u,v,z],[u,v,z+.021],.077,white,'paint',.076,5)
    b.pipe([u,v,z+.021],[u,v,z+.036],.061,0xbb2931,'paint',.056,5)
  }
}

function lamp(b,x,y,z){
  b.at(x,y,z,0,()=>{
    b.hit(0,0,.49,.49)
    b.box(0,.21,0,.61,.446,.61,white)
    b.pipe([0,.419,0],[0,.778,0],.271,white,'paint',.217,8)
    b.pipe([0,.728,0],[0,4.66,0],.18,white,'paint',.086,8)
    b.pipe([0,4.514,0],[0,5.091,0],.128,metal,'metal',.066,8)
    for(const side of [-1,1]){
      const x=side*.489
      b.line(0,4.896,0,x,4.896,0,.042,.049,metal)
      b.line(0,4.491,0,x,4.584,0,.057,.058,metal)
      b.pipe([x,4.521,0],[x,4.768,0],.096,white,'paint',.151,9)
      b.pipe([x,4.741,0],[x,5.057,0],.152,white,'paint',.211,9)
      b.pipe([x,5.054,0],[x,5.234,0],.218,white,'paint',.09,9)
      b.pipe([x,5.228,0],[x,5.339,0],.213,metal,'metal',.092,9)
      b.pipe([x,5.332,0],[x,5.526,0],.039,metal,'metal',.016,7)
    }
  })
}
function cenotaph(b){
  const bronze=0x70634f
  b.at(2479.55,74.841,399.5,portico.yaw,()=>{
    b.box(0,-.066,0,5.618,.386,7.648,steps,'plaster',.539)
    for(let i=0;i<3;i++)b.box(0,.113+.197*i,0,5.296-i*.954,.265,7.32-i*.99,steps,'plaster',.622)
    b.box(0,1.471,0,2.847,1.746,4.499,white,'plaster',.707)
    b.box(0,2.419,0,2.973,.196,4.614,cream)
    b.box(0,2.572,0,2.623,.169,4.151,white)
    b.box(0,5.411,0,2.271,5.642,3.489,cream,'plaster',.823)
    b.box(0,8.491,0,2.056,1.198,3.268,white)
    b.box(0,9.116,0,2.174,.156,3.411,white)
    b.box(0,9.638,0,1.31,.978,3.019,cream)
    b.box(0,10.103,0,1.514,.155,3.257,cream)
    for(const side of [-1,1])b.at(0,0,0,side<0?pi:0,()=>{
      for(let k=0;k<3;k++){
        const w=k===1?1.13:.658
        b.label(['THE','GLORIOUS','DEAD'][k],0,4.22-.297*k,1.751,w,.243,0x988c77,0xc0b9aa,'shop')
      }
      for(const s of [-1,1]){
        b.box(s*1.037,5.161,1.761,.07,5.091,.106,white)
        b.pipe([s*1.14,5.213,1.39],[s*1.247,8.398,1.39],.026,bronze,'metal',.018,7)
      }
      const n=b.level===2?10:26
      for(let i=0;i<n;i++){
        const a=i*2*pi/n,c=(i+1)*2*pi/n
        const p=v=>[Math.cos(v)*.704,7.138+.704*Math.sin(v),1.803]
        b.line(...p(a),...p(c),.213,.196,white)
        if(b.level<2){
          const u=p(a),v=p(c)
          b.pipe([u[0]*.889,7.138+.891*(u[1]-7.138),1.928],[v[0]*1.213,7.138+1.221*(v[1]-7.138),1.985],.083,white,'paint',.022,5)
        }
      }
      for(const s of [-1,1])b.box(s*.041,5.999,1.802,.031,.942,.047,white)
    })
  })
}
function waterWall(b){
  b.at(2480.1,73.139,375.8,portico.yaw,()=>{
    const w=5.037,h=1.223
    const stone=0x252830
    b.box(0,.131,0,10.387,.298,5.312,0xada899,'plaster')
    b.face('metal',stone,[-w,.272,2.3],[w,.272,2.3],[w,h,-2.231],[-w,h,-2.231])
    b.face('metal',stone,[w,.256,-2.23],[-w,.256,-2.23],[-w,h,-2.23],[w,h,-2.23])
    for(const s of [-1,1])b.face('paint',metal,[w*s,.27,2.3],[w*s,h,-2.227],[w*s,.27,-2.227])
    // Ellipse of brass leaves set into the sloping dark stone.
    b.at(0,.775,0,0,()=>{
      for(let i=0;i<38;i++){
        const a=i*pi*2/38,c=(i+1)*pi*2/38
        const x=Math.cos(a),y=Math.sin(a)
        b.face('paint',0x5f5b4d,[x*1.605,y*1.525,.016],[x*1.301,y*1.19,.016],
          [Math.cos(c)*1.69,Math.sin(c)*1.607,.016])
      }
    },-1.364)
    for(let i=-1;i<=1;i++){
      const x=i*3.541
      b.box(x,.22,4.138,2.812,.429,.824,0xbcb5a3,'plaster',.661)
      b.box(x,.436,4.138,2.896,.067,.849,0x424546)
      b.box(x,.473,4.139,.966,.028,.378,0x8f8a79,'metal')
      b.hit(x,4.138,2.896,.849)
    }
  })
}
function paving(b){
  for(const [a,c,w,low,high,n] of forecourt){
    const length=c-a
    const stride=n?length/n:length
    const base=low-.959
    for(let i=0;i<Math.max(1,n);i++){
      const z=a+i*stride,r=z+stride
      const y=n?low+(high-low)*i/n:low
      const end=n?y:high
      b.face('path',n?0xb4b1a8:0xcac7bd,[-w,end,r],[w,end,r],[w,y,z],[-w,y,z])
      const next=n?low+(high-low)*(i+1)/n:high-.729
      b.face('plaster',0x9e9b93,[-w,next-.026,r],[w,next-.026,r],[w,end,r],[-w,end,r],null,[.617,.617,.877,.877])
      if(n>1)b.line(-w,y-.01,r,w,y-.01,r,.043,.061,0xa29c8c)
      for(const s of [-1,1]){
        const x=w*s
        b.face('plaster',steps,[x,base-1.5,z],[x,base-1.5,r],[x,end,r],[x,y,z])
      }
    }
    if(n>1)for(const s of [-1,1]){
      const x=s*(w+.309)
      b.line(x,low+.08,a,x,high+.08,c,.891,.63,0xb4b0a3)
      b.line(x,low+.563,a,x,high+.563,c,.129,.747,cream)
      for(const [y,z] of [[low,a],[high,c]])b.box(x,y+.298,z,.77,.853,.88,cream,'plaster',.74)
    }
    if(n===0&&length>7.2&&b.level<2){
      for(let j=-Math.floor(w/2);j<=Math.floor(w/2);j++){
        const x=j*2
        b.face('paint',0xa69f91,[x-.013,high+.013,c],[x+.013,high+.013,c],[x+.013,low+.013,a],[x-.013,low+.013,a])
      }
      for(let q=1;q<length/2;q++){
        const z=a+q*2,y=low+(high-low)*q*2/length+.013
        b.face('paint',0xa69f91,[-w,y,z+.011],[w,y,z+.011],[w,y,z-.011],[-w,y,z-.011])
      }
    }
  }
  for(const s of [-1,1]){
    lamp(b,28.331*s,75.207,22.597)
    lamp(b,32.71*s,74.544,45.796)
  }
}

export function museum(b,m,outline,lines,base){
  if(m.id===4014979){cenotaph(b);return}
  if(m.id===4014975){waterWall(b);return}
  roof(b,outline,[],lines,base+15.003,base+15.003,0,roofing,b.level<2)
  for(const e of lines){
    if(e.cz<437.8&&Math.abs(e.cx-portico.x)<15.441)continue
    b.at(e.cx,base,e.cz,e.yaw,()=>wing(b,e,base))
  }
  b.at(portico.x,0,portico.z,portico.yaw,()=>paving(b))
  b.at(portico.x,base,portico.z,portico.yaw,()=>entrance(b))
  signature(b,{special:'museum'},base,[],true)
}
