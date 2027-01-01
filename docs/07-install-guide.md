# Windows 签名安装到 iPad

核对日期 2027-01-01。只在本人电脑操作，不把 Apple 账号、密码、验证码或签名材料交给聊天、仓库或工作流。Sideloadly 是第三方工具，使用前确认信任其凭据处理方式。

## 首次安装

1. 确认 iPadOS ≥ 18.0。访问 [Sideloadly 官网](https://sideloadly.io/)，选择 Windows 版。官网当前显示 0.80.0，Windows 需 Apple 网页版 iTunes 和 iCloud，未指定固定小版本。用官网 Windows 下载提示里的 Web iTunes 64-bit 和 Web iCloud 链接。若已有 Microsoft Store 版本，先确认同步、备份已完成，按官网要求卸载商店版后再安装网页版本。重启电脑。
2. 用能传数据的 USB 线直连，解锁 iPad，点信任此电脑并输入设备密码。先确认 iTunes 能看到设备。首次安装保持 USB 连接。
3. 打开 Sideloadly，核对目标 iPad。将 dist/Superdream-iPad-unsigned.ipa 拖入 IPA 区，选择 Apple ID 签名，输入本人账号。不要启用注入或移除功能。首次可使用自动唯一 Bundle ID，记录最终签名 ID 和相关选项，后续保持一致。原始包 ID 可能无法由个人团队注册。
4. 点击 Start，在本人电脑上按提示完成密码和双重认证。等待完成。若提示不受信任，在「设置 → 通用 → VPN 与设备管理」仅信任自己的开发者身份。
5. 按 [Apple 开发者模式说明](https://developer.apple.com/documentation/xcode/enabling-developer-mode-on-a-device)，在「设置 → 隐私与安全性 → 开发者模式」开启，重启并再次确认。若暂时没有此项，先完成配对和开发签名安装尝试，检查设备管理限制。打开应用后先试旋转和文件选择，再按 [游戏说明](08-game-and-models.md) 测试。

## 免费账户与续签

[Apple 个人团队限制](https://developer.apple.com/help/account/basics/about-your-developer-account) 为最多 10 个 App ID、3 台设备、每台最多 3 个应用，描述文件签发后 7 天过期。过期后重新签名安装。不要先删除应用。

在 Sideloadly 中为该应用启用自动刷新，允许后台 daemon 随 Windows 启动。若要无线刷新，在 iTunes 的设备摘要启用通过 Wi-Fi 同步并应用，电脑和 iPad 保持同一可互访网络。让电脑定期在线，在到期前查看刷新状态。如不成功，提前用 USB 重新签同一个包覆盖安装。自动刷新不负责下载新源码。

## 更新、备份和排错

- 游戏内正常存档，回到库长按卡带 → Saves → Export .sav，保存到应用沙盒之外，保留原文件名。检查文件非空。快速恢复状态不包含在内。更新后如需恢复，先导入相同 ROM，再从 Saves → Import .sav 选择备份，覆盖前先备份现有进度。
- 更新保持同一 Apple 账号、Team、签名后 Bundle ID，直接覆盖。若 iPad 版异常，先备份，尝试用 iPhone 版同配置覆盖。若系统拒绝降设备族，可改用另一个唯一 ID 并行试装，然后导入 ROM 和 .sav。新 ID 有独立沙盒，占额外名额。iPhone 兼容模式是否可用取决于系统。
- 找不到设备先查 USB 线、信任、iTunes 驱动与版本。签名失败先查账号验证、App ID 冲突、免费配额和网络。安装后打不开检查开发者模式、信任、到期时间和系统版本。进入应用后才闪退，记录 iPad 型号、系统、方向、分屏状态与触发动作，保留本地崩溃日志。
