# 验证记录

运行时间：2026-12-29 14:58:08（北京时间，UTC+8）

测试环境：Linux 6.12.115+ x86_64；无头 Google Chrome，软件渲染（--disable-gpu）。

## 命令与原始输出

```text
$ node --test verification/spring.test.mjs
✔ underdamped, critical and overdamped springs converge (0.784046ms)
✔ integration is independent of frame partitioning (1.016865ms)
✔ invalid parameters are rejected (0.266057ms)
ℹ tests 3
ℹ suites 0
ℹ pass 3
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 57.675222
exit code: 0
```

```text
$ node verification/browser.mjs --capture
Browser: Chrome/157.0.8103.78 Node: v24.24.0
desktop card image ratios [1.333,1.333,1.333,1.333,1.333,1.333]
PASS desktop: six cards, images loaded, no horizontal overflow
PASS desktop: category filtering
PASS desktop: intermediate shared-element transition (progress 0.221)
PASS desktop: mid-transition close preserves position and velocity; focus restored
PASS desktop: keyboard open, modal isolation, final artwork alignment
PASS desktop: short drag returns to open detail
PASS desktop: long drag dismisses detail
PASS desktop: Escape closes detail
PASS desktop: system reduced motion and backdrop close
mobile card image ratios [1.333,1.333,1.333,1.333,1.333,1.333]
PASS mobile: six cards, images loaded, no horizontal overflow
PASS mobile: category filtering
PASS mobile: intermediate shared-element transition (progress 0.221)
PASS mobile: mid-transition close preserves position and velocity; focus restored
PASS mobile: keyboard open, modal isolation, final artwork alignment
PASS mobile: short drag returns to open detail
PASS mobile: long drag dismisses detail
PASS mobile: Escape closes detail
PASS mobile: system reduced motion and backdrop close
FRAME TIMING (headless, informational): {"frames":54,"durationMs":883,"medianMs":16.7,"p95Ms":16.8}
PASS resize while open realigns artwork and restores page
PASS no browser errors
exit code: 0
```

以上为 AI 代理编写的自动测试结果，未经独立的人类工程师复核。未在实体手机上测试。

本单与此前订单 9574（课程详情页、搜索与学习进度）不同，主题为虚构展览的共享元素弹簧动效；订单 20005 和 19283 均为 Go 微服务题。
