// Replay an uneven 20 Hz stream on a 60 Hz display. Frame timing belongs
// to the sender. Arrival delays must not turn an even walk into hops.
import assert from 'node:assert/strict'
import {appendPose,presentedPose} from '../src/auckland/walking-group.js'

const pace=1.8,make=t=>({x:pace*t/1000,z:10,alt:24+.000125*t,pitch:0,yaw:0,mode:0})
const track=[],frames=[]
const jitter=[15,45,18,26,0,7,20,15,38,4]
const packets=[]
for(let i=0;i<80;i++){
  if(i===11||i===39)continue
  const t=i*50
  packets.push([t,t+jitter[i%10]])
}
const seq=0xfffffff0
for(let i=0;i<270;i++){
  const now=i*1000/60
  while(packets.length&&packets[0][1]<=now){
    const [time,received]=packets.shift()
    appendPose(track,make(time),(seq+time)>>>0,received)
  }
  if(!track.length)continue
  const value=presentedPose(track,now,{})
  assert(value.x<=track.at(-1).pose.x+1e-7,'predicted beyond stop')
  assert(value.x>=(frames.at(-1)??0)-1e-7,'walked backwards')
  frames.push(value.x)
  assert(track.length<=8)
}
const speeds=frames.slice(1).map((x,i)=>(x-frames[i])*60).slice(12,235)
const rms=Math.sqrt(speeds.reduce((sum,v)=>sum+(v-pace)**2,0)/speeds.length)
assert(rms<.12,'velocity variation '+rms)
assert.equal(frames.at(-1),make(3950).x)
assert.equal(track.length,1)
const old=track[0].pose
appendPose(track,make(4000),seq+7200,7216)
assert.equal(presentedPose(track,7216,{}),old)
assert.equal(presentedPose(track,7500,{}).x,make(4000).x)

const loop=[]
appendPose(loop,{...make(0),yaw:Math.PI-.06},1,0)
appendPose(loop,{...make(50),yaw:-Math.PI+.06},2,50)
const h=presentedPose(loop,127,{})
assert(Math.abs(h.yaw-Math.PI)<.001,'took the long way around')
assert(Math.abs(h.x-.045)<.001,'legacy counter spacing')
console.log('Motion under jitter, loss, wrap, stop and restart',rms,'m/s RMS variation')
