// FNV-1a over just the local position bytes. World transforms, texture load
// order and generated object UUIDs don't participate in this lookup key.
export function bakeKey(geometry) {
  const a = geometry.attributes.position.array
  const bytes = new Uint8Array(a.buffer, a.byteOffset, a.byteLength)
  let key = 0x811c9dc5
  for (let i=0; i<bytes.length; i++) key = Math.imul(key ^ bytes[i], 0x01000193)
  return key >>> 0
}
