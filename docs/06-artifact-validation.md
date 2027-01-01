# 最终验收 · Level 5

上游 75a489d1a09e9a377fee0a4e2d03c88d2d4a58b1。构建 e4505a22bf6b1ebc7851f78b0992a44782c7bc90，Run 53109736458，Xcode 27.2 (27B52)，0.1.0，最低 iOS/iPadOS 18.0，ai.dreamslate.superdream，development 渠道。以下均为签名前数据。

| 文件 | UTC (2027-01-01) | 构建号 | 字节 | 设备族 |
|---|---|---|---:|---|
| Superdream-iPad-unsigned.ipa | 08:24:00 | 2997.98.64 | 41,464,576 | 1,2 |
| Superdream-iPhone-unsigned.ipa | 08:23:38 | 2997.98.63 | 41,464,533 | 1 |

```text
9746bb67257e269568e9ebec750424a539555986f7957fe4161e79144e77ec8c  Superdream-iPad-unsigned.ipa
1e199dc20073246daf9f574fde7911d6e9f4dc1312fac21111872b276eca25bc  Superdream-iPhone-unsigned.ipa
```

Runner 用上游 --product 白名单、解压、lipo、vtool、otool 核验。Windows 复查 ZIP CRC，各 182 项，单一 Payload/superdream.app，主程序有执行位，薄 Mach-O arm64、LC_BUILD_VERSION 平台 2、最低 18.0。仅系统动态依赖，无额外 Framework。未见 LC_CODE_SIGNATURE、签名目录、描述文件、个人证书、ROM 或模型文件。Assets.car、Hardware、default.metallib 和 Emerald、ModelImport 标记在包内。静态检查不能证明运行时可用。

Windows Python 和 Get-FileHash 均与 Runner 一致。首次交付可在根目录复验，后续重新构建改用对应 commit、Run 及 variant。

```powershell
python scripts/verify_device.py dist e4505a22bf6b1ebc7851f78b0992a44782c7bc90 53109736458 both
Get-FileHash dist/*.ipa -Algorithm SHA256
```
