// Independent browser-key and binding audit of a completed offline build.
// Run with node check.mjs OUTPUT CAPTURES [CAPTURES ...]
import assert from 'node:assert/strict'
import {existsSync, readFileSync, readdirSync} from 'node:fs'
import {join} from 'node:path'

const [out, ...folders] = process.argv.slice(2)
assert(out && folders.length, 'Expected OUTPUT CAPTURES [CAPTURES ...]')
const read = path => readFileSync(path, 'utf8')
const stages = ['vert', 'frag']

function hash(source) {
  let value = 2166136261
  for (let i = 0; i < source.length; i++) {
    value = Math.imul(value ^ source.charCodeAt(i), 16777619) >>> 0
  }
  return value.toString(16).padStart(8, '0')
}

function captures(path) {
  if (existsSync(join(path, 'manifest.json'))) return [path]
  const items = readdirSync(path).map(name => join(path, name))
    .filter(name => existsSync(join(name, 'manifest.json')))
  assert(items.length, 'Missing capture folders in ' + path)
  return items
}

const inputs = new Map()
let capturesRead = 0
for (const folder of folders.flatMap(captures)) {
  for (const [id] of JSON.parse(read(join(folder, 'manifest.json')))) {
    assert.match(id, /^\d+$/)
    const raw = stages.map(stage => read(join(folder, id + '.' + stage)))
    const key = raw.map(hash).join('-')
    if (inputs.has(key)) assert.deepEqual(inputs.get(key), raw, 'Program hash collision ' + key)
    inputs.set(key, raw)
    capturesRead++
  }
}

const records = JSON.parse(read(join(out, 'manifest.json')))
const modules = new Set(), keys = new Set(), ids = new Set()
let maxUniform = 0, maxTextures = 0, maxAttributes = 0, fields = 0, textures = 0
for (const row of records) {
  const {id, key} = row
  assert.match(id, /^\d+$/)
  assert(!ids.has(id), 'Duplicate record ' + id)
  ids.add(id)
  const raw = inputs.get(key)
  assert(raw, 'Unknown program ' + key)
  keys.add(key)
  assert.deepEqual(JSON.parse(read(join(out, id + '.json'))), row)
  for (const [index, stage] of stages.entries()) {
    const data = row[stage]
    const text = read(join(out, id + '.' + stage + '.wgsl'))
    const label = id + '.' + stage
    modules.add(text)
    const names = new Set(raw[index].match(/\b\w+\b/g))
    const available = name => {
      for (const part of name.replaceAll('[0]', '').split('.')) {
        assert(names.has(part), 'Unknown GL identifier ' + label + ' ' + part)
      }
    }
    const attrs = new Set(), bindings = new Set()
    for (const [, group, slot] of text.matchAll(/@group\((\d+)\)\s+@binding\((\d+)\)/g)) {
      const name = group + '/' + slot
      assert(!bindings.has(name), 'Duplicate binding ' + label + ' ' + name)
      bindings.add(name)
    }
    const consume = (group, slot) => assert(bindings.delete(group + '/' + slot), label)
    const entry = index ? '@fragment' : '@vertex'
    assert(text.match(new RegExp(entry + '\\s+fn ' + data.entry + '\\(')), label)
    if (index) assert(text.startsWith('diagnostic(off, derivative_uniformity);'), label)
    if (data.block) {
      const {group, binding, byteLength} = data.block
      assert.equal(group, 0)
      assert.equal(binding, index)
      assert(byteLength > 0 && byteLength % 16 === 0, label)
      consume(group, binding)
      maxUniform = Math.max(maxUniform, byteLength)
      for (const field of data.block.fields) {
        const {name, type, count, offset, arrayStride, matrixStride} = field
        available(name)
        assert(count > 0 && offset >= 0 && offset % 4 === 0, label)
        const width = type.startsWith('mat') ? Number(type.at(-1)) * 16 :
          type.includes('vec') ? Number(type.at(-1)) * 4 : 4
        assert.equal(matrixStride, type.startsWith('mat') ? 16 : 0)
        if (count > 1) assert(arrayStride >= width && arrayStride % 16 === 0, name)
        assert(offset + arrayStride * (count - 1) + width <= byteLength, name)
        fields++
      }
    }
    for (const {name, type, location, count} of data.attributes) {
      available(name)
      assert.equal(index, 0)
      assert.equal(count, type.startsWith('mat') ? Number(type.at(-1)) : 1)
      assert(location >= 0 && location + count <= 16, label)
      for (let i = location; i < location + count; i++) {
        assert(!attrs.has(i), label)
        attrs.add(i)
      }
      maxAttributes = Math.max(maxAttributes, location + count)
    }
    for (const {name, binding, sampler, group, comparison, depth, kind} of data.textures) {
      available(name)
      assert.equal(group, 1)
      assert(binding >= index * 32 && binding < index * 32 + 32 && binding % 2 === 0, name)
      consume(group, binding)
      if (sampler !== null) {
        assert.equal(sampler, binding + 1)
        consume(group, sampler)
      }
      assert.equal(comparison, kind.endsWith('Shadow'))
      if (comparison) assert(depth, name)
      textures++
    }
    assert.equal(bindings.size, 0, 'Unmapped binding ' + label)
    maxTextures = Math.max(maxTextures, data.textures.length)
  }
}
assert.deepEqual(keys, new Set(inputs.keys()), 'Missing captured programs')
console.log({
  captures: capturesRead, rows: records.length, programs: keys.size, modules: modules.size,
  fields, textures, maxUniform, maxTextures, maxAttributes,
})
