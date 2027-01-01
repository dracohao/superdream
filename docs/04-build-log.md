# 2027-01-01 构建记录

- [首次 Run 53106236090](https://github.com/dracohao/superdream/actions/runs/53106236090) 成功，5e4120a，耗时 32 分 41 秒。先按原配置验证 iPhone，再覆盖设备族生成通用版。初次 Windows 下载时 PowerShell 高级函数将 -D 解析为公共参数，gh 收到多余位置参数。改用普通函数转发 @args 后通过 -ResumeRun 下载复验。首版位于 history/20270101-162454-357。
- 首版日志提示窗口模式应支持全部方向。第二版在 iPhone 完成后仅向生成的 Display.plist 增加 iPad 四方向键，保留原 UIRequiresFullScreen=false。打包时校验实际方向集合。上游 ios/ 和 setup 零改动。
- [最终 Run 53109736458](https://github.com/dracohao/superdream/actions/runs/53109736458) 由 rebuild.ps1 完整触发并下载。macOS 27.0.1 arm64，Xcode 27.2 27B52，Metal 32023.922。mGBA、Draco、两个 Release 真机目标全部通过。方向警告消失。上游仍有非阻断编译警告。完整输出在本机 logs/run1.txt、logs/run2.txt，未提交远端。
- 本次上游无新提交。新版本合并冲突路径未实地触发。未执行模拟器或真机测试。
