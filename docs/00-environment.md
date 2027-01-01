# 环境调查 · 2027-01-01

Windows，PowerShell 7.7.0，Python 3.13.0，Git 2.47.1.windows.1。工作目录最初为空。系统未找到 gh，使用 [GitHub CLI](https://github.com/cli/cli/releases/tag/v2.108.0) 的 Windows amd64 便携包，核对 Release SHA-256 后解压至仓库同级 gh/bin。gh 自身没有保存登录，借助 Git Credential Manager 的现有授权，通过 /user 确认 dracohao。Fork 返回 admin、push，Actions enabled。

[上游 main](https://github.com/achimala/superdream/commit/75a489d1a09e9a377fee0a4e2d03c88d2d4a58b1) 提交日期 2026-12-31，应用 0.1.0，源码包 REVISION 为 b81bfe41711be5fd995206920de70bc17e3dde3a。两种编号用途不同。

检查 README、[Releases](https://github.com/achimala/superdream/releases)、Issues 1–5 和 [PR 6](https://github.com/achimala/superdream/pull/6)。graphics、graphics-1、graphics-2 只提供图形相关文件。未见官方 IPA、TestFlight、App Store、Windows 或 Android 下载，设备族只有 iPhone。GitHub 仓库检索未找到经过验证的完整 iPad 交付方案。原 source.yml 走模拟器，社区 PR 报告 27.2 可编译，未用其二进制。其余已报问题涉及下载中断、快速恢复、控制器和音频切换，测试前请备份。
