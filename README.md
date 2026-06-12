# 每日花费记录

这是一个纯静态的每日支出记录小应用，可以直接部署到静态网站服务。

## 本地预览

```powershell
npm start
```

打开：

```text
http://127.0.0.1:3000/
```

## 让同一 Wi-Fi 下的人临时访问

1. 运行 `npm start`。
2. 在 PowerShell 执行 `ipconfig`，找到当前网络的 IPv4 地址。
3. 把下面的网址发给同一 Wi-Fi 下的人：

```text
http://你的IPv4地址:3000/
```

如果别人打不开，通常是 Windows 防火墙没有放行 Node.js，或不在同一个网络。

## 发布到网上

推荐三种方式：

- GitHub Pages：新建仓库，上传 `index.html`、`styles.css`、`app.js`，在仓库 Settings → Pages 启用。
- Netlify：把整个文件夹拖到 Netlify 的部署页面。
- Vercel：导入这个文件夹或 Git 仓库，按静态站点发布。

发布成功后，把生成的网址发给别人即可。

## 数据说明

当前版本的数据保存在浏览器 `localStorage` 中。别人打开网站时会使用他们自己的浏览器数据，不会看到你的支出记录，也不会多人同步。

如果你想让手机、电脑、朋友之间同步同一份账本，下一步需要接入数据库或后端服务，例如 Supabase、Firebase 或自建 API。
