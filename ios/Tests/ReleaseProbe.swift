import Foundation

@main struct ReleaseProbe {
  @MainActor static func main() throws {
    let version = CommandLine.arguments[1]
    let notes = CommandLine.arguments[2]
    let name = UUID().uuidString
    let defaults = UserDefaults(suiteName: name)!
    defer { defaults.removePersistentDomain(forName: name) }
    let previous = AppVersion("0.0.0")!
    let system = AppVersion("18.0.0")!
    let updates = AppUpdates(channel: .ipa, installed: previous, build: "1", system: system,
                             defaults: defaults)
    precondition(updates.canCheck && updates.automatic)
    updates.setAutomatic(false)
    precondition(!updates.automatic)
    func offer(_ tag: String, draft: Bool = false, prerelease: Bool = false,
               os: AppVersion = AppVersion("18.0.0")!) throws -> AppRelease? {
      let row: [String: Any] = [
        "tag_name": tag, "published_at": "2026-01-01T00:00:00Z", "body": notes,
        "draft": draft, "prerelease": prerelease,
      ]
      return try AppRelease.newest(in: JSONSerialization.data(withJSONObject: [row]),
                                   installed: previous, system: os)
    }
    let tag = "app-v" + version
    let result = try offer(tag)
    precondition(result?.version.description == version && result?.page.lastPathComponent == tag)
    let hidden = try [offer(tag, draft: true), offer(tag, prerelease: true),
                      offer(tag + "-beta.1"), offer("graphics-2"),
                      offer(tag, os: AppVersion("17.6.0")!)]
    precondition(hidden.allSatisfy { $0 == nil })
  }
}
