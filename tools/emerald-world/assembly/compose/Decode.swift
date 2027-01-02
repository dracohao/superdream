import Darwin
import Foundation

@main
enum Decode {
  static func main() throws {
    // The host support file takes the staging root in argument 2.
    let args = CommandLine.arguments
    let maps = Region.catalog()
    guard maps.count == args.count - 4, let leaves = Int(args[3]), leaves >= 0 else { throw Failure.incomplete }
    for key in args.dropFirst(4) {
      guard let id = Int32(key), let map = maps[id] else { throw Failure.incomplete }
      let data = try Data(contentsOf: map.file, options: .mappedIfSafe)
      guard data.count == map.bytes else { throw Failure.geometry }
      try data.withUnsafeBytes { bytes in
        for chunk in map.chunks {
          // Original authored regions also contain steam, shores, puzzle
          // surfaces and ash. Textured leaves use the pack's own atlas.
          let supported: Bool
          switch chunk.material {
          case 0, 1, 5, 6:
            supported = chunk.tex == 0
          case 2:
            supported = leaves > 0 && (chunk.tex == 0 || chunk.tex == leaves)
          case 7, 12, 20...26, 31...34, 44...46, 48, 49, 1130...1134:
            supported = leaves > 0 && chunk.tex == 0
          default:
            supported = false
          }
          guard supported else {
            throw Failure.material
          }
          let vertices = (chunk.start - chunk.vertex) / 20
          for i in 0..<chunk.count {
            let index = bytes.loadUnaligned(fromByteOffset: chunk.start + i * 4, as: UInt32.self)
            guard UInt32(littleEndian: index) < vertices else { throw Failure.geometry }
          }
        }
      }
    }
    // A concurrent creator must win even if it created an empty directory.
    guard renamex_np(args[2], args[1], UInt32(RENAME_EXCL)) == 0 else {
      perror("publish regions")
      exit(1)
    }
  }

  enum Failure: Error { case incomplete, geometry, material }
}
