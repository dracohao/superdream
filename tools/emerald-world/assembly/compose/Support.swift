// Isolate the actual Region decoder and native compiler from UIKit, unrelated
// scenes, compressed artwork and the renderer. The host reads raw packs.
import Foundation
import Metal

let content = URL(fileURLWithPath: CommandLine.arguments[2])
typealias V2 = SIMD2<Float>
enum Circuit { struct Layout: Decodable {} }
struct Pose { let leap: SIMD3<Float>, position: V2 }
enum Horizon { struct Part { let map: Region, vertices: MTLBuffer, offset: V2 } }
enum Packs {
  static func data(_ path: URL) throws -> Data { try Data(contentsOf: path) }
}
enum Grove { static func resetSession() {} }
enum BattleStage { static func resetSession() {} }
