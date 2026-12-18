// Check the guide-sign plates used by the survey without browser fonts.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Freeways} from '../src/auckland/freeways.js'
import {destinationLines,inscriptionWidth} from '../src/auckland/highway-type.js'
import outlines from '../src/auckland/highway-alphabets.json' with {type:'json'}

const bytes=readFileSync(new URL('../Auckland-data/freeways.js',import.meta.url),'utf8')
const survey=new Freeways(gunzipSync(Buffer.from(bytes.split('"')[3],'base64')))
let signs=0,boards=0
for(const route of survey.routes.values())for(const span of route.signs){
  signs++
  const side=survey.station(route.first+span.station)
  const overall=side.left+side.right-.05
  const [left,right]=span.panels
  const divider=overall*(left?.slots||1)/((left?.slots||1)+(right?.slots||1))
  const margin=Math.min(4.59,overall*.5)
  const split=Math.max(margin,Math.min(overall-margin,divider))
  for(const p of span.panels.filter(Boolean)){
    boards++
    if(p.number)assert.ok(inscriptionWidth(p.number,p.number.length===3?'C':'D')>0)
    if(p.bearing)assert.ok(inscriptionWidth(p.bearing,'E')>0)
    if(p.exit)assert.ok(inscriptionWidth('EXIT '+p.exit,'E')>0)
    const width=((p===left?split:overall-split)-.061)*.884-(p.airport?.607:0)
    const space=3.047*((p.exit&&p.slots===1?.738:.759)-(p.number?.326:.056))
    const {lines,cap}=destinationLines(p.text,width,.4022,space)
    assert.equal(lines.join(' ').replaceAll('- ','-'),p.text.join(' '))
    assert.ok(cap>.1&&cap<=.4022&&cap*lines.length*1.58<=space+1e-6,p.text.join('/'))
    for(const line of lines){
      assert.ok(inscriptionWidth(line)*cap<=width+1e-6)
      assert.doesNotMatch(line,/^(St|Rd|Ave|Dr|Hwy|Ext)$/)
      assert.doesNotMatch(line,/Grevelle|Whangarei|Te Atatu|Maukau|Waitakere|Nielson/)
    }
  }
}
for(const table of Object.values(outlines)){
  for(const ch of 'ĀĒĪŌŪāēīōū'){
    const base=ch.normalize('NFD')[0]
    assert.equal(table[ch][0],table[base][0])
    assert.ok(table[ch][4]>table[base==='i'?'e':base][4])
  }
}
assert.ok(signs>=127&&boards>=signs)
assert.ok(inscriptionWidth('100','C')*200<422)
console.log(signs,'sign gantries,',boards,'fitted panels')
