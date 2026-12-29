# 运行参考成品

需要 Python 3 和现代浏览器。无第三方依赖，无需构建。

```bash
python3 -m http.server 8000
```

在本目录运行上述命令，然后打开 http://localhost:8000 。
页面通过 `fetch` 读取 `data/`，因此请使用 HTTP 服务，不要直接以 `file://` 打开。

- `index.html`：页面结构
- `styles.css`：桌面与手机样式
- `spring.js`：阻尼弹簧方程的解析积分
- `app.js`：筛选、共享元素转场、拖动和键盘交互
- `assets/`、`data/`：与 `02_inputs/` 相同的图片和数据副本

浏览器控制台可调用 `motionDemo.snapshot()` 查看当前动画状态。
