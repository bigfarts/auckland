// A view around the end of a shop counter should reveal a solid cheek,
// including the shelf surface and the shadow cast by its counter-top.
// Bounds are in the same drawing coordinates as the two atlas planes.
export const displayCabinets=`
void cabinetHit(vec2 p,vec2 ray,float available,vec3 extents,inout vec3 hit){
  vec2 bounds=extents.xy/512.;
  float head=1.-extents.z/256.;
  float x=ray.x>0.?bounds.x:bounds.y;
  float reach=max(.004,.48-min(.35,head*.38));
  float t=(x-p.x)/(abs(ray.x)>.0001?ray.x:.0001);
  float y=p.y+t*ray.y;
  if(t>.0001&&t<min(available,hit.z)&&y>.017&&y<head){
    float u=mix(x,x==bounds.x?bounds.y:bounds.x,t*reach);
    hit=vec3(u,y,t);
  }
  if(ray.y<-.001&&p.y>head){
    float d=(head-p.y)/ray.y;
    float u=p.x+ray.x*d;
    if(d>.0001&&d<min(available,hit.z)&&u>=bounds.x&&u<=bounds.y)hit=vec3(u,-head,d);
  }
}
vec4 cabinetEnd(vec2 uv,vec2 ray,float behind,float kind,float tile,float pixel){
  vec3 hit=vec3(0.,0.,1.5);
  vec2 p=vec2(fract(uv.x),uv.y);
  float reach=min(.622,behind);
  if(kind==1.||kind==7.){
    cabinetHit(p,ray,reach,vec3(16.,122.,112.),hit);
    cabinetHit(p,ray,reach,vec3(369.,487.,131.),hit);
  }else if(kind==2.){
    cabinetHit(p,ray,reach,vec3(54.,191.,127.),hit);
  }else if(kind==10.){
    cabinetHit(p,ray,reach,vec3(36.,145.,142.),hit);
    cabinetHit(p,ray,reach,vec3(358.,467.,142.),hit);
  }else if(kind==12.){
    cabinetHit(p,ray,reach,vec3(0.,166.,164.),hit);
    cabinetHit(p,ray,reach,vec3(326.,512.,180.),hit);
  }else if(kind==13.){
    cabinetHit(p,ray,reach,vec3(13.,200.,165.),hit);
    cabinetHit(p,ray,reach,vec3(298.,485.,165.),hit);
  }else if(kind==14.){
    cabinetHit(p,ray,reach,vec3(3.,248.,131.),hit);
    cabinetHit(p,ray,reach,vec3(379.,498.,131.),hit);
  }else if(kind==15.){
    cabinetHit(p,ray,reach,vec3(38.,177.,184.),hit);
    cabinetHit(p,ray,reach,vec3(314.,453.,184.),hit);
  }
  if(hit.z>.99)return vec4(0.);
  if(hit.y<0.)return vec4(vec3(.174,.139,.101)*(.73+.27*smoothstep(.037,.314,hit.z)),1.);
  vec2 cell=stockOrigin(tile);
  vec2 coords=clamp(hit.xy,vec2(.012,.023),vec2(.988,.977));
  float lod=clamp(log2(max(pixel*181.,1.)),.37,3.76);
  vec4 sampleM=textureLod(shopStock,(cell+coords)*stockCell,lod);
  float lightM=(.789-.418*hit.z)*(.573+.427*smoothstep(.024,.129,hit.y));
  vec3 solidM=mix(vec3(.131,.103,.086),sampleM.rgb,.621*sampleM.a);
  return vec4(solidM*lightM,1.);
}
`

// Extra retail fittings occupy the lower three rows of the existing shop
// atlas. No extra samplers or draw calls. The counters are 0.75 to 1 m high
// behind the window. Foreground silhouettes occlude the deeper wall.
export function displays({c,rect,disc,fade,pick,random,goods,lamps,plant,cabinet,counter}){
  const dark='#24231f',alloy='#a7a6a1'
  const gold=['#935024','#b07138','#ba803e','#d7a85c','#965530','#e2bb75']
  const tools=['#c66331','#ba8730','#b95335','#535d51','#565351','#335463','#647680']
  const mineral=['#e2daca','#9a9e97','#836650','#9f7a58','#334648','#283336']
  function bucket(x,y,w,h,col){
    rect(x,y-h,w,h,col)
    rect(x,y-h,w*.26,h,'#00000056')
    rect(x+w*.741,y-h,2,h,'#ffffff52')
    rect(x-1,y-h-2,w+2,4,alloy)
    rect(x+1,y-h,w-2,2,'#383735')
  }
  function hardware(front){
    if(front){
      c.translate(0,10)
      for(const x of [36,97,358,419]){
        const h=random()*29+105
        rect(x,242-h,48,h,'#343532')
        const col=pick(tools)
        for(let i=h-13;i>0;i-=15){
          const y=242-i
          rect(x,y-13,45,11,col)
          rect(x+2,y-11,6,6,'#efdbc5')
          rect(x+33,y-11,12,3,'#26281d')
        }
      }
      for(const x of [128,371]){
        rect(x-3,228,67,14,'#4e3827')
        rect(x-4,227,69,3,'#bc9663')
      }
      for(const x of [128,371])for(let i=0;i<6;i++){
        const y=229-Math.floor(i/3)*23
        bucket(x+i%3*21,y,19,22,pick(tools))
      }
      return
    }
    for(let i=0;i<5;i++){
      const x=5+102*i
      rect(x,45,94,158,'#b5a48c')
      for(let j=0;j<8;j++)for(let k=0;k<3;k++){
        const y=k*33+64,u=x+5+j*11
        rect(u,y-17,8,6,pick(tools))
        rect(u+2,y-11,4,19,'#515555')
        rect(u,y-10,7,2,alloy)
        rect(u+3,y-8,1,11,'#c6bfb3')
        rect(u+1,y+4,6,7,pick(tools))
      }
      for(let k=0;k<2;k++){
        for(let j=0;j<5;j++)bucket(x+3+j*18,177+k*23,16,20,pick(tools))
        rect(x,176+k*23,94,3,'#784d36')
      }
      rect(x-1,42,97,6,'#87502c')
      rect(x,145,96,4,'#55311b')
      rect(x-2,44,3,156,dark)
    }
  }

  function chair(x,y){
    disc(x,y,32,5,'#252627')
    disc(x,y-3,26,4,'#8b9494')
    rect(x-6,y-44,12,42,'#484847')
    rect(x-4,y-44,3,42,alloy)
    disc(x,y-42,29,8,'#24211e')
    fade(x-27,y-94,54,51,'#453b33','#221e19')
    for(const u of [x-32,x+27]){
      rect(u,y-64,5,22,alloy)
      rect(u-1,y-67,7,5,dark)
    }
    rect(x-23,y-89,2,36,'#978671')
    rect(x-3,y-103,6,11,dark)
    disc(x,y-103,16,5,'#342c25')
  }
  function salon(front){
    if(front){
      for(let i=0;i<4;i++)chair(66+127*i,245+random()*4)
      plant(474,249)
      return
    }
    for(let j=0;j<4;j++){
      const x=15+j*127
      rect(x,46,87,124,'#302d28')
      fade(x+3,49,81,113,'#515d5f','#a5947f')
      rect(x+15,49,31,113,'#e9faf222')
      rect(x+2,49,2,116,'#e8dac5')
      rect(x+81,49,3,116,'#e9d7b7')
      rect(x+3,133,80,17,'#363631')
      rect(x-6,151,97,53,'#866f57')
      rect(x+63,154,3,49,'#524338')
      rect(x-7,148,100,6,'#b4a595')
      // Pump bottles and a dryer holster at each mirror. Rolled and
      // folded towels occupy the dark pigeonholes between stations.
      for(let i=0;i<2;i++){
        const u=x+6+i*11,y=128+random()*8
        rect(u,y,7,148-y,pick(mineral))
        rect(u+1,y+2,1,145-y,'#fff6d759')
        rect(u+2,y-4,3,5,dark)
        rect(u-2,y-5,7,2,dark)
      }
      rect(x+69,139,4,19,dark)
      rect(x+56,133,17,6,dark)
      disc(x+71,136,7,7,'#4a4943')
      disc(x+71,136,5,5,dark)
      rect(x+93,77,22,117,dark)
      for(let n=0;n<4;n++){
        const y=190-28*n
        rect(x+92,y,24,3,'#876d56')
        if((n+j)%2)for(let k=0;k<2;k++){
          disc(x+99+k*10,y-5,5,5,'#dbcfc0')
          disc(x+99+k*10,y-5,2.7,2.7,'#8e8479')
        }
        else for(let k=0;k<2+(n+j)%3;k++)
          fade(x+95,y-6-6*k,18,5,j===2?'#899b9e':'#efe6d8',j===2?'#485253':'#b6a897')
      }
    }
  }

  const petals=['#ca7b73','#e5ce95','#dfaa63','#d8b0a7','#a3495d','#d2bf9b','#a15d66']
  const herbs=['#395039','#527347','#435239','#647353','#334826','#7d9157']
  function flowers(x,y,n){
    const col=pick(petals)
    for(let j=0;j<n;j++){
      const angle=(random()-.5)*1.473
      const len=23+random()*14
      c.save()
      c.translate(x,y)
      c.rotate(angle)
      const green=pick(herbs)
      rect(-.72,-len,1.441,len+5,green)
      disc(-1.527,-len*.687,1.778,6,green)
      disc(.83,-len*.461,1.428,6,green)
      if(j%3!==0){
        disc(0,-len,3.9,4.27,col)
        disc(.543,-len-1.742,1.84,1.84,'#ead19e')
      }
      c.restore()
    }
    bucket(x-10,y+19,20,22,'#5e5547')
  }
  function florist(front){
    if(front){
      for(let x=15;x<505;x+=34){
        if(x>161&&x<321)continue
        const v=x>294?180:164
        rect(x-15,v,36,94,'#604c39')
        rect(x-14,v,36,4,'#a28763')
        rect(x+1,v+3,4,86,'#402f26')
        flowers(x,v-17,9)
        flowers(x+4,231,13)
      }
      plant(452,249)
      return
    }
    for(let j=0;j<3;j++){
      const y=78+57*j
      for(let x=14;x<504;x+=36)flowers(x,y+random()*10-17,8)
      rect(0,y+9,512,5,'#714c32')
    }
  }

  const fruit=['#dfb84b','#638249','#8a2925','#c46535','#7d863e','#b78236','#673d34','#90422f']
  function crate(x,y,w,h){
    rect(x,y,w,h,'#473f26')
    const col=pick(fruit)
    for(let u=6;u<w-3;u+=7)for(let j=3;j<h-1;j+=6){
      const v=x+u+random()*2,z=y+j-random()*3
      disc(v,z+1,4.1,4.6,'#231a14')
      disc(v,z,3.684,3.94,col)
      disc(v-.86,z-1.87,1.76,.871,'#ffffff42')
    }
    rect(x,y+h-6,w,8,'#715139')
    rect(x,y+h-7,w,1.8,'#bba679')
    rect(x+w*.561,y+h-9,16,8,'#dac26d')
  }
  function produce(front){
    if(front){
      c.translate(0,18)
      for(const u of [13,298]){
        rect(u,157,187,75,'#654c36')
        for(let j=0;j<3;j++){
          crate(u+62*j,147,61,32)
          crate(u+62*j,179,61,34)
        }
        for(let i=1;i<16;i++)rect(u+i*11,215,2,16,'#3f3429')
      }
    }else{
      for(let j=0;j<4;j++)for(let i=0;i<7;i++)crate(i*73,71+j*32,72,32)
      for(let j=0;j<4;j++){
        rect(8+124*j,44,105,18,'#8c6847')
        rect(11+124*j,46,99,15,'#313a2e')
      }
    }
  }
  function bakery(front){
    if(front){
      lamps()
      for(let i=0;i<3;i++){
        const u=i===2?379:3+126*i
        fade(u,156,119,96,'#b38f6c','#6c4a33')
        for(let x=5;x<118;x+=9)rect(u+x,213,1.6,37,'#36281c95')
        cabinet(u,131,118,77)
        rect(u+2,209,115,2,'#574938')
      }
      return
    }
    for(let j=0;j<5;j++){
      const x=41+95*j
      for(let k=0;k<4;k++){
        const y=71+32*k
        fade(x-36,y-23,87,27,'#59412b','#241a11')
        for(let i=0;i<6;i++){
          const u=x+i*13-28
          disc(u,y-5,6.6,11,pick(gold))
          disc(u-2,y-9,1.491,4.76,'#efd9a9a3')
        }
        rect(x-35,y+3,87,5,'#845e3d')
        rect(x-33,y+3,87,1.7,'#dfcc92')
      }
    }
    counter(137,161,168,48)
  }
  function shelf(x,y,w,h,n){
    rect(x,y,w,h,'#352c25')
    for(let j=1;j<=n;j++){
      const v=y+h*j/n
      let s=x+2
      while(s<x+w-5){
        const thick=2.2+random()*4.46
        const tall=h/n*(.614+random()*.234)
        rect(s,v-tall,thick,tall,pick(goods))
        rect(s+.4,v-tall+2,thick-.4,2,'#e8dcbb79')
        rect(s+.7,v-tall+4,1,tall*.45,'#221f1f83')
        s+=thick+.34
      }
      rect(x,v-3,w,4,'#9c7a53')
      rect(x,v-4,w,1,'#eadbb8')
    }
  }
  function bookshop(front){
    if(front){
      for(const x of [38,314]){
        fade(x,188,139,62,'#77553c','#443428')
        rect(x-4,183,147,6,'#473627')
        for(let j=0;j<6;j++){
          const u=x+j*22
          fade(u,154,21,30,pick(goods),pick(goods))
          rect(u+3,157,14,3,'#e9d9b7')
          disc(u+10,171,6,7,'#65372291')
        }
      }
    }else for(let j=0;j<6;j++)shelf(3+85*j,45,81,155,6)
  }
  const styles=[hardware,salon,florist,produce,bakery,bookshop]
  return (index,front)=>{
    if(!front){
      const bright=index===1||index===3
      fade(0,0,512,256,bright?'#817566':'#46382b',bright?'#b7b6ad':'#9e8062')
      rect(0,203,512,53,'#392f27')
      for(let k=0;k<5;k++)rect(18+k*99,17,63,3,bright?'#fff9e6':'#e5d2ac')
    }
    styles[index](front)
    if(!front){
      fade(0,0,512,67,'#0c0d1189','#0c0d1100')
      fade(0,174,512,82,'#0e0e0f00','#100d0dcc')
    }
  }
}
