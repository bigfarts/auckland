// Test the dev graph without opening a port or writing generated files in src/.
import {devModules} from '../scripts/dev-modules.mjs'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {mkdtemp,mkdir,writeFile,readdir,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'

const root=await mkdtemp(join(tmpdir(),'auckland-source-'))
const watcher=new EventEmitter(),httpServer=new EventEmitter()
const plugin=devModules()
let serve
plugin.configureServer({config:{root},watcher,httpServer,middlewares:{use:f=>serve=f}})
async function request(name,headers={},method='GET'){
  const reply={headers:{},statusCode:200,
    setHeader(k,v){this.headers[k]=v},end(data){this.body=data?.toString()}}
  await serve({url:'/@auckland/'+name,method,headers},reply,e=>{
    if(e)throw e
    reply.statusCode=404
  })
  return reply
}
try{
  const html='<script type="module" src="./src/launch.js"></script>'
  assert.match(plugin.transformIndexHtml.handler(html,{path:'/'}),/\/@auckland\/main.js/)
  assert.equal(plugin.transformIndexHtml.handler(html,{path:'/',originalUrl:'/?debug&source'}),html)
  await mkdir(join(root,'src/auckland'),{recursive:true})
  const source=join(root,'src/place.js')
  await writeFile(source,"export const place='Devonport'")
  await writeFile(join(root,'src/main.js'),"import {place} from './place.js';console.log(place)")
  await writeFile(join(root,'src/auckland/test-worker.js'),"import {place} from '../place.js';postMessage(place)")
  const [main,worker]=await Promise.all([request('main.js'),request('test-worker.js')])
  const name=main.body.match(/s-[\w-]+\.js/)[0]
  assert.ok(worker.body.includes(name))
  const chunk=await request(name)
  assert.match(chunk.body,/Devonport/)
  assert.match(chunk.headers['Cache-Control'],/immutable/)
  assert.equal(main.headers['Cache-Control'],'no-cache')
  assert.equal((await request('main.js?test',{'if-none-match':main.headers.ETag})).statusCode,304)
  assert.equal((await request('main.js',{},'HEAD')).body,undefined)
  assert.equal((await request('../src/place.js')).statusCode,404)
  await writeFile(source,"export const place='Henderson'")
  watcher.emit('all','change',source)
  const updated=await request('main.js',{'if-none-match':main.headers.ETag})
  assert.equal(updated.statusCode,200)
  assert.notEqual(updated.headers.ETag,main.headers.ETag)
  assert.match((await request(updated.body.match(/s-[\w-]+\.js/)[0])).body,/Henderson/)
  assert.equal((await request(name)).body,chunk.body,'finish previous page loads during an edit')
  assert.deepEqual(await readdir(root),['src'])
  console.log('Dev graph refresh, workers and cache passed')
}finally{
  httpServer.emit('close')
  await rm(root,{recursive:true,force:true})
}
