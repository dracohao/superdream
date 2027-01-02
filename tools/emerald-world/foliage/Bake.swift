// Bake one outdoor map using the shared plant library.
import Foundation
import simd

typealias V2 = SIMD2<Float>
typealias V3 = SIMD3<Float>
typealias V4 = SIMD4<Float>
let key = CommandLine.arguments[1]
let here = URL(fileURLWithPath: CommandLine.arguments[2], isDirectory: true)
let output = URL(fileURLWithPath: CommandLine.arguments[3], isDirectory: true)

// ---- numbers
struct Dice {
  var s: UInt64
  mutating func f() -> Float {
    s = s &* 6_364_136_223_846_793_005 &+ 1_442_695_040_888_963_407
    var x = s
    x ^= x >> 33
    x = x &* 0xff51_afd7_ed55_8ccd
    x ^= x >> 33
    return Float(x >> 40) / 16_777_216
  }
  mutating func r(_ a: Float, _ b: Float) -> Float { a + (b - a) * f() }
}
func st(_ a: Float, _ b: Float, _ v: Float) -> Float {
  let t = min(1, max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
func mix(_ a: Float, _ b: Float, _ t: Float) -> Float { a + (b - a) * t }
func lat(_ i: Int, _ j: Int, _ k: Int) -> Float {
  var d = Dice(s: UInt64(bitPattern: Int64(i &* 73_856_093 ^ j &* 19_349_663 ^ k &* 83_492_791)))
  _ = d.f()
  return d.f()
}
func noise(_ x: Float, _ z: Float, _ k: Int = 0) -> Float {
  let i = floor(x)
  let j = floor(z)
  var u = x - i
  var v = z - j
  u = u * u * (3 - 2 * u)
  v = v * v * (3 - 2 * v)
  let a = Int(i)
  let b = Int(j)
  return mix(
    mix(lat(a, b, k), lat(a + 1, b, k), u), mix(lat(a, b + 1, k), lat(a + 1, b + 1, k), u), v)
}
func save(_ head: Data, _ blob: Data, _ name: String) {
  var file = Data()
  var n = UInt64(head.count)
  withUnsafeBytes(of: &n) { file.append(contentsOf: $0) }
  file.append(head)
  file.append(try! (blob as NSData).compressed(using: .lzfse) as Data)
  let u = output.appendingPathComponent(name + ".bin")
  try! file.write(to: u)
  print(name, file.count / 1024, "KiB in the file")
}
// Use the same blade height and density as the original three authored fields.
let look: (low: Float, high: Float, tallHeight: Float, spacing: Float) = (0.21, 0.56, 0.8, 0.33)
struct Info: Decodable {
  let at: [Float], x0, z0: Float
  let w, h: Int
  let box: [Float]
  let trees: [[Float]]
  let push: [[Float]]
  let stones: [Int]
  let soil: Bool
  let ground, gone, leafy: [Int]
}
let info = try! JSONDecoder().decode(
  Info.self, from: Data(contentsOf: here.appendingPathComponent(key + ".json")))
let F: [V4] = try! Data(contentsOf: here.appendingPathComponent(key + ".f32")).withUnsafeBytes {
  Array($0.bindMemory(to: V4.self))
}
let X0 = info.x0
let Z0 = info.z0
let X1 = info.x0 + Float(info.w) / 8
let Z1 = info.z0 + Float(info.h) / 8
let BX = info.box
func field(_ x: Float, _ z: Float) -> V4 {
  let i = (x - X0) * 8 - 0.5
  let j = (z - Z0) * 8 - 0.5
  let a = min(info.w - 2, max(0, Int(i)))
  let b = min(info.h - 2, max(0, Int(j)))
  let u = min(1, max(0, i - Float(a)))
  let v = min(1, max(0, j - Float(b)))
  let k = b * info.w + a
  let p = F[k] * (1 - u) + F[k + 1] * u
  let q = F[k + info.w] * (1 - u) + F[k + info.w + 1] * u
  return p * (1 - v) + q * v
}
struct Tree {
  var p: V2
  var s: Float
  var bush: Bool
  var seed: UInt64
}
let trees = info.trees.map { Tree(p: V2($0[0], $0[2]), s: $0[3] * 0.55, bush: $0[4] > 0, seed: 0) }  // s here: reach of the calm ring about a trunk
func road(_ x: Float, _ z: Float) -> Float { field(x, z).x }
func tallAt(_ x: Float, _ z: Float) -> Float { field(x, z).z }
func ground(_ x: Float, _ z: Float) -> Float { field(x, z).y }
func room(_ x: Float, _ z: Float) -> Float { field(x, z).w }
let OX = info.at[0]
let OZ = info.at[1]  // where the map lies in the land, so that every pattern runs on across a border
let strideX = Int(ceil((X1 - X0) / 4)) + 2
let rowsZ = Int(ceil((Z1 - Z0) / 4)) + 2
func bin(_ x: Float, _ z: Float) -> Int {
  let i = min(strideX - 1, max(0, Int((x - X0) / 4) + 1))
  let j = min(rowsZ - 1, max(0, Int((z - Z0) / 4) + 1))
  return i + strideX * j
}
let nearby: [[Tree]] = {
  var bins = [[Tree]](repeating: [], count: strideX * rowsZ)
  for t in trees {
    let k = t.s / 0.55
    let radius = max(6.0, 6.0 * k)
    let a = bin(t.p.x - radius, t.p.y - radius)
    let b = bin(t.p.x + radius, t.p.y + radius)
    for z in (a / strideX)...(b / strideX) {
      for x in (a % strideX)...(b % strideX) { bins[x + z * strideX].append(t) }
    }
  }
  return bins
}()
func under(_ x: Float, _ z: Float) -> Float {
  var m: Float = 0
  for t in nearby[bin(x, z)] where !t.bush {
    let k = t.s / 0.55
    let q = V2(x, z) + V2(3.56, 0.95) * k
    m = max(m, 1 - st(0.9, 1.75, length(q - t.p) / k))
  }
  return m
}
// foot of a trunk: 1 at the bark, 0 where the crown ends
func pool(_ x: Float, _ z: Float) -> Float {
  var m: Float = 0
  for t in nearby[bin(x, z)] {
    let k = t.s / 0.55
    m = max(
      m,
      (t.bush ? 0.6 : 1)
        * (1 - st(t.bush ? 0.3 : 0.2, t.bush ? 1.3 : 2.5, length(V2(x, z) - t.p) / k)))
  }
  return m
}
func swell(_ x: Float, _ z: Float) -> Float {
  let x = x + OX
  let z = z + OZ
  let a =
    0.68 * noise(x * 0.30 + z * 0.10, z * 0.52 - x * 0.14, 21) + 0.32
    * noise(x * 0.66 + 5, z * 0.98 - x * 0.2, 22)
  return st(0.20, 0.80, a)
}
// how much a place belongs to the encounter tiles: their field, softened over about a tile
func soft(_ x: Float, _ z: Float) -> Float {
  var a: Float = 0
  for (i, j, w) in [
    (Float(0), Float(0), Float(0.28)), (0.3, 0, 0.12), (-0.3, 0, 0.12), (0, 0.3, 0.12),
    (0, -0.3, 0.12), (0.42, 0.42, 0.06), (-0.42, 0.42, 0.06), (0.42, -0.42, 0.06),
    (-0.42, -0.42, 0.06),
  ] { a += w * tallAt(x + i, z + j) }
  return st(
    0.10, 0.80,
    a + 0.22 * (noise((x + OX) * 0.8, (z + OZ) * 0.8, 8) - 0.5) + 0.16
      * (noise((x + OX) * 2.1, (z + OZ) * 2.1, 9) - 0.5))
}
func canopy(_ x: Float, _ z: Float) -> (h: Float, tall: Float) {
  let f = field(x, z)
  let r = f.x + 0.34 * (noise(x * 1.3, z * 1.3, 31) - 0.5)
  let t = soft(x, z)
  let tn = treeNear(x, z)
  var h = mix(look.low, look.high, swell(x, z))
  h = mix(h, min(h, 0.17), 1 - st(0.45, 1.5, tn))
  h = mix(h, look.tallHeight, pow(t, 1.25))
  return (h * mix(0.20, 1, st(-0.12, 0.62, r)) * mix(0.42, 1, st(0.10, 0.9, f.w)), t)
}
func height(_ x: Float, _ z: Float) -> Float {
  let i = (x - X0) * Float(HG)
  let j = (z - Z0) * Float(HG)
  let a = min(hw - 2, max(0, Int(i)))
  let b = min(hh - 2, max(0, Int(j)))
  let u = min(1, max(0, i - Float(a)))
  let v = min(1, max(0, j - Float(b)))
  return mix(
    mix(crest[b * hw + a], crest[b * hw + a + 1], u),
    mix(crest[(b + 1) * hw + a], crest[(b + 1) * hw + a + 1], u), v)
}
// light of the ground's swell with its grass, broad and slow
func light(_ x: Float, _ z: Float) -> Float {
  let e: Float = 0.55
  let n = normalize(
    V3(height(x - e, z) - height(x + e, z), 2 * e * 0.62, height(x, z - e) - height(x, z + e)))
  return st(0.10, 0.98, dot(n, V3(0.83, 0.512, 0.22)))
}
func treeNear(_ x: Float, _ z: Float) -> Float {
  var m: Float = 9
  for t in nearby[bin(x, z)] { m = min(m, length(V2(x, z) - t.p) / t.s) }
  return m
}
let HG = 10
let hw = Int(X1 - X0) * HG + 1
let hh = Int(Z1 - Z0) * HG + 1
let crest: [Float] = {
  var a = [Float](repeating: 0, count: hw * hh)
  a.withUnsafeMutableBufferPointer { p in
    let q = p.baseAddress!
    DispatchQueue.concurrentPerform(iterations: hh) { j in
      for i in 0..<hw {
        let x = X0 + Float(i) / Float(HG)
        let z = Z0 + Float(j) / Float(HG)
        q[j * hw + i] = ground(x, z) + canopy(x, z).h
      }
    }
  }
  return a
}()
struct Tuft {
  var at, form, tone, more: V4
  var hang = V2.zero
}
var tufts = [[Tuft]](repeating: [], count: 4)

do {
  var d = Dice(s: 77)
  let step: Float = look.spacing
  var z = Z0
  while z < Z1 {
    var x = X0
    while x < X1 {
      let px = x + d.r(0, step)
      let pz = z + d.r(0, step)
      x += step
      let r = road(px, pz) + 0.22 * (noise(px * 1.7, pz * 1.7, 33) - 0.5)
      let tn = treeNear(px, pz)
      let pick = d.f()
      let size = d.f()
      let seed = d.f()
      let yaw = d.r(0, 6.28)
      if tn < 0.16 || px < BX[0] || px > BX[2] || pz < BX[1] || pz > BX[3] || room(px, pz) < 0.10 {
        continue
      }
      if r < -0.02 || pick > st(-0.16, 0.26, r) { continue }  // thins out over half a tile
      let c = canopy(px, pz)
      let h = max(0.13, c.h * mix(0.72, 1.34, size * size))
      let R =
        mix(0.30, 0.46, st(0.1, 0.5, c.h)) * mix(0.90, 1.12, pick)
        * mix(0.42, 1, st(-0.05, 0.40, r))
      let y = ground(px, pz) - 0.015
      let e: Float = 0.3
      let L = light(px, pz)
      let g =
        V2(light(px + e, pz) - light(px - e, pz), light(px, pz + e) - light(px, pz - e)) / (2 * e)
      tufts[Int(seed * 3.999)].append(
        Tuft(
          at: V4(px, y, pz, h),
          form: V4(
            R, yaw, c.tall, 0.36 + 0.14 * (noise((px + OX) * 0.2, (pz + OZ) * 0.2, 41) - 0.5)),
          tone: V4(
            1.5
              * (0.65 * noise((px + OX) * 0.85, (pz + OZ) * 1.35, 52) + 0.35
                * noise((px + OX) * 1.9, (pz + OZ) * 2.6, 53) - 0.5),
            noise((px + OX) * 0.19 + 3, (pz + OZ) * 0.30, 51), L, seed - 0.5),
          more: V4(g.x, g.y, pool(px, pz), under(px, pz))))
    }
    z += step
  }
}
// grass that hangs over a lip: x y z of the place, then the way of the drop
if let L = try? Data(contentsOf: here.appendingPathComponent(key + ".lip")) {
  let P = L.withUnsafeBytes { Array($0.bindMemory(to: V4.self)) }
  var d = Dice(s: 91)
  for k in stride(from: 0, to: P.count - 1, by: 2) {
    let p = P[k]
    let w = P[k + 1]
    let px = p.x
    let pz = p.z
    if px < BX[0] || px > BX[2] || pz < BX[1] || pz > BX[3] { continue }
    let n = noise((px + OX) * 0.75 + 3, (pz + OZ) * 0.75, 61)
    let m = st(0.36, 0.56, n)
    if d.f() > 0.15 + 0.85 * m { continue }
    let L = light(px - w.x * 0.4, pz - w.y * 0.4)
    let h = d.r(0.22, 0.36) * mix(0.7, 1.15, m)
    let seed = d.f()
    tufts[Int(seed * 3.999)].append(
      Tuft(
        at: V4(px, p.y - 0.03, pz, h), form: V4(d.r(0.26, 0.36), d.r(0, 6.28), 0, 0.3),
        tone: V4(
          1.5 * (noise((px + OX) * 1.9, (pz + OZ) * 2.6, 53) - 0.5),
          noise((px + OX) * 0.19 + 3, (pz + OZ) * 0.30, 51), L, seed - 0.5),
        more: V4(0, 0, 0, under(px, pz)), hang: V2(w.x, w.y) * d.r(0.8, 1.5)))
  }
}
// ---- file: length of the header, header, packed data
var blob = Data()
var table = [String: [Int]]()
func add<T>(_ n: String, _ a: [T]) {
  while blob.count % 256 != 0 { blob.append(0) }
  table[n] = [blob.count, a.count]
  a.withUnsafeBytes { blob.append(contentsOf: $0) }
}
func u8(_ v: Float) -> UInt8 { UInt8(min(255, max(0, (v * 255).rounded()))) }
func s8(_ v: Float, _ k: Float) -> UInt8 { UInt8(min(255, max(0, (v * k).rounded() + 128))) }
struct Small {
  var x, y, z, h: UInt16
  var form, tone, more, hang: SIMD4<UInt8>
}
func small(_ t: Tuft) -> Small {
  let w = t.form.y / 6.2832
  return Small(
    x: UInt16((t.at.x - X0) * 256), y: UInt16((t.at.y + 64) * 512), z: UInt16((t.at.z - Z0) * 256),
    h: UInt16(min(3.9, t.at.w) * 16384),
    form: [u8(t.form.x / 0.6), u8(w - floor(w)), u8(t.form.z), u8(t.form.w / 0.6)],
    tone: [s8(t.tone.x, 127), u8(t.tone.y), u8(t.tone.z), s8(t.tone.w, 127)],
    more: [s8(t.more.x, 63), s8(t.more.y, 63), u8(t.more.z), u8(t.more.w)],
    hang: [s8(t.hang.x, 42), s8(t.hang.y, 42), 0, 0])
}
let cell: Float = 4
let cw = Int(ceil((X1 - X0) / cell))
let ch = Int(ceil((Z1 - Z0) / cell))
var cells = [[Float]]()
var all = [Small]()
for v in 0..<4 {
  var bin = [[Tuft]](repeating: [], count: cw * ch)
  for t in tufts[v] {
    bin[min(ch - 1, Int((t.at.z - Z0) / cell)) * cw + min(cw - 1, Int((t.at.x - X0) / cell))]
      .append(t)
  }
  for (k, b) in bin.enumerated() where !b.isEmpty {
    let y = b.map { $0.at.y }
    cells.append([
      Float(v), X0 + (Float(k % cw) + 0.5) * cell, Z0 + (Float(k / cw) + 0.5) * cell,
      Float(all.count), Float(b.count), y.min()! - 0.4, y.max()! + 1.1,
    ])
    all += b.map(small)
  }
}
add("tufts", all)
// trees: kind, palette, x y z, size; and where each of its clusters went: shift x y z, size
add("push", info.push.flatMap { $0 }.map { Float16($0) })
let tint = try? Data(contentsOf: here.appendingPathComponent(key + ".tint"))
var tex = [UInt8]()
var two = [UInt8]()
var three = [UInt8]()
var land = [Float16]()
for j in 0..<info.h {
  for i in 0..<info.w {
    let x = X0 + (Float(i) + 0.5) / 8
    let z = Z0 + (Float(j) + 0.5) / 8
    let c = canopy(x, z)
    let r = road(x, z)
    let k = 3 * (j * info.w + i)
    tex += [u8(r * 0.5 + 0.5), u8(under(x, z)), u8(c.tall), u8(light(x, z))]
    two += [
      u8(noise((x + OX) * 0.19 + 3, (z + OZ) * 0.30, 51)), tint?[k] ?? 128, tint?[k + 1] ?? 128,
      tint?[k + 2] ?? 128,
    ]
    three += [u8(pool(x, z)), 0, 0, 0]
    land += [Float16(ground(x, z)), Float16(r < 0.05 ? 0 : c.h)]
  }
}
add("field0", tex)
add("field1", two)
add("field2", three)
add("land", land)
struct Head: Encodable {
  let at: [Float], x0, z0: Float
  let w, h: Int
  let ground, gone, leafy, stones: [Int]
  let soil: Bool
  let cells, place: [[Float]]
  let table: [String: [Int]]
  let bytes: Int
}
let encoder = JSONEncoder()
encoder.outputFormatting = [.sortedKeys]
let hd = try! encoder.encode(
  Head(
    at: info.at, x0: X0, z0: Z0, w: info.w, h: info.h, ground: info.ground, gone: info.gone,
    leafy: info.leafy, stones: info.stones, soil: info.soil, cells: cells,
    place: info.trees.map { [$0[6], $0[5], $0[0], $0[1], $0[2], $0[3], $0[7]] }, table: table,
    bytes: blob.count))
print(
  key, all.count, "tufts", cells.count, "cells", info.trees.count, "trees, raw", blob.count / 1024,
  "KiB")
save(hd, blob, key)
