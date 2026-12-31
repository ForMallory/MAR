# MAR: Master the Art of Retouching

让初学者跟着 AI 看懂照片，亲手完成修图。

![MAR 首页使用的摄影主视觉](hero.webp)

[快速开始](#快速开始) · [模型与数据](#模型与数据) · [Linux 部署](#linux-部署) · [域名与反向代理](#域名与反向代理) · [课程项目](#课程项目)

## 功能演示

**试一次逆光人像。** 添加照片，选择「人像写真」，输入「希望脸亮一点，别让天空更白」。点击 Start 后，先看助手判断哪里需要调整。如果它建议局部提亮，进入「蒙版 → 人物」，检查红色选区，再轻推局部阴影。脸部有层次、暗部还保留黑位时就停。完成阶段后提交复查，也可以直接导出。

![开发过程中截取的风景照片分析与阶段复查对话，当前版本已调整消息分隔](demo/assistant.webp)

| 环节 | 可以做什么 |
| --- | --- |
| 明确目标 | 选择 10 个场景之一或填写自定义需求。两者并存时优先考虑文字。没有想法可选「AI 智能推荐」。滚动浏览不会自动选中 |
| 跟着练习 | 开启指导模式，让助手定位控件、解释方向和停止条件。可追问原因，也可以说“直接进入色彩优化阶段” |
| 判断画面 | 观察 RGB 直方图、亮度、通道剪切、波形，点击照片取色。直方图纵轴经过平方根缩放 |
| 手动编辑 | 光线、白平衡、自然饱和度、HSL、RGB、曲线、色轮、细节、旋转与裁剪。可撤销、重做和对比 |
| 局部处理 | 最多 12 个独立蒙版，支持手绘、渐变和智能选区。用「修复」处理小瑕疵，手动仿制时按 Alt / Option 取样 |
| 查看与导出 | 滚轮围绕指针缩放，按住空格拖动，支持适应画布和 100% 查看。左栏可收起，助手可移动、缩放、最小化 |

支持 JPG、PNG、WebP，单张上限 30 MB、4000 万像素。透明区域按白底处理。导出 JPEG 或 PNG，可缩小或保留裁剪后的原始分辨率，下载位置由浏览器决定。导出不保留 EXIF、网格和选区标记。离开工作区时会提示处理未导出的修改，放弃或刷新后没有草稿可恢复。

## 快速开始

准备 Python 3.10+（推荐 3.12），在项目根目录运行。已有 Conda 环境可以直接使用。

```bash
python app.py
```

打开 [http://127.0.0.1:8000](http://127.0.0.1:8000)，选择「使用示例照片」即可试用。开发入口只依赖 Python 标准库，依赖文件用于生产服务。没有密钥时仍可修图和使用本地规则提示。

`python app.py` 是不下载模型的本地预览入口，手绘蒙版可用；智能分区推理只由 Linux 生产入口 `server.py` 提供，避免在个人电脑安装或下载模型。

### 开启云端教学

1. 在 [智谱控制台](https://bigmodel.cn/usercenter/proj-mgmt/apikeys) 创建模型标准 API 密钥。
2. 按 Ctrl+C 停止服务，运行 `python setup_key.py`，按提示粘贴密钥。输入时不回显。若已有环境变量，脚本会优先保存它。
3. 已有 `.env` 时直接编辑其中的 `ZHIPU_API_KEY`。环境变量优先于文件，替换旧密钥后需重启。Windows 可用 `Remove-Item Env:ZHIPU_API_KEY -ErrorAction SilentlyContinue` 清除当前终端的旧值。
4. 重新运行 `python app.py`，刷新页面。访问 [/api/config](http://127.0.0.1:8000/api/config) 看到 `{"cloud":true}` 仅表示读到了配置。实际上传示例图、收到模型回复并定位到工具，才能确认完整调用成功。

## 模型与数据

**Linux 服务器只需下载一次 4.42 MB 的量化蒙版权重；无需安装 CUDA 或运行向量数据库。** 2 核 2 GB 使用单个 Uvicorn worker、单线程 CPU 推理和单张蒙版并发。实际响应时间和可服务人数仍取决于 CPU 与请求频率。

| 任务 | 运行位置 | 下载与网络 |
| --- | --- | --- |
| 调色、裁剪、修复、导出 | 浏览器 Canvas | 无需模型 |
| 资料检索 | Python 进程内 BM25 | 知识随代码提供 |
| 看图、对话、复查 | 智谱 API | 服务器须能访问 `open.bigmodel.cn:443`，费用和限额以[平台定价](https://docs.bigmodel.cn/cn/guide/start/pricing)为准 |
| 智能蒙版 | Linux 服务器 ONNX Runtime CPU | 用户确认后，浏览器将 512×512 RGB 缩略像素发到本站 `/api/mask`；服务端运行 SegFormer B0 量化模型，单进程、单并发、单线程 |

模型权重只在 Linux 服务器下载，保存在被 Git 忽略的 `models/segformer-b0/`，不会由访问者的电脑下载或运行。浏览器发送固定大小的 512×512 RGB 像素，不发送原始文件或 EXIF；本站不保存该请求。推理队列一次只处理一张，其他请求等待。主体按面积和位置估算，细发丝需要修边。服务器模型未安装或推理失败时可改用手动画笔。公开部署前请核对[上游使用许可](https://huggingface.co/nvidia/segformer-b0-finetuned-ade-512-512)。

云端分析和主动复查发送重新编码的 JPEG 缩略图（长边最多 1024 像素）、目标、统计与调整上下文。普通对话只发送问题和上下文，不附新图。原始文件留在浏览器。本站后端不主动保存照片或聊天，第三方按其服务条款处理请求。仅使用有权提交的图片。

## Linux 部署

下文使用 Ubuntu 22.04 / 24.04、systemd 和系统 Nginx，假定有 sudo 权限。示例仓库为 `ForMallory/MAR`，域名为 `mar.example.com`，请按实际值替换。若服务器已有宝塔或其他服务管理 80/443，请使用已有反代，避免启动第二套 Nginx。

### 1. 安装依赖并拉取代码

```bash
sudo apt update
sudo apt install -y git python3-venv python3-pip curl nginx certbot python3-certbot-nginx
sudo useradd --system --user-group --home-dir /opt/mar --shell /usr/sbin/nologin mar
sudo install -d -m 755 -o "$(id -un)" -g "$(id -gn)" /opt/mar
git clone https://github.com/ForMallory/MAR.git /opt/mar
cd /opt/mar
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python download_mask_model.py
.venv/bin/python -m unittest test_teacher
```

以上创建用户与克隆仅首次执行。私有仓库可改用已授权的 SSH 地址。服务器不会从 GitHub 获得你电脑上的密钥。

`download_mask_model.py` 在服务器上从 Hugging Face 下载 4.42 MB 的量化 ONNX 权重，校验 SHA-256 后放到 `/opt/mar/models/segformer-b0/model_quantized.onnx`。这一步需要服务器访问 `huggingface.co:443`，只需首次执行；更新模型时再手动执行。模型不进入 Git 仓库，也不通过网页发送到访问者电脑。脚本输出 SHA-256 verified 表示下载完成。若部署目录使用专门的发布账号，请用该账号执行下载，确保 systemd 的 `mar` 用户可读取模型文件。

### 2. 单独配置服务器密钥

```bash
cd /opt/mar
.venv/bin/python setup_key.py
sudo chgrp mar .env
chmod 640 .env
sudo -u mar test -r /opt/mar/.env && echo 'Key file readable'
```

最后一行应显示可读。脚本默认创建仅文件所有者可读写的文件，这里授权服务组读取。如果只需要本地演示，可跳过整个步骤。

### 3. 交给 systemd 常驻运行

```bash
sudo install -m 644 deploy/mar.service /etc/systemd/system/mar.service
sudo systemctl daemon-reload
sudo systemctl enable --now mar
sudo systemctl status mar --no-pager
curl -fsS http://127.0.0.1:8000/api/config
```

看到 `active (running)` 后继续。服务只监听本机 8000，不要在安全组开放该端口。若端口被占用，同时修改服务模板和反代模板里的 8000。查看错误用 `sudo journalctl -u mar -n 60 --no-pager`。

## 域名与反向代理

### 4. 添加 DNS 解析

以阿里云为例，进入「云解析 DNS → 域名解析 → 你的域名 → 添加记录」。假设你拥有 `example.com`，想用 `mar.example.com`，记录类型选 **A**，主机记录填 **mar**，记录值填服务器公网 IPv4，TTL 保持默认。根域名用 `@`。只配置有实际服务的 IPv6 记录。

在云服务器安全组和系统防火墙放行 TCP 80、443，保留自己的 SSH 通道。运行 `getent ahostsv4 mar.example.com`，确认解析指向目标服务器。

### 5. 首次申请证书

以下步骤用于新站点。已有证书的站点跳到第 6 步，保留自己的证书路径和续期方式。宝塔用户在已有站点配置 HTTPS 和反向代理，按模板同步限流规则。两条 limit_req_zone 和一条 limit_conn_zone 放在 Nginx 的 http 块内。

```bash
DOMAIN=mar.example.com
cd /opt/mar
sudo mkdir -p /var/www/html/.well-known/acme-challenge
# 首次仅启用 80 端口，避免在申请证书前引用不存在的证书
sed '/^}/q' deploy/mar.conf | sed "s/mar.example.com/$DOMAIN/g" | sudo tee /etc/nginx/sites-available/mar >/dev/null
sudo ln -s /etc/nginx/sites-available/mar /etc/nginx/sites-enabled/mar
sudo nginx -t && sudo systemctl reload nginx
sudo certbot certonly --webroot -w /var/www/html -d "$DOMAIN"
```

### 6. 启用 HTTPS 和接口限流

将域名改成自己的。模板假设证书目录名与域名一致。旧站先备份原配置，核对证书路径和其他自定义配置。软链接只需创建一次。

```bash
DOMAIN=mar.example.com
cd /opt/mar
sed "s/mar.example.com/$DOMAIN/g" deploy/mar.conf | sudo tee /etc/nginx/sites-available/mar >/dev/null
sudo nginx -t && sudo systemctl reload nginx
curl -fsS "https://$DOMAIN/api/config"
sudo certbot renew --dry-run
```

使用 webroot 续期时，配置续期成功后自动重载 Nginx。

```bash
printf '%s\n' '#!/bin/sh' 'systemctl reload nginx' | sudo tee /etc/letsencrypt/renewal-hooks/deploy/mar-reload.sh >/dev/null
sudo chmod 755 /etc/letsencrypt/renewal-hooks/deploy/mar-reload.sh
```

访客直接打开网页即可使用。请保持后端只监听回环地址。Nginx 对教学和蒙版共限制 8 个在途请求，按 IP 分别限速为每分钟 6 次和 3 次，允许额外突发 3 次和 1 次。超限返回 429。

- 蒙版仅运行一个推理，最多另等 2 个请求，等待超过 12 秒返回 429。请求体固定 768 KiB，后端读取限时 10 秒。浏览器最多等 80 秒，取消请求不会强制终止已经开始的 CPU 计算。
- 教学同时接收 2 个请求，全站每分钟最多 12 次，滚动 24 小时最多 120 次。计数在进程内，重启清零。进入 dispatch 的失败请求也可能计数。每次请求最多尝试 3 个模型，实际调用费用以平台为准。
- 保持单 worker。systemd 模板将服务内存软阈值设为 768 MiB，硬上限为 1 GiB。超过硬上限可能触发进程重启。用 `systemctl status mar` 查看实际占用。

### 更新与排错

```bash
cd /opt/mar
git pull --ff-only
.venv/bin/python -m pip install -r requirements.txt
test -f models/segformer-b0/model_quantized.onnx || .venv/bin/python download_mask_model.py
sudo -u mar test -r /opt/mar/models/segformer-b0/model_quantized.onnx && echo 'Model readable'
sudo install -m 644 deploy/mar.service /etc/systemd/system/mar.service
sudo systemctl daemon-reload
sudo systemctl restart mar
sudo journalctl -u mar -n 30 --no-pager
```

若模板有变化，重新安装对应配置并重载。修改密钥也需重启服务。

| 现象 | 优先检查 |
| --- | --- |
| 页面显示本地演示 | HTTPS、配置接口、服务用户读取密钥的权限。配置成功后重新打开首页 |
| 首页就报 502 | 检查 systemd 日志和本机 8000 端口，核对代理地址 |
| 只有教学接口失败 | 浏览器网络面板查看 `/api/teach` 返回的状态和错误类别。上游 401 检查密钥，429 等待后再试，格式错误时保留当前调整重试 |
| 413 或 504 | 核对代理请求体上限与超时，多层代理均需检查 |
| 智能选区不可用 | 检查 HTTPS 和 /api/config 中的 mask 字段。true 仅表示模型文件存在。检查服务用户读权限和日志，429 稍后重试。app.py 预览仅支持手绘等手动工具 |

## 课程项目

### 技术栈与项目结构

| 文件 | 职责 |
| --- | --- |
| `index.html`、`style.css`、`hero.webp`、`directions.webp` | 原生 HTML、CSS 和摄影素材 |
| `editor.js`、`scene.js` | 场景选择、编辑状态、示例图与导出 |
| `studio.js`、`pro.js`、`repair.js` | 画布、分析、蒙版、专业工具和修复笔触 |
| `mentor.js` | 构造缩略图、维护近期上下文、显示建议与定位工具 |
| `app.py`、`server.py` | 标准库开发服务、FastAPI 生产入口，共用静态资源白名单 |
| `teacher.py`、`setup_key.py` | 模型请求、候选切换、输出校验与本地密钥配置 |
| `knowledge.py`、`knowledge_expanded.py` | 知识条目、来源索引、工具映射与 BM25 检索 |
| `test_teacher.py`、`evaluate.py` | 离线测试、检索评测、可选图片对照实验 |
| `deploy/`、`demo/` | Linux 部署模板、开发阶段实机截图 |

### 系统架构图

```mermaid
flowchart LR
    U[浏览器工作区] --> C[Canvas 调整与导出]
    U -->|512×512 RGB| N[Nginx]
    N --> A[FastAPI 单进程]
    A --> W[ONNX Runtime CPU 单并发]
    A --> R[BM25 检索与工具表]
    R --> P[组装提示词]
    P --> M[智谱视觉模型]
    M --> V[校验步骤与引用]
    V -->|教学建议| U
    W -->|标签图| U
```

### 教学流程图

```mermaid
flowchart TD
    A[添加照片] --> B[选择场景或填写需求]
    B --> C[分析缩略图与画面统计]
    C --> D[说明原因并定位工具]
    D --> E[用户亲手调整]
    E -->|追问或切换方向| F[结合对话与调节记录回答]
    F --> D
    E -->|完成阶段并提交| G[复查新缩略图]
    G -->|继续优化| D
    G -->|满意| H[导出]
    E -->|随时完成| H
```

### 实现细节

1. **多模态与提示工程**。浏览器从当前裁剪和调整结果生成缩略图，计算亮度分布、RGB 均值等。后端把图像、需求、阶段与参考资料组合成请求，要求模型按 JSON 给出解释、工具、方向和停止依据。普通追问无需再次上传图片。
2. **检索增强生成**。本版有 2,012 条知识，包括 200 条基础知识、40 类场景与 45 个主题组合的 1,800 条条件案例、12 条修复知识。中文以双字片段、英文以词检索，结合可用工具、场景过滤和 BM25 排序，最多取 5 条。18 项来源含本站说明，案例数量不等于独立文献数量。
3. **工具定位**。71 个工具映射把模型返回的标识转换为前端可识别的控件。例如 `color.vibrance` 指向自然饱和度。后端检查工具、方向和蒙版先后关系，过滤未检索到的引用。前端只引导操作，最终参数由用户决定。
4. **阶段记忆与降级**。保留最近四轮对话及有限的阶段摘要，换图后清空。模型按 `glm-4.6v-flash`、`glm-4.1v-thinking-flash`、`glm-4v-flash` 顺序尝试，部分超时、拥堵和格式异常会切换，鉴权失败直接停止。三者共享同一平台，不能保证每次可用。
5. **本地修复**。自动修复按目标边界颜色匹配附近纹理并羽化复制，手动仿制允许指定取样点。复杂纹理可能产生重复，无法恢复被遮挡的真实内容。

### 评测与复现

```bash
python -m unittest test_teacher
python evaluate.py
```

本版 Windows / Python 3.12 离线实测通过 10 个测试。12 条自编检索问题中，12 条在前五条结果里命中至少一个预期工具（Hit@5 = 12/12）。这个结果衡量小样本工具检索，不能推算看图准确率、成片质量或真实用户满意度。

| 建议演示输入 | 人工检查点 |
| --- | --- |
| 天空过亮的人像 | 能否提示保护人物，正确定位蒙版并说明如何修边 |
| 白盘偏黄的美食图 | 能否指出中性参照物，解释色温调整和停止条件 |
| 地平线倾斜的风景图 | 能否引导校正，导出后是否符合裁剪范围 |

可选对照实验需按 `test_teacher.py` 中 CASES 的顺序准备获授权、无 EXIF 的 JPEG 缩略图，命名为 `evaluation-private/01.jpg` 至 `12.jpg`，每张最多 900,000 字节。运行 `python evaluate.py --send-test-jpegs evaluation-private` 会把每张存在的图片分别用于关闭和开启检索的两次云端评测，可能消耗额度。比较 valid 和 matched，并人工记录 unsupported。未提供真实图片对照结果时不要将离线命中率替代它。

### 不足、改进与资料

当前知识由 AI 辅助整理，尚未逐条经过专业摄影师审校。模型可能误判主体、给出不适合画面的建议。下一步可用独立照片集做盲评，记录新手能否找到控件、是否理解停止条件，以及完成一次调整所需时间。

参考 [Adobe 色调与色彩](https://helpx.adobe.com/lightroom-classic/help/image-tone-color.html)、[局部蒙版](https://helpx.adobe.com/lightroom-classic/help/masking.html)、[修复画笔](https://helpx.adobe.com/lightroom/desktop/using/heal-tool.html)、[智谱模型说明](https://docs.bigmodel.cn/cn/guide/models/free/glm-4.6v-flash)。详细出处见代码中的 SOURCES 和 EXTRA_SOURCES。项目使用 AI 辅助界面设计、代码编写、知识整理、测试及文档撰写。

### Task 7 提交清单

- [ ] 代码仓库附 README、requirements.txt、演示截图。用干净环境安装并运行，至少记录三类输入的实际表现。
- [ ] **单独撰写至少 2,000 字技术报告**。建议背景 300 字、技术方案 500 字、实现细节 600 字、效果评估 300 字、反思总结 300 字。将上方架构图或流程图渲染后插入报告，附参考文献、图片与数据出处、AI 辅助范围。
- [ ] **录制不超过 5 分钟的视频**。用 30 秒介绍问题，3 分钟演示实际修图，1 分钟解释检索和工具定位，30 秒总结。
- [ ] 课程网站选择 Task 7。代码、README 和报告建议打包 ZIP，最大 150 MB。另按课程页面要求提交视频，保留提交记录号。排除密钥、虚拟环境、缓存和私有照片。
- [ ] 可选加分材料包括公网演示地址、至少 10 位真实用户的反馈、技术博客与开源贡献。公开仓库前确认代码与配图授权，选择合适的许可证。


### 连续复查与智能蒙版容错

- 每次复查向导师提供当前缩略图、前几次实际滑杆快照及画面统计。后端从最近两次照片复查的实际参数变化计算重复工具，而不是把推荐步骤当成用户已调整；重复推荐须给出具体区域、未解决问题、可观察依据。明显硬性数值门槛、完美蒙版边缘要求等不合规建议会被取消，用户仍可编辑、复查或导出。语义检查是保护措施，并不等于能独立判断模型描述的视觉真实性。
- 智能蒙版创建后，当前图层可用独立的「智能蒙版羽化」滑杆平滑已有分割图的边缘，保留原始 alpha；普通画笔羽化仅影响下一次笔触。羽化支持撤销、重做，并应用于预览与导出；不保证精细抠图。
