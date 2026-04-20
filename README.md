# 法宝乐园

一个纯前端的轻量法学互动网页小游戏，包含两个模式：

- `反诈普法竞答`：10 题快答，带倒计时
- `法律常识闯关`：3 关递进，关卡有通关线

## 运行方式

### 直接打开

直接双击 [index.html](./index.html) 也能玩。

说明：

- 页面会优先读取 `data/questions.json`
- 如果浏览器限制本地 `file://` 读取 JSON，会自动回退到 `data/questions-fallback.js`

### 用本地静态服务打开

如果你想验证 JSON 读取流程，可以在项目根目录执行：

```powershell
python -m http.server 8000
```

然后访问 `http://localhost:8000`

## 文件结构

- `index.html`：页面骨架
- `styles.css`：UI 样式
- `app.js`：模式切换、答题逻辑、结果页、本地存档
- `data/questions.json`：主题库
- `data/questions-fallback.js`：本地直开回退题库

## 题库说明

题目依据主要来自官方法规与官方反诈宣传材料，包括：

- 《中华人民共和国反电信网络诈骗法》
- 《中华人民共和国民法典》
- 《中华人民共和国未成年人保护法》
- 《中华人民共和国法律援助法》
- 《中华人民共和国宪法》
