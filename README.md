# 卡片展开、共享元素转场与弹簧阻尼动效

ClawHunt 订单 14374。Visual Coding 参考设计复刻 · 动效复刻 · 困难。

- `01_requirements.md`：两轮原始需求与时序规格
- `02_inputs/`：桌面和手机的六张关键帧参考图、原创 SVG、卡片数据与动效参数
- `03_solution/`：原生 HTML、CSS、JavaScript 参考成品
- `04_rubric.md`：视觉、功能、定量验收标准
- `LICENSES.md`、`LICENSE-MIT.txt`：来源与授权
- `verification/`：自动测试脚本和实际验证记录

## 启动

```bash
cd 03_solution
python3 -m http.server 8000
```

打开 http://localhost:8000 。

## 验证

在仓库根目录运行（Node.js 22 或更新版本）：

```bash
node --test verification/spring.test.mjs
node verification/browser.mjs
```

浏览器测试需要 Google Chrome，默认使用 `google-chrome`，可通过 `CHROME` 环境变量指定路径。测试会启动独立的无头浏览器和临时本地服务，结束后自动关闭。添加 `--capture` 会重新生成 `02_inputs/` 中的六张参考截图。
