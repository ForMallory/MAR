# MAR · Linux 服务器部署指南

[返回项目 README](../README.md) · [线上演示](https://mallory.com.cn/mar/)

本地开发使用 `app.py`；Linux 生产环境使用 `server.py`（FastAPI + Uvicorn），提供真实智谱教学与 CPU 智能蒙版。本文将部署、更新和故障处理与项目介绍分开，适用于首次部署，也可作为已有服务的维护参考。

## 1. 准备环境与配置

准备 Linux、Git、Python 3.10+（推荐 3.12），使用已有 Nginx 或宝塔部署反代。推荐使用独立的 Conda 环境或 venv，不要求 GPU。

```bash
git clone https://github.com/ForMallory/MAR.git
cd MAR
conda create -n mar python=3.12 -y
conda activate mar
python -m pip install -r requirements.txt
python setup_key.py
```

已有项目或环境时不必重新克隆、创建环境。密钥存于本地 `.env` 或环境变量 `ZHIPU_API_KEY`，环境变量优先；文件只授权服务账号读取，不得进入 Git 仓库。API 使用与费用参考[平台定价](https://docs.bigmodel.cn/cn/guide/start/pricing)。

## 2. 下载模型、启动并初步验证

生产入口依赖服务端分割模型。模型仅在服务器下载一次，访问者无需下载大模型。

```bash
python download_mask_model.py
python -m unittest test_teacher test_review
python -B -m uvicorn server:app --host 127.0.0.1 --port 8000 --workers 1
```

下载脚本从 Hugging Face 获取约 4.42 MB 的量化 ONNX 权重，校验 SHA-256 后写入 `models/segformer-b0/model_quantized.onnx`。模型文件不进入 Git 仓库。下载源若不通，使用可访问的相同权重并校验哈希，不可随意替换模型。公开部署需核对[上游模型使用许可](https://huggingface.co/nvidia/segformer-b0-finetuned-ade-512-512)。

另开终端：

```bash
curl -fsS http://127.0.0.1:8000/api/config
```

完整配置预期为 `{"cloud":true,"mask":true}`。这只说明密钥和模型文件存在，实际教学、蒙版调用仍要另行验证。停止临时测试进程后再启用常驻服务。

## 3. systemd 常驻运行

使用 [mar.service](../deploy/mar.service) 作为模板。按实际服务账号、项目根目录、Python 解释器路径修改副本，以非 root 服务用户运行，确认该用户可以读取模型和密钥配置。模板默认使用 `/opt/mar/.venv`，Conda 部署需相应配置 `WorkingDirectory` 和 `ExecStart`。不要直接覆盖已生效的服务器专用配置。

首次部署可在确认模板已适配后，将副本安装至 `/etc/systemd/system/mar.service`，然后运行：

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now mar
sudo systemctl status mar --no-pager
curl -fsS http://127.0.0.1:8000/api/config
```

后端仅监听本机 8000 端口，不应直接暴露给公网。

## 4. Nginx 反向代理与 HTTPS

参考 [mar.conf](../deploy/mar.conf)。替换示例域名、证书及实际服务地址；已有宝塔/Nginx 站点应使用原有配置，避免启动第二套服务。将域名 A/AAAA 记录解析至实际服务器（仅为确有 IPv6 服务的站点配置 AAAA），通过已有证书管理或受支持的 ACME 客户端配置 HTTPS，保留续期机制。安全组仅开放需要的 80/443 及管理通道。

模板包含 `/api/teach`、`/api/mask` 分别限流及 API 连接数限制，保留这些规则；三条 zone 声明应处于 Nginx 的 `http` 块中。根域名部署可按模板直接反代。

如果使用子路径（如 `/mar/`），静态页面需要把前缀剥离后反代至后端根路径：

```nginx
location = /mar {
    return 308 /mar/;
}

location ^~ /mar/ {
    proxy_pass http://127.0.0.1:8000/;
}
```

以上只是一段应合并进现有 HTTPS server 块的示例，不是完整站点配置。前端使用根路径 `/api/config`、`/api/teach`、`/api/mask`，必须另外保留对应的反向代理与接口限流。调整前备份原站点配置；验证语法后再重载：

```bash
sudo nginx -t && sudo systemctl reload nginx
```

访问部署域名的 `/api/config`，确认教学与蒙版配置；打开网站，上传获授权照片，实际验证 AI 回复、分割、局部调整、复查及导出。

## 5. 资源控制与网络要求

生产模板面向低配置 CPU 云服务器（例如 2 核 2 GB），采用单 Uvicorn worker、CPU 单线程分割。模型加载与推理性能取决于实际机器。

| 项目 | 默认限制或要求 |
| --- | --- |
| 智谱教学 | 同时最多 2 个请求，应用层每分钟 12 次、滚动 24 小时 120 次 |
| 智能蒙版 | 单并发，最多另等 2 个请求，等待超过 12 秒返回 429 |
| 蒙版请求体 | 固定 512×512 RGB，768 KiB；浏览器最长等待 80 秒 |
| Nginx | 模板按 IP 教学 6 次/分钟、蒙版 3 次/分钟，额外突发 3、1 次；API 在途连接最多 8 |
| systemd | 768 MiB 内存软阈值、1 GiB 硬上限，实际容量须实测 |
| 网络 | 服务端需要访问智谱 API 及首次下载模型的源 |

应用层计数存在进程内，重启清零，不是费用上限。教学模型可能切换重试；不应通过禁用限流来掩盖上游限额。取消浏览器蒙版请求不保证立即终止已经开始的服务器 CPU 推理。

## 6. 更新已上线版本

在服务器当前 MAR 仓库目录及原有 Python 环境中执行：

```bash
git status
git pull --ff-only
python -m unittest test_teacher test_review
sudo systemctl restart mar
sudo systemctl status mar --no-pager
sudo journalctl -u mar -n 30 --no-pager
```

如工作树存在未提交修改，先确认并保留服务器专用配置，避免强制覆盖。依赖变化时重新安装依赖；已有正确的模型权重时不必重新下载。模板有变化时确认差异后更新对应配置。仅修改 README、截图或文档不需要重启网站。新开网页会加载当前版本，已打开页面刷新可确保加载新脚本。

## 7. 常见问题

| 现象 | 检查与处理 |
| --- | --- |
| 显示本地演示 | 检查 HTTPS、`/api/config`、服务账号是否能读取密钥；重新打开页面 |
| 首页报 502 | 查看 systemd 日志，检查本机 8000 端口和反向代理目标 |
| AI 返回 502 / 云端暂不可用 | 查看 `/api/teach` 返回的安全错误类别与 systemd 日志；保留调整稍后重试 |
| 429 / 服务繁忙 | 应用、代理或上游可能限流，稍后重试，不连续提交 |
| 413 / 504 | 检查代理请求体限制、超时及后端服务状态 |
| 智能选区不可用 | 确认生产入口、HTTPS、模型文件及读取权限，配置为 true 不证明实际推理成功；失败时可手绘选区 |

```bash
sudo journalctl -u mar -n 60 --no-pager
curl -fsS http://127.0.0.1:8000/api/config
```

检查时不要打印、传播真实 API Key 或 `.env`。如更换密钥，重启服务后再进行真实 AI 请求验证。
