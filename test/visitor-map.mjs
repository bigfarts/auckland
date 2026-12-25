// node test/visitor-map.mjs
// Exercise the real map controllers and drawMap with a minimal, synchronous
// DOM. Room events must not schedule new cartography while the view is still.
import assert from 'node:assert/strict'
import {Region} from '../src/auckland/world.js'
import {toVilla} from '../src/auckland/archive.js'
import {coordinateText} from '../src/auckland/coordinates.js'
import {visitorMap,refreshVisitorMaps} from '../src/auckland/visitor-map.js'
import {minimap} from '../src/auckland/minimap.js'
import {locator} from '../src/auckland/locator.js'

const noop=()=>{}
let draws=0
const context=new Proxy({measureText:t=>({width:t.length*7}),setTransform:()=>draws++},
  {get:(target,key)=>target[key]??noop})
class Node {
  constructor(tag='div'){
    this.tag=tag;this.children=[];this.dataset={};this.style={}
    this.classList={contains:()=>false};this.attrs={};this.events={}
    this.clientWidth=520;this.clientHeight=360
  }
  setAttribute(k,v){this.attrs[k]=String(v)}
  addEventListener(k,fn){this.events[k]=fn}
  append(...nodes){for(const n of nodes)if(n instanceof Node){this.children.push(n);n.parent=this}}
  appendChild(n){this.append(n)}
  replaceChildren(){this.children=[]}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this)}
  after(n){this.parent.append(n)}
  querySelector(tag){return new Node(tag)}
  get lastChild(){return this.children.at(-1)}
  get firstElementChild(){return this.children[0]}
  getBoundingClientRect(){return {left:10,top:20}}
  getContext(){return context}
  setPointerCapture(){}
  focus(){}
  showModal(){this.open=true}
  close(){this.open=false;this.events.close?.()}
}
const nodes={},frames=[]
const byId=id=>nodes[id]??=new Node()
globalThis.document={getElementById:byId,createElement:t=>new Node(t),createElementNS:(_,t)=>new Node(t)}
globalThis.window={devicePixelRatio:2}
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>null}})
globalThis.matchMedia=()=>({matches:false})
globalThis.ResizeObserver=class{observe(){}}
globalThis.requestAnimationFrame=fn=>frames.push(fn)
const flush=()=>{while(frames.length)frames.shift()()}
const mini=byId('minimap'),map=byId('aucklandMap'),coordinates=byId('coordinates')
mini.clientWidth=212;mini.clientHeight=137
for(const canvas of [mini,map])new Node().append(canvas)
coordinates.append(new Node())
const overlay=canvas=>canvas.parent.children[1]
const position=node=>node.attrs.transform.slice(10,-1).split(' ').map(Number)
const close=(x,y)=>assert(Math.abs(x-y)<1e-7,`${x} ≈ ${y}`)
const pointer=(x,y,pointerId=1)=>({clientX:x+10,clientY:y+20,pointerId})
const tap=p=>{map.onpointerdown(p);map.onpointerup(p);flush()}

const x=-842,z=5352,here=()=>[x,z],trips=[]
const guide={coast:[],open:[],roads:[]}
const names={areas:[],streets:[],landmarks:[['Saint Matthew-in-the-City',8,1037,-691]]}
const archive={tiles:new Map(),known:new Set(),index:async key=>key==='guide'?guide:names,around:noop,tile:noop}
const region={world:new Region(),marina:{floor:()=>1},archive}
const nav=minimap(region,noop)
const atlas=locator({region},here,async p=>trips.push(p),()=>0)
nav.update(...toVilla(x,z,0),'Dominion Road')
await atlas()
flush()
assert.equal(draws,2)
for(const canvas of [mini,map])assert(!overlay(canvas))
refreshVisitorMaps(region)
assert.equal(draws,2)

const peer={id:7,x:x+84,z:z-30,name:'Māia',colour:0x01abde,yaw:Math.PI/2,mode:0}
region.visitors=[peer]
refreshVisitorMaps(region)
const first=overlay(mini).firstElementChild
close(position(first)[0],106+84*212/311)
close(position(first)[1],68.5-30*212/311)
assert.equal(first.children[1].children[1].attrs.transform,'rotate(-90)')
assert.equal(first.children[1].children[1].lastChild.attrs.fill,'#01abde')
const pin=overlay(map).firstElementChild
close(position(pin)[0],260+84*.347)
const point=pointer(...position(pin))
map.onpointermove(point)
assert.match(map.title,/Māia/)
map.onpointerdown(point)
peer.x+=63
refreshVisitorMaps(region)
assert.equal(overlay(map).firstElementChild,pin)
assert.equal(draws,2)
map.onpointerup(point)
flush()
assert.equal(byId('mapChoice').textContent,'Māia · Walking')
assert.equal(byId('mapAction').textContent,'Walk nearby')
assert.equal(coordinates.firstElementChild.textContent,coordinateText(peer.x,peer.z))
assert.equal(trips.length,0)
const idle=draws
peer.x+=50;peer.mode=1
refreshVisitorMaps(region)
assert(!overlay(mini))
assert.equal(draws,idle)
assert.equal(frames.length,0)
assert.equal(byId('mapChoice').textContent,'Māia · Flying')
const click=pointer(...position(pin))
map.onpointerdown(click)
region.visitors=[]
refreshVisitorMaps(region)
map.onpointerup(click)
assert(byId('walkHere').hidden)
assert(!overlay(map))
assert.equal(trips.length,0)
assert.equal(draws,idle)

region.visitors=Array.from({length:15},(_,i)=>({...peer,id:i+1,x,z,mode:2,name:'Visitor '+(i+1)})).reverse()
refreshVisitorMaps(region)
assert.equal(overlay(map).children.length,1)
const cluster=overlay(map).firstElementChild
assert.equal(String(cluster.children[1].lastChild.lastChild.textContent),'15')
const [cx,cy]=position(cluster)
assert(Math.hypot(cx-260,cy-180)>20)
for(let i=0;i<16;i++){
  tap(pointer(cx,cy))
  assert.equal(byId('mapChoice').textContent,'Visitor '+(i%15+1)+' · Riding')
}
assert.equal(trips.length,0)
region.visitors[14].name='<img>\u202e '
refreshVisitorMaps(region)
assert.equal(byId('mapChoice').textContent,'<img> · Riding')
const visits=region.visitors
region.visitors=undefined
refreshVisitorMaps(region)
assert(!overlay(map)&&!overlay(mini))
assert(byId('walkHere').hidden)

// Dragging on a marker pans. Only the confirmation button travels.
region.visitors=visits.slice(0,1)
refreshVisitorMaps(region)
const start=pointer(...position(overlay(map).firstElementChild))
map.onpointerdown(start)
map.onpointermove({...start,clientX:start.clientX+42})
map.onpointerup(start);flush()
assert(byId('walkHere').hidden)
tap(pointer(...position(overlay(map).firstElementChild)))
assert.equal(trips.length,0)
await byId('walkHere').onclick()
assert.equal(trips.length,1)
assert(!overlay(map))
region.visitors=undefined
refreshVisitorMaps(region)
assert(!overlay(mini))

// A landmark pin is on the registered building. The visitor should arrive
// on the footway and see just one result for either common spelling.
await atlas()
for(const name of ['St Matthew','Saint Matthew-in-the-City','St Matthew’s']){
  const field=byId('address')
  field.value=name
  await field.oninput()
  assert.equal(byId('results').children.length,1)
  assert.equal(byId('mapChoice').textContent,'Saint Matthew-in-the-City')
  assert.equal(coordinates.firstElementChild.textContent,coordinateText(1037,-691))
}
await byId('walkHere').onclick()
assert.deepEqual(trips.at(-1).pose,[1080.9917,-713.1296,1.8442,.4025])

// A second room cannot affect the first, even at a shared station pin.
const other={visitors:[{...peer,x:x+110,z}]}
const ui=visitorMap(other,map,false,()=>({x,z,w:520,h:360,scale:1,here:here(),hits:[{x:370,y:180,r:12}]}))
refreshVisitorMaps(other)
assert(!ui.hit(370,180))
assert.equal(ui.hit(...position(overlay(map).firstElementChild)).visitor,peer.id)
assert(!overlay(mini))
console.log('Visitor maps: solo, stationary, move, tap, cluster, drag, travel, departure, room isolation')
