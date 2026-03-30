# PBL Studio AI — 本地运行指南

## 快速启动

### 方法一：直接打开（推荐）
直接用浏览器打开 `index.html` 文件即可使用。

### 方法二：本地服务器（AI 功能需要）
如果需要使用真实 AI 功能，由于浏览器 CORS 限制，建议通过本地服务器打开：

```bash
# 进入项目目录
cd pbl-studio

# Python 3
python3 -m http.server 3000

# 或 Node.js
npx serve .
```

然后访问 http://localhost:3000

## AI 功能配置

1. 点击左侧边栏底部的 **「AI 设置」** 按钮
2. 输入你的 Anthropic API Key（格式：`sk-ant-...`）
3. 选择 AI 模型（推荐 Claude Sonnet 4）
4. 点击保存

> **获取 API Key：** https://console.anthropic.com
> API Key 仅存储在本地浏览器，不会上传至任何服务器。

**无 API Key 也可使用：** 平台内置模拟 AI 响应，可体验完整界面交互。

## 功能说明

| 功能 | 说明 |
|------|------|
| 工作台 | 查看和管理所有 PBL 项目 |
| PBL Canvas 编辑器 | 结构化编辑 8 个核心设计区块 |
| AI 助手面板 | 对话式 AI，提供生成、优化、建议 |
| 快捷 AI 指令 | 每个区块内置针对性 AI 快捷按钮 |
| AI 项目评审 | 一键获取完整 PBL 方案评分与建议 |
| 自动保存 | 实时保存到浏览器 LocalStorage |
| 导出 | 一键导出为 Markdown 文档 |

## 文件结构

```
pbl-studio/
├── index.html    # 工作台（项目列表）
├── editor.html   # PBL Canvas 编辑器
├── style.css     # 全局样式
├── app.js        # 应用逻辑 + AI 集成
└── README.md     # 本文档
```
