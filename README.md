# MAR · 光影修图室

**Master the Art of Retouching**

## 一句话简介

基于多模态大模型与 RAG 的交互式 AI 修图导师。

[在线体验 MAR](https://mallory.com.cn/mar/) · [快速开始](#快速开始) · [实现细节](#实现细节) · [测试与评估](#测试与评估)

![MAR 线上网站真实首页截图](demo/live/01-home.webp)

*正式网站首页 · 2026-12-31 实际截图*

## 功能演示

MAR 面向缺少摄影后期经验的初学者。与自动一键修图不同，MAR 让 AI 解释为什么需要调整、应该使用什么工具、往哪个方向调整，以及什么时候可以停止。用户亲手控制每个参数，保留自己的审美选择。

### 线上实机截图

以下为 **2026-12-31 在 [正式运行网站](https://mallory.com.cn/mar/) 实际操作后截取的 24 张界面图**，并附一张实际导出的成片。截图均保存在仓库 `demo/live/`，可点击查看原尺寸；并非界面设计稿或模拟 AI 回复。测试图片使用公开的 [astronaut](https://scikit-image.org/docs/stable/api/skimage.data.html#skimage.data.astronaut) 和 [rocket](https://scikit-image.org/docs/stable/api/skimage.data.html#skimage.data.rocket) 示例；人像轻微调暗并添加了一个测试污点，专门用于验证提亮和修复画笔。

#### 1. 导入照片、AI 教学与 RAG

| 修图方向与自定义需求 | AI 指导模式及工具定位 |
| --- | --- |
| [![修图方向选择](demo/live/02-goal.webp)](demo/live/02-goal.webp) | [![真实 AI 指导与多步操作](demo/live/03-ai-guidance.webp)](demo/live/03-ai-guidance.webp) |
| **完整分步建议与 RAG 来源引用** | **连续复查：实际亮度及剪切变化** |
| [![完整步骤及检索知识来源](demo/live/18-ai-rag.webp)](demo/live/18-ai-rag.webp) | [![真实 AI 复查响应](demo/live/05-ai-review.webp)](demo/live/05-ai-review.webp) |

#### 2. 光线调整与图像分析

| 原图 / 调整后对比 | RGB 直方图及统计 |
| --- | --- |
| [![光线调整前后对比](demo/live/04-light-comparison.webp)](demo/live/04-light-comparison.webp) | [![RGB 直方图、亮度与剪切统计](demo/live/19-histogram.webp)](demo/live/19-histogram.webp) |
| **亮度波形** | **色度矢量图** |
| [![亮度波形分析](demo/live/20-waveform.webp)](demo/live/20-waveform.webp) | [![色度矢量分析](demo/live/21-vectorscope.webp)](demo/live/21-vectorscope.webp) |

<details>
<summary><b>展开查看更多专业编辑工具截图（7 张）</b></summary>

| 白平衡 | 色彩 |
| --- | --- |
| [![白平衡和色温](demo/live/06-white-balance.webp)](demo/live/06-white-balance.webp) | [![色彩与自然饱和度](demo/live/07-color.webp)](demo/live/07-color.webp) |
| **RGB 通道** | **曲线** |
| [![RGB 通道调整](demo/live/08-rgb.webp)](demo/live/08-rgb.webp) | [![主曲线与通道曲线工具](demo/live/09-curves.webp)](demo/live/09-curves.webp) |
| **HSL 分色** | **细节** |
| [![HSL 分色调整](demo/live/10-hsl.webp)](demo/live/10-hsl.webp) | [![细节调整](demo/live/11-details.webp)](demo/live/11-details.webp) |
| **色轮** | |
| [![色轮与阴影、中间调和高光](demo/live/12-color-wheel.webp)](demo/live/12-color-wheel.webp) | |

</details>

#### 3. 智能蒙版与局部调整

| 人物自动选区 | 智能蒙版羽化、强度与局部提亮 |
| --- | --- |
| [![人物服务器分割及红色选区](demo/live/13-person-mask.webp)](demo/live/13-person-mask.webp) | [![羽化 75%、强度 65% 后的局部效果](demo/live/14-mask-feather.webp)](demo/live/14-mask-feather.webp) |
| **天空智能选区** | **主体智能选区** |
| [![真实天空分割](demo/live/22-sky-mask.webp)](demo/live/22-sky-mask.webp) | [![真实主体粗略选区](demo/live/23-subject-mask.webp)](demo/live/23-subject-mask.webp) |
| **独立手绘蒙版** | |
| [![新增图层、手动画笔选区](demo/live/24-manual-mask.webp)](demo/live/24-manual-mask.webp) | |

红色为选区显示，不会进入导出文件。主体估算可能存在漏选或误选，截图保留实际分割结果，用户可用画笔、擦除与羽化修正。

#### 4. 修复、裁剪与导出

| 修复画笔（已完成 1 笔测试污点修复） | 4:5 裁剪与输出尺寸 |
| --- | --- |
| [![修复测试污点后的实际画面](demo/live/15-repair.webp)](demo/live/15-repair.webp) | [![裁剪框与 356×445 输出预览](demo/live/16-crop.webp)](demo/live/16-crop.webp) |
| **导出设置** | **实际下载的 JPEG 成片（356×445）** |
| [![格式、尺寸、质量及下载](demo/live/17-export.webp)](demo/live/17-export.webp) | [![真实网站导出的图片](demo/live/edited.jpg)](demo/live/edited.jpg) |

本次截图操作包含 3 次真实教学调用、2 次真实蒙版推理，均返回 HTTP 200；实际完成了一笔修复和 4:5 裁剪，并成功下载 JPEG。浏览器未出现 JavaScript 运行异常。这组截图用于展示功能，不属于独立的大规模效果评测。

### 使用流程

1. **导入照片**：支持 JPG、PNG、WebP，选择人像、风景、美食等场景，或直接描述修图目标。
2. **AI 分析**：结合照片缩略图、画面统计和摄影知识，生成有顺序的操作建议。
3. **手动调整**：选择工具、调整滑杆，利用直方图、实时预览和前后对比判断效果。
4. **连续复查**：AI 结合本次及前几轮的参数变化与画面统计，指出改善与剩余问题，给出下一阶段建议。
5. **自由结束**：用户可以随时退出指导模式、继续询问、复查或导出，无须完成所有建议。

| 功能 | 说明 |
| --- | --- |
| AI 修图教学 | 指导模式默认开启；工具定位、调整方向、具体观察依据、完整多步骤建议 |
| 连续对话与复查 | 结合近期对话、阶段、实际参数及画面统计；避免无依据地反复推荐同一工具 |
| 专业编辑 | 曝光、对比度、高光、阴影、白平衡、HSL、RGB、曲线、色轮、细节等 |
| 裁剪与构图 | 自由裁剪、常用宽高比、旋转、网格、画布缩放和平移 |
| 局部蒙版 | 人物、天空、主体智能选区；手动画笔、擦除及渐变；最多 12 个独立蒙版 |
| 蒙版容错 | 独立调节智能蒙版羽化与蒙版强度；粗略选区可继续，可手动修边 |
| 修复工具 | 自动邻域纹理修复、手动仿制（Alt / Option 取样），用于小污点和瑕疵 |
| 效果检查与导出 | RGB 直方图、波形、色度矢量、通道剪切、撤销重做、原图对比，导出 JPEG / PNG |

单张照片上限为 30 MB、4,000 万像素。可保留裁剪后的原始分辨率或缩小导出。透明区域按白底处理，导出不附带 EXIF、网格或选区标记。

## 技术栈

| 层级 | 技术 |
| --- | --- |
| 多模态 LLM | 智谱 `glm-4.6v-flash`、`glm-4.1v-thinking-flash`、`glm-4v-flash`，按顺序尝试 |
| 后端框架 | Python、FastAPI、Uvicorn；本地预览使用 Python 标准库 HTTP Server |
| RAG | 自实现 BM25 中文/英文检索、场景与工具过滤、来源索引；不依赖 LangChain 或外部向量数据库 |
| 前端界面 | 原生 HTML、CSS、JavaScript、Canvas API；不依赖 Gradio 或 Streamlit |
| 图像分割 | SegFormer-B0（ADE20K）量化 ONNX 模型、ONNX Runtime CPU、NumPy |
| 部署 | Linux、Nginx、HTTPS、systemd；支持 Conda 或 venv 环境 |
| 测试 | Python unittest、JavaScript 语法检查、Chromium 浏览器交互测试 |

### 课程五项技术应用情况

| 课程技术 | 是否使用 | MAR 中的具体实现 |
| --- | --- | --- |
| 提示工程 | ✅ 核心技术 | 设计修图导师角色、阶段目标、视觉统计、输出 JSON 约束、停止依据及异常建议校验 |
| RAG | ✅ 核心技术 | 从项目摄影知识库中检索相关知识与工具说明，提供来源并增强模型回答 |
| 微调 | ❌ 未使用 | 直接调用预训练智谱模型；没有训练或修改 LLM 权重 |
| Agent | △ 部分体现 | AI 自主选择下一阶段工具与方向，后端校验工具标识，前端定位工具，实际编辑由用户完成；不是自主执行修图任务的完整 Agent |
| 多模态 | ✅ 核心技术 | 将照片、用户文字需求、视觉统计和操作历史结合，使用视觉语言模型分析当前画面 |

**课程项目以提示工程、RAG、多模态三项技术为核心**，满足至少使用两项技术解决真实问题的要求，同时实现了 Agent 式的工具路由和交互引导。

## 快速开始

### 1. 准备环境

推荐 Python 3.12（支持 3.10+）。在项目根目录运行：

```bash
git clone https://github.com/ForMallory/MAR.git
cd MAR

# 若使用 Conda
conda create -n mar python=3.12 -y
conda activate mar

python -m pip install -r requirements.txt
```

私有仓库需要已授权的 GitHub 访问方式。已有合适的 Python 环境可跳过创建环境。仅使用本地预览时，`app.py` 不依赖第三方包。

### 2. 配置智谱 API 密钥（可选）

在[智谱开放平台](https://bigmodel.cn/usercenter/proj-mgmt/apikeys)申请 API Key，然后运行：

```bash
python setup_key.py
```

按提示输入密钥（不回显），脚本将其写入本地配置文件。也可以在启动进程前设置 `ZHIPU_API_KEY` 环境变量，环境变量优先于文件。密钥不得提交到 GitHub 或放入前端代码。更换密钥后需重启后端。

没有密钥仍可体验浏览器修图和本地规则提示，但无法调用真实智谱导师。模型价格与额度以[智谱官方定价](https://docs.bigmodel.cn/cn/guide/start/pricing)为准。

### 3. 本地运行

```bash
python app.py
```

打开 [http://127.0.0.1:8000](http://127.0.0.1:8000)，选择示例照片或上传自己的照片。配置成功时 `/api/config` 中 `cloud` 为 `true`；还需实际提交照片确认模型响应。该入口不下载分割模型，只提供手动蒙版和其他本地编辑工具。

### 4. Linux 生产部署（智能蒙版）

生产入口为 `server.py`，适合云服务器部署。模型仅在服务器下载一次，访问者浏览器无需安装模型或下载权重。不要求 GPU。

```bash
# 在 Linux 服务器的项目目录及已激活 Python 环境中执行
python -m pip install -r requirements.txt
python download_mask_model.py
python -m unittest test_teacher test_review
python -B -m uvicorn server:app --host 127.0.0.1 --port 8000 --workers 1
```

下载脚本从 Hugging Face 获取约 4.42 MB 量化 ONNX 权重，校验 SHA-256 后保存至 `models/segformer-b0/model_quantized.onnx`。权重不进入 Git 仓库；服务器须可读模型并能访问智谱 API。若下载源不通，须使用相同权重且校验哈希，不能直接替换为其他模型。公开部署时核对[上游模型许可](https://huggingface.co/nvidia/segformer-b0-finetuned-ade-512-512)。

进行长期部署时：

- 使用 [deploy/mar.service](deploy/mar.service) 作为 systemd 模板。按实际用户、项目目录及 Python 路径配置，使用专用非 root 用户运行；保障服务可以读取模型与密钥配置。模板默认 `/opt/mar/.venv`，Conda 部署要对应修改 `WorkingDirectory` 与 `ExecStart`，不要直接覆盖已有生效配置。
- 使用 [deploy/mar.conf](deploy/mar.conf) 配置 Nginx 反向代理、HTTPS 和接口限流。将示例域名及证书路径换成自己的。已有宝塔/Nginx 站点应修改原站点配置，而非启动第二套 Nginx。仅开放必要的 80/443 及管理通道，后端 8000 端口保持本机监听。
- 上线在子路径（例如 `/mar/`）时，需反代静态资源至后端根路径；前端 API 使用根路径 `/api/config`、`/api/teach`、`/api/mask`，这些接口也须正确反代，并保留接口限流。访问 `/mar` 时应重定向到尾部带斜杠的路径。

完成服务与代理配置后：

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now mar
sudo systemctl status mar --no-pager
sudo nginx -t && sudo systemctl reload nginx
curl -fsS http://127.0.0.1:8000/api/config
```

预期完整配置输出 `{"cloud":true,"mask":true}`，这只说明密钥与模型文件存在；实际教学请求及蒙版推理需要另外验收。

### 5. 更新已经上线的版本

```bash
# 在服务器当前 MAR 仓库目录及既有 Python 环境中执行
git status
git pull --ff-only
python -m unittest test_teacher test_review
sudo systemctl restart mar
sudo systemctl status mar --no-pager
sudo journalctl -u mar -n 30 --no-pager
```

若工作树有未提交修改，请先确认和保留服务器专用配置，不要强制覆盖。只有依赖变化时才重新安装依赖，模型文件已正确安装时不用重复下载；仅修改 README 不需要重启网站。新打开网页会请求当前版本，已打开的旧页面可以刷新以确保加载新脚本。

### 6. 常见问题

| 现象 | 检查与处理 |
| --- | --- |
| 显示本地演示 | 检查 HTTPS、`/api/config` 与服务密钥配置，重新打开页面 |
| AI 返回 502 / 云端暂不可用 | 查看浏览器网络面板及 systemd 日志；模型偶尔不可用，保留当前调整稍后复查 |
| 429 / 服务繁忙 | 达到应用或代理限流，等一会儿重试，不连续提交 |
| 413 / 504 | 检查代理请求体大小、超时及服务状态 |
| 蒙版不可用 | 确认生产入口、HTTPS、模型文件及读取权限；失败时可以手工划选 |

## 项目结构

```text
MAR/
├── README.md                # 项目说明
├── requirements.txt         # 生产环境 Python 依赖
├── app.py                   # 本地预览入口
├── server.py                # FastAPI 生产入口
├── teacher.py               # 模型调用、阶段记忆处理与建议校验
├── setup_key.py             # 本地密钥配置工具
├── knowledge.py             # 工具映射、基础知识、BM25 检索
├── knowledge_expanded.py    # 扩展摄影知识与场景案例
├── download_mask_model.py   # 下载并校验蒙版模型
├── mask_inference.py        # CPU 图像分割推理
├── index.html               # 页面及编辑器布局
├── style.css                # 界面样式
├── editor.js                # 编辑状态、调色、撤销重做及导出
├── scene.js                 # 场景、示例图及本地教学
├── studio.js                # 专业工作区交互、蒙版与辅助分析
├── pro.js                   # 专业编辑工具、蒙版图层及裁剪
├── repair.js                # 本地修复及仿制画笔
├── mentor.js                # AI 交互、复查与工具引导
├── test_teacher.py          # 基础功能及检索单元测试
├── test_review.py           # 连续复查与蒙版容错回归测试
├── evaluate.py              # 离线检索及可选 RAG 对照评估
├── hero.webp / directions.webp  # 应用视觉素材
├── deploy/                  # systemd、Nginx 部署配置模板
└── demo/                    # 演示截图及实际导出示例
    └── live/                # 正式网站 24 张运行截图与导出 JPEG
```

运行后按需生成 `.env` 和 `models/`，这类本地配置及模型权重应排除在 Git 仓库之外，不属于提交材料。

## 实现细节

### 系统架构

```mermaid
flowchart LR
    U[用户与照片] --> UI[浏览器工作区]
    UI --> C[Canvas 本地编辑 / 导出]
    UI -->|缩略图、需求、统计、历史| A[FastAPI 教学接口]
    A --> R[BM25 知识检索与工具表]
    R --> P[提示词组装]
    P --> M[智谱多模态模型]
    M --> V[结构与教学建议校验]
    V -->|分步建议与来源| UI
    UI -->|用户确认后发送 512×512 RGB| S[FastAPI 蒙版接口]
    S --> W[SegFormer ONNX CPU 推理]
    W -->|分割标签| UI
```

### 核心技术 1：提示工程

将用户需求、场景、当前照片、参数、统计和阶段记忆组合成结构化提示，要求模型返回 JSON 格式的阶段名称、说明、工具标识、方向、操作依据和参考知识。后端校验工具是否存在、方向是否允许、局部工具顺序和引用是否合法。

连续复查通过最近两次实际调整快照检测重复工具：如果仍推荐同一工具，需要给出具体区域、未解决问题和可观察证据。对于明显缺少依据的重复建议、强行要求滑杆精确达标或完美蒙版的建议，后端取消不合规计划，用户仍可继续编辑、复查或导出。该保护规则是启发式校验，不代表独立视觉真实性判断。

### 核心技术 2：RAG 检索增强生成

本版知识库共 **2,012 条**，由 200 条基础知识、40 类场景 × 45 个主题构造的 1,800 条条件案例，以及 12 条修复知识构成。

- 知识内容覆盖曝光、直方图、调色、局部蒙版、构图、裁剪、修复等。
- 中文以双字片段、英文以词进行检索，结合场景和可用工具筛选，再用 BM25 排序。
- 每次最多检索 5 条，提供对应知识来源；模型引用必须来自本次检索结果。
- 18 项来源包括外部参考与本站说明；知识条目为 AI 辅助整理的教学案例，并非 2,012 篇独立论文。

### 核心技术 3：多模态视觉分析

浏览器将当前实际裁剪及编辑结果编码为最长边不超过 1024 像素的 JPEG 缩略图，并统计平均亮度、RGB 均值、直方图、亮端与暗端通道剪切等。后端结合视觉输入和文字需求进行分析。分割后在支持的情况下提供区域平均亮度，以辅助局部复查。

每次照片复查保留有限阶段摘要和实际参数变化，普通文字聊天不重新发送图片。新照片、新会话或刷新页面时清空旧对话及阶段记忆，不跨会话混用聊天记录；RAG 摄影知识与聊天历史相互独立。

### 工具路由与蒙版

模型输出工具 ID，由 71 个工具映射定位前端控件。例如 `light.exposure` 指向曝光滑杆，`mask.person` 指向人物智能蒙版。AI 只负责建议工具和操作方向，不自动修改参数。

蒙版采用服务器端 SegFormer-B0 CPU 推理。用户确认后发送 512×512 RGB 像素，服务端返回标签图，浏览器完成局部处理。支持独立智能蒙版羽化：对已有选区边缘进行平滑，保留原始 alpha，支持撤销、重做，并应用于预览和导出。普通画笔羽化仅影响新笔触。

```mermaid
flowchart TD
    A[添加照片并选择意图] --> B[AI 观察画面与检索知识]
    B --> C[生成分步操作建议]
    C --> D[用户手动调整]
    D -->|提交当前效果| E[比较前后参数与统计]
    E -->|有具体问题| C
    E -->|效果达标| F[结束或导出]
    D -->|用户满意| F
```

### 数据与隐私

原始照片保留在浏览器中，编辑、裁剪、修复与导出在本地 Canvas 完成。云端分析与复查会上传重新编码的缩略图和必要上下文；智能选区需用户确认后上传缩小像素，不上传原始文件及 EXIF。项目后端不主动保存照片或聊天，第三方按其服务条款处理请求。应用没有注册登录或云端草稿保存功能；仅使用本人拥有或获授权的照片。

### 资源控制

生产模板面向低配置 CPU 云服务器（例如 2 核 2 GB），单 Uvicorn worker。蒙版单并发，最多另等 2 个请求；教学同时接收 2 个请求，应用层每分钟最多 12 次、滚动 24 小时最多 120 次。计数在进程内，重启清零，并非模型费用上限。Nginx 模板还提供按 IP 限流。服务模板设置 768 MiB 内存软阈值和 1 GiB 硬上限，实际性能取决于服务环境。

## 测试与评估

### 离线验证

```bash
python -m unittest test_teacher test_review
python evaluate.py
```

截至 2026-12-31，隔离 Linux 环境完成 19 个 Python 单元测试（含 9 个新增连续复查测试）、JavaScript 语法检查及三套 Chromium 回归场景。隔离测试使用模拟模型响应，不代表真实智谱的看图准确率。

自编 12 条检索问题在前五项中均命中至少一个预期工具（Hit@5 = 12/12）。这是小样本工具检索结果，不是模型分类准确率或修图质量评分。

### 线上功能验收

2026-12-31 对已部署版本进行云端 Chromium 测试，使用公开的 NASA 宇航员示例照片（scikit-image astronaut 数据，测试中轻微调暗），调用真实智谱 API 和服务器分割模型。测试的是同一张照片的不同操作场景，并非独立大规模评估。

| 场景 | 实测结果 |
| --- | --- |
| 两轮重复调整曝光、对比度 | 平均亮度 76→81→88（0–255），AI 指出暗部问题、切换阴影建议，随后判断可以结束 |
| 多步骤显示 | 三步明暗建议与两步人物蒙版建议均完整显示 |
| 停止条件 | AI 明确说明不必满足固定滑杆数值，观感自然即可停止 |
| 智能蒙版 | 真实服务器推理 HTTP 200；人物选区可继续到局部调整 |
| 智能蒙版羽化 | 羽化从 0→75 时，部分透明像素由 8,816→85,666，原始 alpha 不变 |
| 图片导出 | 512×512 JPEG 成功下载 |
| 稳定性 | 7 次真实教学请求 6 次成功，1 次 HTTP 502 后同上下文重试成功；无 JavaScript 运行异常 |

以上为一次上线回归验收，未进行用户满意度、并发负载与大规模照片质量评测。测试也发现模型偶尔误识别场景（例如将室内背景描述为天空）。

### 可选的 RAG 对照实验

参照 `test_teacher.py` 中 CASES 的顺序准备获授权、去除 EXIF 的 JPEG 测试缩略图，命名为 `evaluation-private/01.jpg` 至 `12.jpg`，每张不超过 900,000 字节。运行：

```bash
python evaluate.py --send-test-jpegs evaluation-private
```

脚本对每张存在的图片分别关闭和开启 RAG 进行真实调用，可能消耗 API 额度。可比较结构有效性、预期工具命中情况，并人工记录不受画面支持的建议。当前尚无完整真实图片对照实验结果，不以离线命中率替代真实视觉效果。

## 不足与改进

### 当前限制

- 视觉大模型存在误判、泛化不足及偶发服务异常，建议需要用户判断，不能当成客观成片质量评分。
- 智能分割为通用语义粗选区，复杂发丝和透明物体可能不精确，需羽化、减弱强度或手工修边。
- 修复工具为本地邻域纹理处理与仿制，不能恢复真实被遮挡的内容，也不是生成式图像修复。
- 摄影知识由 AI 辅助整理，尚未逐条经过专业摄影师审校，真实用户效果和 RAG 增益仍需评估。
- 后端部署在低资源环境，限制并发，未执行大规模压力测试。

### 未来计划

- 构建独立人像、风景和静物测试集，评估建议准确性、完成时间与新手理解程度。
- 完善视觉证据核对和异常回复重试，减少无依据的场景判断。
- 比较开启、关闭 RAG 时的真实模型建议质量，完善摄影知识评估。
- 改善局部分区效果检查和蒙版边缘修整，提升编辑连续性。

### 参考资料

- [Adobe Lightroom Classic：图像色调与色彩](https://helpx.adobe.com/lightroom-classic/help/image-tone-color.html)
- [Adobe Lightroom Classic：局部蒙版](https://helpx.adobe.com/lightroom-classic/help/masking.html)
- [Adobe Lightroom：修复画笔](https://helpx.adobe.com/lightroom/desktop/using/heal-tool.html)
- [智谱 GLM-4.6V-Flash 模型说明](https://docs.bigmodel.cn/cn/guide/models/free/glm-4.6v-flash)
- [SegFormer-B0 ADE20K 模型](https://huggingface.co/nvidia/segformer-b0-finetuned-ade-512-512) · [Xenova ONNX 转换版本](https://huggingface.co/Xenova/segformer-b0-finetuned-ade-512-512)
- [scikit-image astronaut 示例数据](https://scikit-image.org/docs/stable/api/skimage.data.html#skimage.data.astronaut)

详细知识来源见代码中的 SOURCES 和 EXTRA_SOURCES。项目使用 AI 辅助界面设计、编码、知识整理、测试及文档撰写。
