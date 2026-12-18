// The Wharf at Te Onewa. The footprint has two 12-sided rooms above a
// dark, recessed service floor, with a landing on the harbour elevation.
// https://www.oneroof.co.nz/news/high-profile-auckland-function-centre-on-market-43170
// https://www.trademe.co.nz/a/property/commercial/sale/auckland/north-shore-city/northcote-point/listing/4023257851
// https://www.nzherald.co.nz/business/companies/banking-finance/well-known-function-centre-the-wharf-on-northcote-point-with-31-year-terminating-lease-on-the-market/KLZW4Y6Y55BAZEQK3EUAXLGMQY/
import {frame} from './architecture-frame.js'

const pearl=0xe7e8e4,metal=0xb6bfbf,screen=0x292d32,dark=0x353a40
const glass=0x487f86,back=0x719fa3,band=0x97c8c4
const deck=4.72
function drum(f,x,z,r,west){
  const ring=(y,d=0)=>Array.from({length:12},(_,k)=>{
    const a=Math.PI*(1-2*k)/12
    return [x+(r+d)*Math.cos(a),y,z+(r+d)*Math.sin(a)]
  })
  f.shell(ring(-1.34,-1.22),ring(deck-.28,-.98),screen)
  f.shell(ring(deck-.32,.02),ring(deck,.02),pearl)
  f.shell(ring(11.71,.23),ring(12.52,.39),pearl,0xc3c6c4)
  const lower=ring(deck),upper=ring(11.78)
  for(let j=0;j<12;j++){
    const k=(j+1)%12
    if(west?(j===11||j===0||j===1):j>=5&&j<=7)continue
    const a=lower[j],b=lower[k],c=upper[k],d=upper[j]
    const opaque=j===3||(!west&&j===4)
    if(opaque)f.face(pearl,a,b,c,d)
    else{
      f.glass(glass,0,2,2,a,b,c,d,west?38:115)
      const horizontal=(y,h,d,colour)=>{
        const lo=ring(y,d),hi=ring(y+h,d)
        f.face(colour,lo[j],lo[k],hi[k],hi[j])
      }
      horizontal(deck,.91,.059,band)
      horizontal(8.09,.51,.068,back)
      horizontal(8.61,.14,.091,pearl)
      horizontal(11.48,.14,.05,metal)
      const centre=y=>[(a[0]+b[0])*.5,y,(a[2]+b[2])*.5]
      f.line(centre(deck+.05),centre(11.78),.097,metal)
      if(!f.far)for(const y of [5.63,6.71,8.13,10.48]){
        horizontal(y,.045,.099,pearl)
      }
    }
    f.line(a,d,.243,pearl)
    f.line(b,c,.146,pearl)
    if(!f.far){
      const p=ring(deck-.31),q=ring(deck-.31,-1.09)
      f.face(dark,p[k],p[j],q[j],q[k])
      f.line(ring(.1,-1.19)[j],ring(deck-.27,-.95)[j],.06,dark)
    }
  }
  // Low trapezoidal plant screens. The peak on the west roof in the
  // surface model is localised and does not extend over the whole building.
  const length=west?6.8:5.19
  const frameAt=(h,v)=>[[x-v,h,z-v*.79],[x-v,h,z+v*.79],[x+v,h,z+v*.79],[x+v,h,z-v*.79]]
  f.shell(frameAt(12.47,length/2),frameAt(13.94,length*.453),0xe6e2da,0xa2a9a8)
  f.box(x,12.71,z+length*.397,1.57,1.03,.18,0x687579,metal)
  f.box(x,12.78,z+length*.417,1.03,.91,.16,0x303639)
  f.box(x,12.71,z-length*.397,1.68,1.06,.18,0x606c70)
  if(!f.far){
    for(const side of [-1,1])for(let k=0;k<4;k++){
      f.box(x,12.89+.182*k,z+side*length*.424,1.41,.036,.059,metal)
    }
  }
}

const stair={x:23.45,w:1.74,z:18.26,end:20.28,n:9,m:11,run:2.74,depth:1.37}
const low=1.21,top=deck-.023,step=(top-low)/(stair.n+stair.m),half=top-step*stair.n
const wall=(x)=>x< -218.45?-3347.4+(x+225.55)*5.45/7.1:-3341.95+(x+218.45)*1.95/48.35
// The outside edge is shared with the surveyed basalt seawall. Narrow
// back to the original rising path where it climbs out of the foreshore.
const promenade=[[-225.55,-3348.4],[-218.45,-3349],[-196.6,-3348.4],[-191.7,-3343.11],
  [-186.39,-3342.22],[-181.7,-3341.92],[-175.71,-3341.2],[-170.1,-3340.25]]
const rails=[[-225.55,-223.45],[-219.63,-218.45],[-218.45,-170.1]]
const x0=-224.08,z0=-3363.11,angle=-.0091,c=Math.cos(angle),s=Math.sin(angle)

export function wharfPlatform(x,z){
  if(x< -225.55||x> -170.1||z>wall(x)||z< -3349)return null
  const u=(x-x0)*c+(z-z0)*s,v=(z-z0)*c-(x-x0)*s
  const {x:t,w,z:a,end,n,m,run,depth}=stair
  if(u>=15.34&&u<=30.87&&v>=16.21&&v<a)return top+1.4
  if(v>=a&&v<=end+depth&&u>=t-w*.5){
    if(u<=t+w*.5){
      if(v>=end)return half+1.4
      const i=Math.floor((v-a)*n/(end-a))
      return top-step*(i+1)+1.4
    }
    if(v>=end&&u<=t+w*.5+run){
      const i=Math.min(m-1,Math.floor((u-t-w*.5)*m/run))
      return half-step*(i+1)+1.4
    }
  }
  for(let k=1;k<promenade.length;k++){
    const [p,r]=promenade[k-1],[q,h]=promenade[k]
    if(x<=q)return z>=r+(h-r)*(x-p)/(q-p)?2.61:null
  }
  return null
}
export function wharfRail(x,z,r){
  if(Math.abs(wall(x)-z-.069)>r+.036)return false
  return rails.some(([u,v])=>x>u-r&&x<v+r)
}
function boardwalk(b){
  const f=frame(b,[0,0,0],2.61)
  for(let k=1;k<promenade.length;k++){
    const [p,r]=promenade[k-1],[q,h]=promenade[k]
    const a=wall(p),c=wall(q)
    f.face(0xada99e,[p,0,a],[q,0,c],[q,0,h],[p,0,r])
    f.face(0x747570,[p,-.34,a],[q,-.34,c],[q,0,c],[p,0,a])
    f.face(0x777874,[q,-.91,h],[p,-.91,r],[p,0,r],[q,0,h])
    if(!f.far){
      const n=Math.max(1,Math.round((q-p)/2.02))
      for(let j=1;j<n;j++){
        const x=p+(q-p)*j/n
        f.line([x,.003,r+(h-r)*j/n],[x,.003,wall(x)],.013,0x63676a,.024)
      }
    }
  }
  for(const [p,q] of rails){
    const r=wall(p)-.069,h=wall(q)-.069
    const n=Math.max(1,Math.round((q-p)/2.16))
    for(const y of [.174,1.11])f.line([p,y,r],[q,y,h],.067,pearl)
    const count=f.far?3:12
    for(let i=0;i<=count*n;i++){
      const u=p+(q-p)*i/(n*count),v=wall(u)-.069
      if(i%count===0)f.line([u,-.03,v],[u,1.13,v],.069,pearl)
      else f.strip([u,.16,v],[u,1.09,v],f.far?.059:.024,pearl,[0,0,1])
    }
  }
}

function landing(f){
  const {x,w,z:a,end,n,m,run,depth}=stair
  f.box(23.12,top-.35,16.75,15.56,.35,3.03,pearl,0x676c68,true)
  for(const [l,r] of [[15.37,x-w*.5],[x+w*.5,30.84]]){
    f.line([l,top+1.17,a],[r,top+1.17,a],.074,dark)
    f.line([l,top+.13,a],[r,top+.13,a],.064,dark)
    for(let i=0;i<=6;i++){
      const t=l+(r-l)*i/6
      f.line([t,top-.24,a],[t,top+1.19,a],.049,screen)
    }
  }
  for(const u of [18.91,27.45]){
    f.line([u,-1,17.87],[u,top-.31,17.87],.203,screen)
    f.line([u,top,17.87],[u,8.18,17.87],.132,metal)
  }
  f.box(23.23,8.18,16.83,9.26,.31,2.68,metal,0x979a99,true)
  const l=x-w*.5,r=x+w*.5,d=(end-a)/n
  for(let i=0;i<n;i++)f.box(x,top-step*(i+1)-.095,a+(i+.5)*d,w,.095,d+.007,0x514843,0x897368,true)
  for(let i=0;i<m;i++)f.box(r+(i+.5)*run/m,half-step*(i+1)-.095,end+.5*depth,run/m+.007,.095,depth,0x514843,0x897368,true)
  f.box(x,half-.21,end+depth*.5,w,.21,depth,dark,0x6b6661,true)
  for(const u of [l,r]){
    f.line([u,top-.17,a],[u,half-.17,end],.199,screen,.105)
    f.line([u,top+1.15,a],[u,half+1.03,end],.073,screen)
    f.line([u,half-.14,end],[u,half+1.07,end],.056,dark)
    f.line([u,low,end+depth-.063],[u,half+.981,end+depth-.063],.099,dark)
  }
  for(const v of [end,end+depth]){
    f.line([r,half-.15,v],[r+run,low-.15,v],.21,screen,.12)
    f.line([r,half+1.04,v],[r+run,low+1.04,v],.064,dark)
    f.line([r+run,low,v],[r+run,low+1.04,v],.056,dark)
  }
  f.line([l,half+1.04,end],[l,half+1.04,end+depth],.067,screen)
  f.line([l,half+1.04,end+depth],[r,half+1.04,end+depth],.067,screen)
}
export function northcote(b,y){
  const f=frame(b,[x0,z0,angle],y)
  boardwalk(b)
  f.box(22.63,-1.42,9.83,25.69,13.75,12.84,screen,0x8c9495)
  drum(f,9.69,9.62,9.55,true)
  drum(f,35.42,9.75,8.02,false)
  for(const sign of [-1,1]){
    const z=9.83+sign*6.461,x=23.21
    const pane=(w,l,h)=>f.glass(0x475d67,0,4,1,[x-sign*w,l,z],[x+sign*w,l,z],[x+sign*w,h,z],[x-sign*w,h,z])
    pane(3.73,deck,7.94)
    pane(2.93,8.72,11.15)
    f.box(x,8.53,z,6.09,.11,.37,metal)
    f.box(x,11.11,z,6.09,.099,.31,metal)
    for(const u of [x-3.73,x-1.2,x+1.2,x+3.73])f.line([u,deck,z],[u,7.97,z],.122,pearl)
    if(!f.far)for(let j=0;j<18;j++){
      const h=deck+.39*j
      const window=h<7.91?3.79:h>8.51&&h<11.18?2.95:.05
      for(const side of [-1,1])f.line([x+side*window,h,z],[x+side*6.58,h,z],.03,dark)
    }
  }
  f.box(22.56,12.29,9.83,13.99,.53,11.2,metal,0xb8bcb9)
  for(const side of [-1,1])f.line([15.56,12.86,9.83+4.77*side],[29.44,12.86,9.83+4.77*side],.127,metal)
  for(const x of [15.75,20.1,24.43,29.21]){
    for(const side of [-1,1])f.line([x,12.57,9.83+4.77*side],[x,12.92,9.83+4.77*side],.087,metal)
  }
  landing(f)
}
