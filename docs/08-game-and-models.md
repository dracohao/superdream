# 合法自有游戏与模型

[上游说明](../ios/Tools/EMERALD-MODELS.md) 指定未修改的英文 Pokémon Emerald Revision 0。自行准备并解压，在 Windows PowerShell 检查，下式应返回 True。

```powershell
(Get-FileHash -LiteralPath 'D:\Games\Emerald.gba' -Algorithm SHA1).Hash -eq 'f3ae088181bf583e55daf962a92bb46f4f1d07b7'
```

把自己的 .gba 放入 iPad「文件」。在库点 Import from Files 或 + 导入，保持界面打开并使用非计费 Wi-Fi，等待图形包完成后选 Play Enhanced。Play Classic 会停止首次下载，长按卡带 → Enhancements → Check GitHub 可重试。遇到签名或校验失败，检查网络并等待上游修复，保留验证机制。

## 图形包实际预算

2027-01-01 下载 [清单](https://github.com/achimala/superdream/releases/download/graphics/packs.json) 和 [.sig](https://github.com/achimala/superdream/releases/download/graphics/packs.json.sig)，用 PackDownload.swift 中的 Ed25519 公钥和 Node crypto.verify 验签通过。graphicsVersion 2，最低应用 0.1.0。按该 SHA-1 对应的 parts 统计，16 片共 694,094,812 字节，decodedBytes 合计 768,329,487 字节，最大压缩片 50,300,001 字节。部分复用 graphics-1，不能只统计 graphics-2 Release。

源码 spaceBytes 预检为解码总量加最大片，即 818,629,488 字节。实际安装占用还受文件系统、旧包和个人层影响。建议首次留 3 GB 以上，批量模型另加余量。这是预算，未下载分片或实测安装峰值。

## 个人美术

公共包自带场景、动画和占位形象，个人模型可选。仅用自制或获授权的资源。安装公共包并启用增强后，长按卡带 → Enhancements → Personal artwork → Import models。

- 单个自包含 glTF 2.0 GLB 最大 64 MiB，贴图嵌入。可选 GLB files、ZIP archive、Folder 或 GitHub repository。目录示例为 models/027.glb 与 models/027-shiny.glb，按全国图鉴号区分普通和闪光。训练家不在该选择器内。公开仓库可粘贴 HTTPS 仓库或子目录地址，Scan repository 后只下载勾选文件。个人文件直接本地导入。
- 检查每项建议，Choose appearance 手工修正。Prepare models 或 Download and prepare 后 Preview，旋转、缩放并查看动作。Partial animation 可能缺少表情，Static pose 为固定姿势。可选 Animated only。当前重点检查暴鲤龙、烈空坐、引梦貘人、梦歌仙人掌以及开场的木守宫、火稚鸡、水跃鱼、蛇纹熊。开场普通形态要保留身体纹理和完整眼部表情，动作不兼容时会跳过。
- 查看 Skipped only 和实际勾选数，Create personal pack → Install pack，也可 Save to Files 导出 .dreampack。Compare models 对照公共版与当前版，分别检查两种形态。重复覆盖以最新层为准，Remove 恢复下层。中断可尝试 Resume。保留 GLB 原件，个人包与具体公共版本匹配，更新后可能需要重新转换。
