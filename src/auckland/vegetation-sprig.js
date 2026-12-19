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

// Match the projected scale of the individual blades as they resolve.
// Each bent side twig supports six staggered leaves and a terminal blade.
// Gaps in the centre expose the woody axis and the next branch behind it.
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
    const leaf=(x,y,a,len,light,thin,rnd=random)=>{
      const hue=rnd(76,101),s=rnd(30,49),l=rnd(21,40)*light
      const width=rnd(.335,.581)*(thin?.932:.983),bow=rnd(-.148,.148)
      const roll=rnd(-.141,.139),curl=rnd(.629,.857)
      // Keep the free tips clear of adjacent cells through mip filtering.
      const fx=Math.abs(Math.cos(a)),fy=Math.abs(Math.sin(a))
      len=Math.min(len,(.489-Math.abs(x-.5))/(fx+.249*fy),
        (.489-Math.abs(y-.5))/(fy+.249*fx))
      // Turn the two margins independently. The narrow stalk runs
      // into the central vein, and the youngest tips are lighter.
      ctx.save()
      ctx.translate(x,y);ctx.rotate(a);ctx.scale(len,len)
      const lamina=ctx.createLinearGradient(.029,-.058,.974,bow+.091)
      lamina.addColorStop(0,ink(hue+6,s*.86,l*.572))
      lamina.addColorStop(.317,ink(hue+1,s,l*.949))
      lamina.addColorStop(.693,ink(hue-2,s,l*1.122))
      lamina.addColorStop(1,ink(hue-9,s*.927,l*1.053))
      ctx.beginPath();ctx.moveTo(.051,0)
      ctx.bezierCurveTo(.211,-width*(.743+roll),curl,bow-width*(.684+roll),1,bow)
      ctx.bezierCurveTo(.779,bow+width*(.738-roll),.242,width*(.679-roll),.051,0)
      ctx.fillStyle=lamina;ctx.fill()
      ctx.beginPath();ctx.moveTo(.051,0)
      ctx.bezierCurveTo(.246,-width*(.676+roll),curl,bow-width*(.641+roll),1,bow)
      ctx.quadraticCurveTo(.515,bow*.33,.051,0)
      ctx.fillStyle='hsla('+(hue-11)+',33%,64%,.138)';ctx.fill()
      ctx.beginPath();ctx.moveTo(0,0)
      ctx.quadraticCurveTo(.478,bow*.31,.862,bow*.844)
      ctx.strokeStyle='hsla('+(hue-14)+',38%,66%,.57)'
      ctx.lineWidth=.014;ctx.stroke()
      ctx.beginPath()
      for(let i=0;i<4;i++){
        const side=i%2?1:-1,t=.196+.121*i+.079*roll
        const mid=bow*t*(.6+.4*t),lift=width*(side*.316-roll*.621)
        ctx.moveTo(t,mid)
        ctx.quadraticCurveTo(t+.142,mid+.217*lift+.171*bow,t+.211,mid+lift+.186*bow)
      }
      ctx.strokeStyle='hsla('+(hue-9)+',38%,68%,.197)'
      ctx.lineWidth=.008;ctx.stroke()
      ctx.restore()
    }
    const branch=(x,y,a,len,light,thin)=>{
      const dx=Math.max(.07,Math.min(.93,x+Math.cos(a)*len))-x
      const dy=Math.max(.069,Math.min(.94,y+Math.sin(a)*len))-y
      const curve=random(-.127,.142)
      const u=x+.5*dx-curve*dy,v=y+.5*dy+curve*dx
      line(x,y,u,v,.0051,'#6b5335')
      line(u,v,x+dx,y+dy,.0032,'#75643f')
      const tip=random(.089,.152)
      for(let j=0;j<6;j++){
        const t=.123+.134*j+random(-.039,.038)
        const p=x+t*dx-Math.min(t,1-t)*2*curve*dy
        const q=y+t*dy+Math.min(t,1-t)*2*curve*dx
        const angle=a+curve*(t<.5?1:-1)+(j%2?1:-1)*(random(.91,1.551)-.374*t)
        leaf(p,q,angle,tip*(1.092-.297*t)*random(.819,1.139),light*(.857+.239*t),thin)
      }
      leaf(x+dx,y+dy,a+random(-.24,.327),tip*.731,light*1.139,thin)
    }
    for(let k=0;k<4;k++){
      ctx.save()
      ctx.translate(k%2?.504:.002,k>1?.003:.532)
      ctx.scale(k%2?.494:.492,k>1?.521:.466)
      ctx.beginPath();ctx.rect(.004,.003,.992,.988);ctx.clip()
      const bend=random(-.061,.07)
      let px=.5,py=0
      // Pass the stem through both physical branch joints of
      // broadleaf(). The 1.1% clear border is outside the mapped
      // interval. Let the tip wander freely above the upper joint.
      const arms=8+(k%2)
      const first=.011+.989*.153,step=.989*.231
      const curve=.014*Math.cos(2.31*k)
      for(let i=0;i<arms;i++){
        const f=(i+random(0,.225))/(arms-.653)
        const y=.093+f*.692
        const base=curve*Math.sin(Math.PI*(y-first)/step)
        const tip=Math.sin(i*.816+k*.54)*.031+bend*f
        const x=.5+base+(tip-base)*Math.min(1,Math.max(0,(y-.44)*6))
        // A few smaller blades clasp the lower twig. Seed them separately
        // so none of the surrounding branches change when a tip is added.
        if(!i){
          const rnd=jitterSeed(64170+k)
          for(let j=0;j<5;j++){
            const t=.348+.138*j,a=rnd(.061,.444)
            leaf(.5+(x-.5)*t,y*t,(j+k)%2?a:Math.PI-a,rnd(.089,.134),rnd(.57,.81),k===2,rnd)
          }
          leaf(.5,first-.014,Math.PI*.5+rnd(-.177,.177),.121,.731,k===2,rnd)
        }
        line(px,py,x,y,.019-.014*f,'#786347')
        px=x;py=y
        const side=(i+k)%2?1:-1
        const u=x+side*random(.171,.321)*(1-.629*f*f)
        const v=y+random(.012,.113)*(1-f*.281)
        // Keep each twig base on the two-segment woody axis.
        const elbow=.029*Math.sin(i*1.949+k*.711)
        const knee=.5*(y+v)+elbow
        line(x,y,.5*(x+u),knee,.012-.005*f,'#685338')
        line(.5*(x+u),knee,u,v,.008-.004*f,'#776141')
        for(let j=0;j<3;j++){
          const t=.123+.372*j+random(-.063,.081)
          const a=random(.244,1.273)*(j===1?-.688:1)
          const len=random(.117,.19)*(1-.462*f*f)
          const light=(.841+.203*f)*random(.668,1.288)
          const anchor=y+(v-y)*t+2*elbow*Math.min(t,1-t)
          branch(x+(u-x)*t,anchor,side>0?a:Math.PI-a,len,light,k===2)
        }
      }
      ctx.restore()
    }
  })
  texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping
  texture.anisotropy=3
  return texture
}
