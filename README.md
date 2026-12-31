# MAR

**Master the Art of Retouching**

## 一句话简介

基于多模态大模型与 RAG 的交互式 AI 修图导师。

[在线体验 MAR](https://mallory.com.cn/mar/) · [快速开始](#快速开始) · [实现细节](#实现细节) · [测试与评估](#测试与评估) · [服务器部署](docs/DEPLOYMENT.md)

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

上传照片 → 选择场景或输入需求 → AI 分析并定位工具 → 用户手动调整 → 对比与复查 → 导出。指导模式默认开启，也可随时关闭；退出指导后仍可使用 AI 对话和复查功能。

支持 JPG、PNG、WebP（单张不超过 30 MB、4,000 万像素），导出 JPEG 或 PNG，可保留裁剪后的原始分辨率。

## 技术栈

| 模块 | 技术 |
| --- | --- |
| LLM | 智谱 `glm-4.6v-flash`、`glm-4.1v-thinking-flash`、`glm-4v-flash`（依次尝试） |
| 后端框架 | Python、FastAPI、Uvicorn |
| 用户界面 | 原生 HTML、CSS、JavaScript、Canvas API |
| 知识检索 | 自研 BM25 检索、摄影知识库、工具及来源索引 |
| 图像分割 | SegFormer-B0（ADE20K）、ONNX Runtime CPU、NumPy |
| 部署与测试 | Linux、Nginx、HTTPS、systemd；unittest、Chromium |

### 课程技术应用

| 技术 | 使用情况 | 应用方式 |
| --- | --- | --- |
| 提示工程 | ✅ 核心 | 结构化导师角色、图像与操作上下文、JSON 输出、停止条件 |
| RAG | ✅ 核心 | 从 2,012 条摄影知识中检索相关内容与来源 |
| 多模态 | ✅ 核心 | 结合照片缩略图、文字需求、图像统计和调整历史 |
| Agent | △ 部分 | AI 选择工具和操作顺序，前端定位控件；实际修改由用户完成 |
| 微调 | — 未使用 | 直接调用预训练视觉语言模型，未训练或修改模型权重 |

MAR 以**提示工程、RAG、多模态**为核心，并实现受约束的 Agent 式工具路由，不是自主执行修图的 Agent。

## 快速开始

推荐 Python 3.12（支持 3.10+）。在终端执行以下命令：

**1. 克隆仓库、安装依赖**

```bash
git clone https://github.com/ForMallory/MAR.git
cd MAR
conda create -n mar python=3.12 -y
conda activate mar
python -m pip install -r requirements.txt
```

已有适合的 Python 环境可跳过创建 Conda 环境。

**2. 配置 API 密钥**

从[智谱开放平台](https://bigmodel.cn/usercenter/proj-mgmt/apikeys)获取 API Key，然后运行：

```bash
python setup_key.py
```

按提示输入密钥（不回显），不要将密钥上传 GitHub。也可设置环境变量 `ZHIPU_API_KEY`。没有密钥可进行本地编辑、使用本地规则建议，但无法调用智谱 AI。

**3. 启动程序**

```bash
python app.py
```

**4. 打开浏览器**

访问 [http://127.0.0.1:8000](http://127.0.0.1:8000)，上传照片或使用内置示例。

本地预览入口无需下载模型，支持手动蒙版等编辑工具。智能蒙版依赖 Linux 生产入口 `server.py` 与服务端分割模型。完整部署、更新、限流及排错步骤见 **[服务器部署指南](docs/DEPLOYMENT.md)**。

## 项目结构

```text
MAR/
├── README.md                # 项目说明
├── requirements.txt         # Python 依赖
├── app.py                   # 本地预览入口
├── server.py                # FastAPI 生产入口
├── teacher.py               # 智谱调用、复查与建议校验
├── setup_key.py             # 密钥配置
├── knowledge.py             # 工具映射、基础知识、BM25 检索
├── knowledge_expanded.py    # 扩展摄影知识与场景案例
├── mask_inference.py        # CPU 智能蒙版推理
├── download_mask_model.py   # 下载及校验分割权重
├── index.html / style.css   # 页面结构与界面样式
├── editor.js / scene.js     # 编辑状态、场景与导出
├── studio.js / pro.js       # 工作区、专业工具、局部蒙版与裁剪
├── repair.js                # 修复与手动仿制画笔
├── mentor.js                # AI 对话、复查与工具定位
├── test_teacher.py          # 基础功能与检索测试
├── test_review.py           # 连续复查及蒙版容错测试
├── evaluate.py              # 检索及可选 RAG 对照评估
├── hero.webp / directions.webp  # 界面图像素材
├── deploy/                  # systemd 与 Nginx 配置模板
├── docs/DEPLOYMENT.md       # 完整部署与运维指南
└── demo/                    # 演示素材
    └── live/                # 24 张线上运行截图、实际导出 JPEG
```

本地生成的 `.env`、模型权重及缓存均不提交 GitHub。

## 实现细节

### 系统架构

```mermaid
flowchart LR
    U[用户与照片] --> UI[浏览器工作区]
    UI --> C[Canvas 本地编辑与导出]
    UI -->|缩略图、需求、统计、历史| A[FastAPI 教学接口]
    A --> R[BM25 知识检索]
    R --> P[结构化提示词]
    P --> M[智谱多模态模型]
    M --> V[建议与工具校验]
    V -->|分步建议、知识引用| UI
    UI -->|用户确认后发送 512×512 RGB| S[FastAPI 蒙版接口]
    S --> W[SegFormer ONNX CPU]
    W -->|分割标签| UI
```

系统采用浏览器编辑、服务器教学及分割的分工方式。AI 负责观察、解释和建议，用户负责实际调节。

### 1. 提示工程：结构化修图导师

将用户目标、场景、图像统计、参数、对话及阶段记忆组织进提示词，要求返回阶段名称、解释、工具 ID、调整方向及停止依据。后端校验工具、方向、局部工具顺序和引用。

连续复查根据最近两轮实际参数快照识别重复调整的工具；重复推荐需要明确具体区域、未解决的问题和可观察的依据。缺乏依据的重复建议、强制数值门槛及过于严格的蒙版要求会被取消，用户仍可编辑、复查或导出。此校验为启发式保护，不等于独立视觉真实性判断。

### 2. RAG：摄影知识检索

知识库包含 200 条基础知识、40 类场景 × 45 个主题组合的 1,800 条案例及 12 条修复知识，共 **2,012 条**。通过中文双字片段、英文词分词，结合场景与工具过滤，再进行 BM25 排序。每次最多取 5 条知识，辅助模型判断并返回可追溯的来源。

知识由 18 项资料来源（含本站说明）及 AI 辅助整理的教学案例构成，条目数量不等于独立论文数量或知识质量。

### 3. 多模态：图像分析与连续复查

浏览器通过 Canvas 生成最长边不超过 1,024 像素的当前效果 JPEG，计算平均亮度、RGB 均值、直方图和通道剪切等。AI 结合视觉输入与文字需求给出调整建议；复查可比较前后统计和参数。

同一会话保留有限的近期对话及阶段记录，新照片或刷新后清空旧上下文。普通文字问答不重新发送图片。

### 4. 工具路由、智能蒙版及操作闭环

71 个工具映射将模型输出的工具 ID 对应到前端控件，如 `light.exposure`（曝光）与 `mask.person`（人物蒙版）。用户可选择接受建议或自由调整。

SegFormer-B0 在服务器 CPU 推理，将人物、天空或估算主体的标签图返回给浏览器。智能蒙版羽化用于平滑已有选区，原始 alpha 保留；支持蒙版强度、手动画笔及擦除，结果同步用于预览和导出。

**数据与隐私：** 原图保留在浏览器内，云端分析仅发送重新编码的缩略图及必要上下文。智能分割单独征得用户确认后发送缩小像素，不发送原始文件或 EXIF。后端不主动保存照片或对话，第三方按其服务条款处理请求。仅使用有权提交的图片。

### 测试与评估

```bash
python -m unittest test_teacher test_review
python evaluate.py
```

| 验证类型 | 实际结果 |
| --- | --- |
| 离线代码回归 | 19 项 Python 单测通过、JavaScript 语法检查通过、3 套使用模拟模型响应的 Chromium 场景通过 |
| 离线知识检索 | 12 道自编问题均在前五条结果中命中至少一个预期工具（Hit@5 = 12/12） |
| 线上回归（2026-12-31） | 人像两轮曝光、对比度调整，亮度均值 76→81→88/255；AI 指出暗部问题、最终允许结束，完整多步骤及固定数值容错通过 |
| 智能蒙版 | 真实人物分割 HTTP 200；羽化 0→75，部分透明像素 8,816→85,666，原始 alpha 不变 |
| 线上稳定性 | 7 次真实教学调用 6 次成功，1 次 HTTP 502 后同上下文重试成功；512×512 JPEG 成功导出 |
| 独立截图演示 | 2 类公开照片（人像与火箭场景），3 次真实教学、2 次分割调用均成功，修复测试污点、裁剪并导出 356×445 JPEG |

线上回归与截图演示为两次不同的操作测试；检索命中率不代表成片质量或真实模型准确率。暂无大规模图像质量评测、真实用户满意度及并发压力测试结果。

可选的真实 RAG 开/关对照：按 [test_teacher.py](test_teacher.py) 的 CASES 顺序准备授权且无 EXIF 的 JPEG，命名 `evaluation-private/01.jpg` 至 `12.jpg`（每张不超过 900,000 字节），运行 `python evaluate.py --send-test-jpegs evaluation-private`。这会发送实际模型请求，可能消耗额度；当前还没有完整对照实验结果。

## 不足与改进

| 当前限制 | 未来改进方向 |
| --- | --- |
| 视觉模型偶尔误认场景或服务暂不可用 | 改善视觉证据核对、错误处理及复查稳定性 |
| 智能蒙版复杂边缘可能漏选，修复笔刷不等于生成式修复 | 完善选区修边与局部效果分析 |
| 知识库尚未逐条经过专业摄影师审校 | 完善知识来源与 RAG 开/关对照实验 |
| 当前测试规模较小、并发性能未系统评估 | 增加独立人像、风景、美食测试与真实用户反馈、性能评测 |

### 参考资料

- [Adobe Lightroom Classic：图像色调与色彩](https://helpx.adobe.com/lightroom-classic/help/image-tone-color.html)、[局部蒙版](https://helpx.adobe.com/lightroom-classic/help/masking.html)、[修复画笔](https://helpx.adobe.com/lightroom/desktop/using/heal-tool.html)
- [智谱 GLM-4.6V-Flash 模型说明](https://docs.bigmodel.cn/cn/guide/models/free/glm-4.6v-flash)
- [SegFormer-B0 ADE20K 模型](https://huggingface.co/nvidia/segformer-b0-finetuned-ade-512-512) · [Xenova ONNX 转换版本](https://huggingface.co/Xenova/segformer-b0-finetuned-ade-512-512)
- [scikit-image 示例数据与说明](https://scikit-image.org/docs/stable/api/skimage.data.html)

详细知识来源见代码中的 SOURCES 与 EXTRA_SOURCES。界面设计、代码、知识整理、测试及文档均有 AI 辅助；实验数据与演示截图来自实际运行。

## 完整功能演示视频

**4 分 49 秒 · 真实网页操作录屏 · 中文图文标注 · 无人声**

[![点击观看 MAR 功能演示（视频实录截图）](demo/mar-demo-cover.jpg)](demo/mar-demo.mp4)

[▶ 观看完整演示（MP4）](demo/mar-demo.mp4) · [下载原视频](https://github.com/ForMallory/MAR/raw/refs/heads/main/demo/mar-demo.mp4)

演示涵盖图片上传、修图目标、AI 指导与连续复查、RAG 知识引用、光线与色彩工具、智能蒙版及羽化、修复画笔、撤销与重做、裁剪和导出。通过中文说明框与指向箭头标注各个操作位置，部分模型等待过程已加速并明确标注。

https://github.com/user-attachments/assets/08e77762-4ba4-427a-afef-b1cb60c11fad

