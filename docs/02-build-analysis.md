# 真机构建链

1. [setup](../setup) 的 phone 路径选 iphoneos，检查工具与 Metal。core.sh 调 mgba.sh 从 codeload 下载 mGBA 0.10.5，按固定 SHA-256 校验，再用 CMake、Unix Makefiles 生成 arm64 静态 libmgba.a 和 defines.rsp。模拟器虽然也可为 arm64，SDK 和 Mach-O 平台不同。
2. [build.py](../ios/Console/build.py) 经 --source-install 校验硬件资源、生成 Installed.swift 注册表、图标和 Display.plist，用 XcodeGen 生成 ios/superdream.xcodeproj。预构建步骤给目标单独写入构建号。选择 superdream，排除 superdream classic 和演示目标。Swift 静态模块包含 Emerald、渲染器和 ModelImport，着色器随目标编入 default.metallib。
3. 工程引用 Draco 时，[draco.py](../ios/Tools/draco.py) 下载校验 Google Draco 1.5.9，用 Apple Clang 构建解码器和桥接层。真机三元组 arm64-apple-ios18.0。需要网络和 Apple 工具链，未发现依赖用户本地模型或私有 SDK。
4. 关闭构建签名，个人 Team 留到侧载。工程未发现要求付费能力的 entitlements、额外动态框架或绑定原签名的启动校验。原 ID ai.dreamslate.superdream。CI 下 ConsoleUpdateChannel 为 development，AppUpdates.swift 默认关闭应用自动检查，可手动查。图形更新另走 PackDownload.swift，使用内置公钥验证清单、分片校验、ContentStore.swift 验证内容并按代管理。重签后的运行行为待测。
5. iOS 18.0 是部署目标。部分布局代码受 iOS 27.1 可用性判断保护，仍须新 SDK 编译。见 [上游问题 1](https://github.com/achimala/superdream/issues/1)。
