# iPad 兼容性检查

通用版在 xcodebuild 加 TARGETED_DEVICE_FAMILY=1,2。未改应用源码。以解包后的 UIDeviceFamily 为准。系统最低 18.0。上游 Display.plist 声明正竖屏、左右横屏，未单列 ~ipad 或倒置竖屏，UIRequiresFullScreen 为 false，支持多场景。最终构建在生成的 plist 中单独补齐 iPad 四方向，已解包确认。窗口和分屏行为须实测。

- Platform/Host/Player.swift 的 layoutSubviews 和 safeAreaInsetsDidChange 重新计算可用范围。Emerald/Sources/App.swift 依据窗口安全区、DeckPlan 和方向放置按键，原画面按 240×160 等比适配，Metal drawableSize 取视图尺寸乘 nativeScale。大屏像素数增加，注意发热和掉帧。
- 触控取局部坐标。旋转、窗口缩放后需试摇杆边界、A/B 同按、菜单和画面点击是否对齐。检查圆角、底部手势条和键盘遮挡。未见强制 iPhone idiom 的启动限制。
- Enhancements.swift、PersonalBrowser.swift 用系统文件选择器。实测取消、重开、文件夹授权、模型预览和导出。先全屏，再分屏、台前调度、后台恢复。暂无模拟器或真机结论。
