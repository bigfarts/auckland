// Compare both dev URLs with the files the static and desktop viewers use.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Writable} from 'node:stream'
import {finished} from 'node:stream/promises'
import {fileURLToPath} from 'node:url'
import {gunzipSync} from 'node:zlib'
import {surveyFiles} from '../scripts/dev-survey.mjs'

const serve=surveyFiles(fileURLToPath(new URL('../',import.meta.url)))
async function request(path,headers={},method='GET'){
  const chunks=[]
  const reply=new Writable({write(data,_,done){chunks.push(data);done()}})
  reply.statusCode=200
  reply.headers={}
  reply.setHeader=(k,v)=>{reply.headers[k]=v}
  const done=finished(reply)
  await serve({url:'/Auckland-data/'+path,method,headers},reply,error=>{
    if(error)throw error
    reply.skipped=true
    reply.end()
  })
  await done
  return {...reply,body:Buffer.concat(chunks)}
}
for(const name of ['guide','footways/0_-1','sheets/0_0','earth/-1_-1','ortho/0_0','detail/-1_2']){
  const script=await readFile(new URL('../Auckland-data/'+name+'.js',import.meta.url))
  const expected=Buffer.from(script.toString('ascii').split('"')[3],'base64')
  const bin=name+'.bin'
  const {body,headers,statusCode}=await request(bin)
  assert.equal(statusCode,200)
  assert.equal(headers['Content-Length'],expected.length)
  assert.deepEqual(body,expected)
  if(/^(ortho|detail)\//.test(name)){
    assert.equal(headers['Content-Type'],'image/webp')
    assert.equal(headers['Content-Encoding'],undefined)
    assert.equal(body.toString('ascii',8,12),'WEBP')
  }else{
    assert.equal(headers['Content-Encoding'],'gzip')
    assert.ok(gunzipSync(body).length>0)
  }
  const head=await request(bin,{},'HEAD')
  assert.deepEqual(head.headers,headers)
  assert.equal(head.body.length,0)
  assert.equal(headers['Cache-Control'],'no-cache')
  assert.ok(headers.ETag)
  const hit=await request(bin+'?version=2',{'if-none-match':headers.ETag})
  assert.equal(hit.statusCode,304)
  assert.equal(hit.body.length,0)
  assert.deepEqual((await request(name+'.js')).body,script)
}
for(const path of ['../src/main.bin','sheets/../guide.js','%2e%2e/index.js','a/b/c.js','guide.gz'])
  assert.ok((await request(path)).skipped)
assert.ok((await request('guide.bin',{},'POST')).skipped)
assert.equal((await request('sheets/999_999.bin')).statusCode,404)
console.log('Survey scripts, binary payloads and revalidation passed')
