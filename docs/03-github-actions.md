# 手动构建

[工作流](../.github/workflows/build-ipa.yml) 在 [标准 arm64 镜像](https://github.com/actions/runner-images/blob/main/images/macos/xcode-27-arm64-Readme.md) 选择 Xcode 27.2，先实际运行 Metal，再按需下载组件。权限 contents: read，Checkout 不保留凭据，110 分钟超时，同组串行。公开 Fork 的 Actions 日志与 Artifact 可被其他有读取权限的用户查看，产物留存期设为一天。没有创建 Release。

Actions → Unsigned device build → Run workflow，选择 build/ipad-unsigned。iphone 使用上游配置，universal 覆盖设备族，both 先通过 iPhone 验证再构建通用版。只下载成功 Run 的 device，失败看 diagnostics。脚本使用 pipefail，解析 -showBuildSettings 的 TARGET_BUILD_DIR 和 FULL_PRODUCT_NAME。

在本机仓库根目录使用 PowerShell 7.2+、Python 3.9+、Git 和 gh 2.108。运行 `./scripts/rebuild.ps1 -CheckOnly` 查看变更，`./scripts/rebuild.ps1` 合并上游、验证清单、推送个人分支、触发并下载。可指定 -Variant universal 或 iphone。中断后使用 `./scripts/rebuild.ps1 -ResumeRun 运行编号`，单包需同时指定原 Variant。旧 dist 移至 history。回退时先导出存档，使用同一签名配置重签旧包。

工作区有修改、分支落后、合并冲突或源码清单不符时停止。冲突时检查 git status，人工解决后提交，或用 git merge --abort 放弃本次合并。新增文件须在 FILE_LICENSES.json 登记来源、许可、LF 内容 SHA-256。不要盲目刷新摘要。
