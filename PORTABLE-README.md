# Aon GPT 便携版使用说明

## 🚀 快速启动

### Windows
1. 双击运行 `start.bat`
2. 等待显示 "Running at: http://localhost:3000"
3. 用浏览器打开 http://localhost:3000

### Mac/Linux
1. 打开终端，进入本文件夹
2. 运行 `chmod +x start.sh`（首次使用）
3. 运行 `./start.sh`
4. 用浏览器打开 http://localhost:3000

## 📦 文件说明

```
aon-gpt-portable/
├── dist/                 # 前端静态文件（自动生成）
├── server.js            # 服务端程序
├── start.bat            # Windows 启动脚本
├── start.sh             # Mac/Linux 启动脚本
├── .env                 # 配置文件（API密钥等）
└── README.md            # 本说明文件
```

## ⚙️ 配置说明

编辑 `.env` 文件可修改以下设置：

```env
# DeepSeek API 密钥（默认已填写）
DEEPSEEK_API_KEY=sk-8fa9d598827c486990916d3e984d983c

# 服务端口号（默认3000）
PORT=3000
```

## 🔧 系统要求

- **Node.js 18+** （如未安装，请从 https://nodejs.org/ 下载）
- 现代浏览器（Chrome/Edge/Firefox/Safari）
- 网络连接（用于调用 DeepSeek API）

## 💾 数据存储

- 所有对话数据保存在浏览器本地存储中
- 关闭服务器不会丢失历史记录
- 清除浏览器数据会删除历史记录

## 🔒 隐私说明

- 仅身份证号会被脱敏处理
- 所有数据通过 DeepSeek API 处理
- 不收集任何用户数据

## 🛑 停止服务

在运行窗口中按 `Ctrl+C` 即可停止服务器

## 📞 技术支持

如有问题，请检查：
1. Node.js 是否已正确安装
2. 3000端口是否被占用（可修改 .env 中的 PORT）
3. 网络连接是否正常
