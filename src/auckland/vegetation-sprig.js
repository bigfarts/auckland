// Four arrangements of paired leaves for the middle and distant tiers
// of low mangrove. Bake them at startup alongside the needle sprays. No
// screen-facing cards, each of these grows along its own curved shoot.
import * as T from '../../vendor/three/three.module.js'
import {pattern} from '../materials.js'
import {jitterSeed} from './world.js'

export function pairedLeaves(){
  const texture=pattern(864,864,(ctx,w,h)=>{
    const rnd=jitterSeed(43807)
    ctx.setTransform(w,0,0,-h,0,h)
    ctx.lineCap='round'
    const paint=(h,s,l)=>'hsl('+h+', '+s+'%, '+l+'%)'
    const stem=(x,y,u,v,r,colour)=>{
      ctx.lineWidth=r;ctx.strokeStyle=colour
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
    }
    const blade=(x,y,a,len,light)=>{
      const hue=rnd(69,99),s=rnd(18,40)
      const l=rnd(27,43)*light
      const width=len*rnd(.188,.327)
      ctx.save()
      ctx.translate(x,y)
      ctx.rotate(a)
      for(const side of [-1,1]){
        ctx.beginPath()
        ctx.moveTo(0,0)
        ctx.bezierCurveTo(.217*len,side*width*.79,.831*len,side*width*1.384,len,0)
        ctx.fillStyle=paint(hue,s,l+(side===-1?3:-3))
        ctx.fill()
      }
      stem(0,0,len*.91,0,.0021,paint(hue-6,s*.81,l*1.32))
      ctx.restore()
    }
    const branch=(x,y,a,len,width,light)=>{
      const dx=Math.cos(a)*len,dy=Math.sin(a)*len
      stem(x,y,x+dx,y+dy,width,paint(47,26,29*light))
      for(let j=0;j<4;j++){
        const f=.146+.248*j
        const px=x+dx*f,py=y+dy*f
        const span=rnd(.094,.156)*(1-f*.29)
        for(const sign of [-1,1]){
          const theta=a+sign*rnd(.732,1.326)
          blade(px,py,theta,span,light*(.96+.17*f))
        }
      }
      blade(x+dx,y+dy,a,rnd(.063,.114),light*1.176)
    }
    for(let k=0;k<4;k++){
      ctx.save()
      ctx.translate(k%2?.504:.002,k>1?.003:.532)
      ctx.scale(.492,k>1?.521:.466)
      ctx.beginPath();ctx.rect(.007,.003,.986,.986);ctx.clip()
      const turn=rnd(-.041,.041)
      for(let i=0;i<9;i++){
        const f=(i+1)/9
        const x=.5+turn*f,y=.782*f
        stem(.5+turn*(f-1/9),y-.782/9,x,y,.017-.013*f,'#82704c')
        const sign=(i+k)%2?-1:1
        const u=x+sign*(.471-f*.247)*rnd(.72,.92)
        const v=y+rnd(-.048,.121)
        stem(x,y,u,v,.0087-.005*f,'#746848')
        for(let j=0;j<3;j++){
          const d=.136+.281*j
          const a=rnd(.24,1.39)
          const theta=sign===1?a:Math.PI-a
          branch(x+(u-x)*d,y+(v-y)*d,theta,rnd(.114,.199),.0041,.711+.293*f)
        }
      }
      ctx.restore()
    }
  })
  texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping
  texture.anisotropy=2
  return texture
}

// Broadleaf sprays have a clear branching outline scattered with
// opposite pairs and terminal whorls. Leave sky between the leaf groups
// so the next overlapping branch remains visible at street distances.
export function broadleafSprigs(){
  const texture=pattern(1088,1088,(ctx,w,h)=>{
    const random=jitterSeed(689387)
    ctx.setTransform(w,0,0,-h,0,h)
    ctx.lineCap='round'
    const ink=(h,s,l)=>'hsl('+h+', '+s+'%, '+l+'%)'
    const line=(x,y,u,v,width,colour)=>{
      ctx.lineWidth=width;ctx.strokeStyle=colour
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
    }
    const leaf=(x,y,angle,length,light,thin)=>{
      const hue=random(73,102),s=random(27,46)
      const l=random(24,41)*light
      const width=length*random(.369,.694)*(thin?.767:1)
      const bow=random(-.149,.132)*length
      ctx.save()
      ctx.translate(x,y);ctx.rotate(angle)
      for(const side of [-1,1]){
        ctx.beginPath();ctx.moveTo(0,0)
        ctx.bezierCurveTo(length*.236,side*width*.617,
          length*.809,side*width*.728+bow,length,bow)
        ctx.quadraticCurveTo(.45*length,bow*.67,0,0)
        ctx.fillStyle=ink(hue,s,l+side*4.73);ctx.fill()
      }
      line(0,0,length*.89,bow*.917,length*.022,ink(hue-11,s,l*1.41))
      ctx.restore()
    }
    const branch=(x,y,u,v,bias,thin)=>{
      const a=Math.atan2(v-y,u-x)
      line(x,y,u,v,.0049,'#6c593a')
      for(let j=0;j<4;j++){
        const f=.131+.236*j
        const span=random(.058,.101)*(1-.17*f)
        for(const sign of [-1,1]){
          const d=f+random(-.043,.043)
          const p=x+(u-x)*d,q=y+(v-y)*d
          leaf(p,q,a+sign*random(.67,1.486),span*random(.883,1.12),bias*(.829+.224*f),thin)
        }
      }
      leaf(u,v,a+random(-.31,.36),random(.045,.081),bias*1.164,thin)
    }
    for(let k=0;k<4;k++){
      ctx.save()
      ctx.translate(k%2?.504:.002,k>1?.003:.532)
      ctx.scale(k%2?.494:.492,k>1?.521:.466)
      ctx.beginPath();ctx.rect(.004,.003,.992,.988);ctx.clip()
      const bend=random(-.049,.052)
      let px=.5,py=0
      const arms=k===0?10:11
      for(let i=0;i<arms;i++){
        const f=(i+random(0,.233))/(arms-.712)
        const x=.5+Math.sin(i*.763)*.029+bend*f,y=.081+f*.715
        line(px,py,x,y,.017-.012*f,'#786347')
        px=x;py=y
        const side=(i+k)%2?1:-1
        const u=x+side*random(.214,.361)*(1-.643*f*f)
        const v=y+random(.017,.156)*(1-f*.392)
        line(x,y,u,v,.009-.004*f,'#736041')
        for(let j=0;j<4;j++){
          const t=.133+j*.273+random(-.045,.057)
          const start=x+(u-x)*t,base=y+(v-y)*t
          const inclination=random(.221,1.382)*(j===1?-.493:1)
          const extent=random(.089,.139)*(1-.374*f*f)
          const end=start+side*Math.cos(inclination)*extent
          const tip=base+Math.sin(inclination)*extent
          const light=(.831+.192*f)*random(.769,1.249)
          branch(start,base,end,tip,light,k===2)
        }
      }
      ctx.restore()
    }
  })
  texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping
  texture.anisotropy=3
  return texture
}
