import Combine
import Foundation

/// Marketing versions alone participate in update comparisons. A local build
/// counter can advance hundreds of times without identifying a new release.
struct AppVersion: Comparable, Codable, Sendable, CustomStringConvertible {
  private let major: Int
  private let minor: Int
  private let patch: Int

  init?(_ value: String) {
    let parts = value.split(separator: ".", omittingEmptySubsequences: false)
    guard parts.count == 3,
      let major = Int(parts[0]), let minor = Int(parts[1]), let patch = Int(parts[2]),
      major >= 0, minor >= 0, patch >= 0, value == "\(major).\(minor).\(patch)"
    else { return nil }
    self.major = major
    self.minor = minor
    self.patch = patch
  }

  static func < (lhs: Self, rhs: Self) -> Bool {
    (lhs.major, lhs.minor, lhs.patch) < (rhs.major, rhs.minor, rhs.patch)
  }

  var description: String { "\(major).\(minor).\(patch)" }
}

struct AppRelease: Codable, Equatable, Sendable {
  let version: AppVersion
  let minimumOS: AppVersion
  let notes: String

  var page: URL {
    let releases = "https://github.com/achimala/superdream/releases/tag/"
    return URL(string: releases + "app-v" + version.description)!
  }

  /// Only a published stable app release with explicit compatibility and
  /// player-facing notes can produce an offer. Ignore URLs in the response.
  private struct Entry: Decodable {
    let tagName: String?
    let publishedAt: String?
    let prerelease: Bool?
    let draft: Bool?
    let body: String?

    func release() -> AppRelease? {
      let prefix = "<!-- min-ios="
      guard draft == false, prerelease == false,
        let date = publishedAt, ISO8601DateFormatter().date(from: date) != nil,
        let tag = tagName, tag.hasPrefix("app-v"),
        let version = AppVersion(String(tag.dropFirst(5))),
        let body, body.utf8.count <= 16_384
      else { return nil }
      let lines = body.replacingOccurrences(of: "\r\n", with: "\n")
        .split(separator: "\n", maxSplits: 1, omittingEmptySubsequences: false)
      guard lines.count == 2, lines[0].hasPrefix(prefix), lines[0].hasSuffix(" -->") else {
        return nil
      }
      let minimum = String(lines[0].dropFirst(prefix.count).dropLast(4))
      guard let minimumOS = AppVersion(minimum) ?? AppVersion(minimum + ".0") else { return nil }
      let notes = lines[1].trimmingCharacters(in: .whitespacesAndNewlines)
      guard !notes.isEmpty else { return nil }
      return AppRelease(version: version, minimumOS: minimumOS, notes: notes)
    }
  }

  func compatible(installed: AppVersion, system: AppVersion) -> Bool {
    version > installed && minimumOS <= system
  }

  static func newest(in data: Data, installed: AppVersion, system: AppVersion) throws -> AppRelease?
  {
    let decoder = JSONDecoder()
    decoder.keyDecodingStrategy = .convertFromSnakeCase
    return try decoder.decode([Entry].self, from: data)
      .compactMap { $0.release() }
      .filter { $0.compatible(installed: installed, system: system) }
      .max { $0.version < $1.version }
  }

  private final class DirectOnly: NSObject, URLSessionTaskDelegate {
    func urlSession(
      _ session: URLSession, task: URLSessionTask,
      willPerformHTTPRedirection response: HTTPURLResponse,
      newRequest request: URLRequest
    ) async -> URLRequest? { nil }
  }

  static func lookup(
    installed: AppVersion, system: AppVersion, protocolClass: URLProtocol.Type? = nil
  ) async throws -> AppRelease? {
    let url = URL(string: "https://api.github.com/repos/achimala/superdream/releases?per_page=100")!
    let config = URLSessionConfiguration.ephemeral
    config.httpCookieStorage = nil
    config.urlCredentialStorage = nil
    config.urlCache = nil
    config.timeoutIntervalForResource = 20
    if let protocolClass { config.protocolClasses = [protocolClass] }
    let session = URLSession(configuration: config)
    defer { session.invalidateAndCancel() }
    var request = URLRequest(url: url)
    request.setValue("application/vnd.github+json", forHTTPHeaderField: "Accept")
    let (bytes, response) = try await session.bytes(for: request, delegate: DirectOnly())
    let limit = 4 << 20
    guard let http = response as? HTTPURLResponse, http.url == url, http.statusCode == 200,
      http.expectedContentLength <= limit
    else { throw URLError(.badServerResponse) }
    var data = Data()
    for try await byte in bytes {
      guard data.count < limit else { throw URLError(.dataLengthExceedsMaximum) }
      data.append(byte)
    }
    return try newest(in: data, installed: installed, system: system)
  }
}

@MainActor final class AppUpdates: ObservableObject {
  enum Channel: String { case source, ipa, development, independent }
  enum Status { case idle, checking, checked, unavailable }

  static let shared: AppUpdates = {
    let info = Bundle.main.infoDictionary ?? [:]
    let os = ProcessInfo.processInfo.operatingSystemVersion
    return AppUpdates(
      channel: Channel(rawValue: info["ConsoleUpdateChannel"] as? String ?? "") ?? .independent,
      installed: AppVersion(info["CFBundleShortVersionString"] as? String ?? ""),
      build: info["CFBundleVersion"] as? String ?? "—",
      system: AppVersion("\(os.majorVersion).\(os.minorVersion).\(os.patchVersion)")!,
      defaults: .standard)
  }()

  let channel: Channel
  let installed: AppVersion?
  let build: String
  let system: AppVersion
  private let defaults: UserDefaults
  private let preference: String
  private static let attempted = "appUpdates.attempted"
  private static let cached = "appUpdates.release"
  private static let dismissed = "appUpdates.dismissed"

  @Published private(set) var automatic: Bool
  @Published private(set) var status = Status.idle
  @Published private(set) var release: AppRelease?
  @Published private(set) var badge = false

  // Only official builds have a distribution route.
  // Unknown channels stay offline until they have a verified listing.
  var canCheck: Bool { channel != .independent && installed != nil }

  init(
    channel: Channel, installed: AppVersion?, build: String, system: AppVersion,
    defaults: UserDefaults
  ) {
    self.channel = channel
    self.installed = installed
    self.build = build
    self.system = system
    self.defaults = defaults
    preference = "appUpdates.automatic." + channel.rawValue
    automatic = defaults.object(forKey: preference) as? Bool ?? (channel == .source || channel == .ipa)
    if automatic, canCheck, let installed, let data = defaults.data(forKey: Self.cached),
      let saved = try? JSONDecoder().decode(AppRelease.self, from: data),
      saved.compatible(installed: installed, system: system)
    {
      show(saved)
    }
  }

  func setAutomatic(_ enabled: Bool) {
    guard canCheck else { return }
    automatic = enabled
    defaults.set(enabled, forKey: preference)
  }

  private func show(_ result: AppRelease?) {
    release = result
    let dismissed = defaults.string(forKey: Self.dismissed).flatMap(AppVersion.init)
    badge = result.map { next in dismissed.map { $0 < next.version } ?? true } ?? false
  }

  func remindLater() {
    guard let release, badge else { return }
    defaults.set(release.version.description, forKey: Self.dismissed)
    badge = false
  }

  func check(
    manual: Bool = false, now: Date = Date(), protocolClass: URLProtocol.Type? = nil
  ) async {
    guard canCheck, let installed, status != .checking, manual || automatic else { return }
    if !manual, let attempt = defaults.object(forKey: Self.attempted) as? Date,
      now.timeIntervalSince(attempt) < 86_400
    {
      return
    }

    // Charge attempts before awaiting the network. Failed and interrupted
    // launches get the same budget, while an explicit retry is always available.
    defaults.set(now, forKey: Self.attempted)
    status = .checking
    do {
      let latest = try await AppRelease.lookup(
        installed: installed, system: system, protocolClass: protocolClass)
      try Task.checkCancellation()
      if let latest {
        defaults.set(try JSONEncoder().encode(latest), forKey: Self.cached)
      } else {
        defaults.removeObject(forKey: Self.cached)
      }
      show(latest)
      status = .checked
    } catch {
      status = .unavailable
    }
  }
}
