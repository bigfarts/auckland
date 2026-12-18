// The star table consists only of numerical measurements and stellar
// classifications. CC0 structured data from Wikidata, J2000 coordinates,
// visual V band. https://www.wikidata.org/wiki/Wikidata:Licensing
// Run with a Wikidata SPARQL XML response to the query below
//   node scripts/survey/sky-weather-stars.mjs /path/to/stars.xml
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'

const query=`SELECT DISTINCT ?star ?ra ?dec ?mag ?type WHERE {
 ?obs ps:P1215 ?mag .
 hint:Prior hint:rangeSafe true .
 FILTER(?mag >= -1.55 && ?mag <= 5.75)
 ?obs pq:P1227 wd:Q4892529 .
 ?star p:P1215 ?obs ; wdt:P6257 ?ra ; wdt:P6258 ?dec ; wdt:P215 ?type .
}`

if(!process.argv[2]){
  console.log('Query for https://query.wikidata.org/',query)
  process.exit(0)
}
const body=readFileSync(process.argv[2],'utf8')
if(!body.includes('</sparql>'))throw Error('Expected a complete SPARQL XML result')
const classes='OBAFGKMS'
const source=[]
const radians=Math.PI/180
for(const [,line] of body.matchAll(/<result>([\s\S]*?)<\/result>/g)){
  const fields={}
  for(const [,key,value] of line.matchAll(/<binding name=['"]([a-z]+)['"]>\s*<[^>]*>([^<]+)<\//g))fields[key]=value
  const ra=Number(fields.ra),dec=Number(fields.dec),mag=Number(fields.mag)
  if(!(ra>=0&&ra<360&&dec>=-90&&dec<=90&&mag>=-1.55&&mag<=5.75))continue
  // Exclude transient supernovae and cluster classifications.
  if(/^(?:SN|[IVX]+(?:$|[ ,])|DEL)/.test(fields.type))continue
  const type=/^C/.test(fields.type)?'M':(fields.type||'').match(/[OBAFGKMS]/)?.[0]||'F'
  const c=Math.cos(dec*radians)
  const x=c*Math.cos(ra*radians),y=c*Math.sin(ra*radians),z=Math.sin(dec*radians)
  source.push({ra,dec,mag,type,x,y,z})
}
source.sort((a,b)=>a.mag-b.mag||a.ra-b.ra||a.dec-b.dec||a.type.localeCompare(b.type))
const stars=[]
for(const star of source){
  // Binary components and catalogued systems sometimes describe the
  // same point of light. A one-arcminute pair is unresolved in this view.
  if(stars.some(other=>other.x*star.x+other.y*star.y+other.z*star.z>Math.cos(radians/60)))continue
  stars.push(star)
}
if(stars.length<3000||stars[0].mag> -1.4)throw Error('Incomplete bright stars')
const data=Buffer.alloc(6*stars.length)
for(let i=0;i<stars.length;i++){
  const {ra,dec,mag,type}=stars[i]
  data.writeUInt16LE(Math.round(ra*65535/360),6*i)
  data.writeUInt16LE(Math.round((90+dec)*65535/180),6*i+2)
  data[6*i+4]=Math.round(32*(mag+2))
  data[6*i+5]=classes.indexOf(type)
}
const dir=process.argv[3]||'public/assets/atmosphere'
mkdirSync(dir,{recursive:true})
writeFileSync(join(dir,'stars.bin'),data)
console.log(source.length,'measurements yielded',stars.length,'stars')
console.log('Brighter than +2.0',stars.filter(s=>s.mag<2).length)
