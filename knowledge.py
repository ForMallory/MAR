"""MAR 的可检索知识。条目引用原理来源，工具行为以本站实现为准。"""
import math
import re
from collections import Counter

SOURCES = {
    'tone': ('Adobe · 图像色调与色彩', 'https://helpx.adobe.com/lightroom-classic/help/image-tone-color.html'),
    'mask': ('Adobe · 局部蒙版', 'https://helpx.adobe.com/lightroom/desktop/edit-photos/masking.html'),
    'detail': ('Adobe · 修饰与锐化', 'https://helpx.adobe.com/lightroom-classic/help/retouch-photos.html'),
    'book': ('Digital Photography for Graphic Communications · 第 5 章', 'https://pressbooks.library.torontomu.ca/digitalphotographyforgcm/chapter/chapter-5-image-fidelity/'),
    'rgb': ('Digital Photography for Graphic Communications · 第 8 章', 'https://pressbooks.library.torontomu.ca/digitalphotographyforgcm/chapter/chapter-8-photoshop/'),
    'mar': ('MAR · 本站工具与案例', '/README.md'),
}
TOOLS = {}
NOTES = []


def note(title, text, source, tools):
    NOTES.append(dict(id=f'M{len(NOTES)+1:03}', title=title, text=text, source=source, tools=tools))


def register(key, label, index, up, down, watch, source='tone'):
    low, high = (-15, 15) if index == 65 else (-100, 100)
    if 59 <= index <= 64:
        low, high = 0, 359 if index % 2 else 100
    TOOLS[key] = dict(label=label, index=index, low=low, high=high,
                      local=key.startswith('local.'), watch=watch)
    for sign, effect in [('提高', up), ('降低', down)]:
        note(sign+label, effect+'。'+watch, source, [key])


rows = [
 ('light.exposure','曝光','整体提亮','整体压暗','看脸部与白墙，避免亮部连成一片'),
 ('light.contrast','对比度','拉开明暗差距','柔化反差','同时检查最亮和最暗处'),
 ('light.highlights','高光','让亮处醒目','压低高亮部分','观察云纹，纯白剪切无法恢复原始纹理'),
 ('light.shadows','阴影','显出暗部层次','加深阴影','检查黑发噪点和灰雾'),
 ('wb.temperature','色温','偏暖黄','偏冷蓝','以中性灰为参照，保留环境氛围'),
 ('wb.tint','色调','向洋红偏移','向绿色偏移','检查灰墙与肤色，避开彩色反射'),
 ('color.saturation','饱和度','增强色彩差异','接近灰度','观察红色细节是否合并'),
 ('rgb.red','红通道','偏红','偏青','留意皮肤和灰色','rgb'),
 ('rgb.green','绿通道','偏绿','偏洋红','检查白墙是否偏色','rgb'),
 ('rgb.blue','蓝通道','偏蓝','偏黄','检查天空与白衣','rgb'),
 ('light.whites','白色色阶','推高白场','压低白场','先看最亮端剪切'),
 ('light.blacks','黑色色阶','抬起黑场','压实黑场','黑衣应保留褶皱'),
 ('color.vibrance','自然饱和度','优先增强较淡颜色','优先减淡低饱和色','不保证自动保护肤色'),
 ('detail.vignette','暗角','压暗画面边缘','提亮边缘','检查角落是否突兀','mar'),
 ('detail.grain','颗粒','加入颗粒变化','负值倾向暗颗粒','零为关闭，在原尺寸判断','mar'),
 ('detail.sharpness','锐化 / 柔化','突出边缘','柔化细节','100% 查看，避免光晕，失焦无法补回','detail')]
bands = ['阴影','中间调','高光']
for b in bands:
    rows.append(('curve.'+b,b+'曲线','提亮对应亮度','压暗对应亮度','固定控制点会牵动相邻范围'))
for key,name,a,b in [('exposure','曝光','提亮','压暗'),('contrast','对比度','强化反差','柔化反差'),
                     ('temperature','色温','变暖','变冷'),('saturation','饱和度','增艳','减淡')]:
    rows.append(('local.'+key,'局部'+name,a+'选区',b+'选区','先建蒙版，核对边缘和重叠区域','mask'))
for j, (color,subject) in enumerate(zip(list('红橙黄绿青蓝紫')+['洋红'],
                                      ['嘴唇和红花','皮肤和夕阳','枯草和灯光','树叶','浅海','蓝天','霓虹','花瓣'])):
    for k,(name,a,b) in enumerate([('色相','沿色环正向偏移','沿色环反向偏移'),('饱和度','增强该色','减淡该色'),('明度','提亮该色','压暗该色')]):
        rows.append((f'hsl.{j}.{k}',color+'色'+name,a,b,'观察'+subject+'，同色区域也会受影响'))
for key,name,a,b in [('highlights','高光','增强亮处','压低亮处'),('shadows','阴影','提亮暗处','加深暗处'),('clarity','清晰度','加强纹理','柔化纹理')]:
    rows.append(('local.'+key,'局部'+name,a,b,'先选区，检查边缘光晕和肤色','mask'))
for color,comp in zip('红绿蓝','青洋黄'):
    for b in bands:
        rows.append(('curve.'+color+b,color+'通道'+b,'增加'+color,'偏向'+('洋红' if comp=='洋' else comp),'观察灰阶是否染色','rgb'))
for i,b in enumerate(bands):
    rows.extend([(f'wheel.{i}.hue',b+'色相','顺时针选色','逆时针选色','强度为零时不显色','mar'),
                 (f'wheel.{i}.amount',b+'强度','增加染色','减弱染色','不同亮度段平滑重叠','mar')])
rows.append(('crop.tilt','水平校正','顺时针旋转','逆时针旋转','自动放大避黑边，检查边缘裁切','mar'))
for i,(key,label,*args) in enumerate(rows):
    register(key,label,i,*args)
for key,label in [('sky','天空'),('person','人物'),('subject','主体'),('mode','手动画笔')]:
    watch='手动画笔大体涂抹目标即可；画笔羽化作用于新笔触，可擦除修边' if key=='mode' else '智能蒙版大体覆盖目标即可；可降低强度、使用智能蒙版羽化或画笔擦除修边'
    TOOLS['mask.'+key]=dict(label=label+'蒙版',index=key,watch=watch)
    note(label+'选区', '先建立独立蒙版，再调整局部参数。'+watch+'。已有智能蒙版使用独立羽化控制；普通画笔羽化只作用于新笔触。','mar',['mask.'+key])


for line in """天空太白 别动脸 逆光 天空过曝|天空亮而人物正常时，建天空蒙版，降低局部高光；检查发丝，纯白细节无法恢复。|mask|mask.sky local.highlights
逆光人像 人脸太黑|人物选区提高局部阴影，保留背景亮度，噪点变明显时回退。|mask|mask.person local.shadows
主体太暗 背景正常|先圈定主体，小幅提高局部曝光，检查轮廓漏选。|mask|mask.subject local.exposure
天空识别失败 手动选区|新建空蒙版，画笔沿天空涂抹，擦掉树梢，再降低局部高光。|mar|mask.mode local.highlights
白平衡 偏黄 黄灯|找没有剪切的中性灰做参照，偏黄时向冷调，不必消除夕阳暖色。|tone|wb.temperature
偏绿 人脸发青|中性区域也偏绿时增加色调；只有脸偏绿时避免全图偏洋红。|tone|wb.tint
直方图 两端剪切|左右端聚集需要检查暗部和亮部；夜景偏左不代表必须提亮。|tone|light.blacks light.whites
灰平衡 RGB|已知中性物体可比较三个通道是否接近，不要强求全图均值相等。|book|wb.tint wb.temperature
白衣过曝 亮部纯白|降低高光后若只见均匀灰块，原始纹理可能已经剪切。|rgb|light.highlights
画面发灰 灰雾|轻推对比度，再核对暗部和亮部，雾景保留自然空气感。|tone|light.contrast
天空太蓝|降低蓝色饱和度，同时检查蓝衣服；需要隔离时改用天空蒙版。|tone|hsl.5.1
肤色橙红|先检查白平衡，必要时略降橙色饱和度，避免面部失去血色。|tone|hsl.1.1
照片模糊 锐化|以原尺寸检查睫毛和文字边缘，微增锐化，停止在出现白边之前。|detail|detail.sharpness
地平线歪 倾斜|以远处水平线判断方向，小幅反向校正，注意边缘裁切。|mar|crop.tilt
日常分享|先校正整体亮度，再看白平衡，保留环境色。|mar|light.exposure wb.temperature
朋友圈|优先突出视觉中心，淡色可提高自然饱和度，留意肤色。|mar|color.vibrance
PPT 演示汇报 答辩|控制高光，检查投影后文字和图形边缘可读性，预留标题空间。|mar|light.highlights detail.sharpness
电影大片|先组织明暗对比，再按故事需要调阴影色轮，不强制压暗。|mar|light.contrast wheel.0.hue wheel.0.amount
旅行风景|天空与前景反差大时先控制高光，再判断山体是否需要提亮。|mar|light.highlights light.shadows
人像写真|先观察眼睛下方与脸颊亮度差，必要时只提人物阴影。|mar|mask.person local.shadows
美食摄影|白盘若发蓝，增加少量色温，检查食物是否偏黄。|mar|wb.temperature
海报与封面|用明暗差异明确主体，留意背景干扰与标题留白。|mar|light.contrast
艺术创作|试着为中间调选色，再从低强度开始观察主体。|mar|wheel.1.hue wheel.1.amount
AI 智能推荐|优先检查主体曝光和剪切，画面正常时允许保持原样。|mar|light.exposure
剪切警告 大片红色|红色提示至少一通道到顶，并不代表三个通道全部纯白。|mar|light.whites
剪切警告 蓝色区域|蓝色代表至少一个通道归零，先核对阴影纹理。|mar|light.blacks
亮度波形|横坐标对应画面位置，靠上代表亮；对照窗口和人脸的位置看反差。|mar|light.contrast
色度矢量|离中心越远色度越高。浓色集中时检查是否需要降低饱和度。|mar|color.saturation
高反差窗户|用画笔限定窗户，压低局部高光，避免墙面发灰。|mask|mask.mode local.highlights
夜景霓虹|检查单通道剪切，先降高光，再判断是否要减淡灯牌色彩。|tone|light.highlights color.saturation
雪景发灰|雪占画面较多，均值偏高可以合理；小幅增加曝光并看雪纹。|tone|light.exposure
黑白照片|降低饱和度，比较相邻主体明度，必要时增强对比度。|tone|color.saturation light.contrast
绿色植物荧光|降低绿色饱和度，连带检查黄色叶片是否仍自然。|tone|hsl.3.1
蓝天层次|略降蓝色明度，避免山脊边缘出现深色带。|tone|hsl.5.2
皮肤质感|局部清晰度负值可柔化皮肤，眼睛和发丝应避开。|mar|mask.mode local.clarity
夕阳剪影|若目标是剪影，保留主体轮廓，不必提高人物阴影。|mar|light.highlights
白平衡吸管|选应为中性的浅灰区域，避开镜面反光、纯白和染色墙面。|tone|wb.temperature wb.tint
暗部噪点|提高阴影后注意噪点，过量时回退；锐化不等于降噪。|detail|light.shadows
蒙版重叠|多个蒙版按创建顺序叠加，逐层切换可见性确认影响。|mar|mask.mode
阴天灰暗|先检查阴影里是否有细节，适当提亮后再考虑增加局部反差。|mar|light.shadows light.contrast
逆光发丝|沿轮廓放大检查天空蒙版，擦除被误选的头发再调高光。|mask|mask.sky local.highlights
玻璃反光|反光只占小片区域时用画笔限定高光，无法揭示被反射遮住的内容。|mar|mask.mode local.highlights
夕阳下人脸发红|先检查中性参照物，避免全图去暖；人物单独略降局部饱和度。|mar|mask.person local.saturation
白墙偏色|检查不同光源下的白墙，选择主光源作为白平衡参照。|tone|wb.temperature wb.tint
餐厅混合光|窗边偏蓝而灯下偏黄时，按区域独立调色温。|mar|mask.mode local.temperature
水面反光|先区分小面积闪点与大片丢失细节，闪点可以保留。|mar|light.highlights
产品白底|看产品与背景交界，避免抬白场后白色商品边缘消失。|mar|light.whites
黑色服装|用阴影观察布料纹理，避免抬高黑场导致面料褪色。|mar|light.shadows
室内窗外亮|先控制窗外，再为室内单独增加曝光，防止窗框出现光边。|mar|mask.mode local.exposure
蓝调夜景|保留天空冷色与灯光暖色，检查暗部噪点和招牌剪切。|mar|light.shadows light.highlights
彩色建筑|按立面颜色调明度，留意玻璃反射中相同色相的连带变化。|mar|hsl.5.2
花卉红色溢出|红通道到顶时先降低亮部，必要时再减红色饱和度。|mar|light.highlights hsl.0.1
食物油光|局部压低过亮的反光，适度保留光泽以突出质感。|mar|mask.mode local.highlights
画面太平|中间调可用主曲线调整，观察相邻灰阶是否分离。|tone|curve.中间调
高调人像|背景偏白可符合目标，优先保留额头和鼻梁细节。|mar|mask.person local.highlights
脸部阴影重|人物蒙版轻抬阴影，留意鼻梁阴影仍能表现立体感。|mar|mask.person local.shadows
主体不突出|可小幅增强主体局部对比度，边缘不自然时减弱。|mar|mask.subject local.contrast
画面四角过暗|回退已有暗角设置，检查边缘物体能否辨认。|mar|detail.vignette
偏色阴影|只在暗处偏蓝时，尝试降低蓝通道暗调控制点，观察黑发。|mar|curve.蓝阴影
雾中山景|层次来自远近反差差异，避免把远山压到与前景一样黑。|mar|light.contrast
证件照|优先还原中性背景和肤色，避免大幅改变面部纹理。|mar|wb.tint wb.temperature
截图文字|100% 看小字，避免过强锐化让笔画粘连。|mar|detail.sharpness
舞台灯光|彩灯属于环境色，不必强制中和；检查人脸高光。|mar|light.highlights
边缘光晕|在100%检查轮廓，先回退清晰度，再修正选区边缘。|mar|mask.mode local.clarity""".splitlines():
    title,text,source,ids=line.split('|')
    note(title,text,source,ids.split())


# Preserve the original 200 IDs; new scenario cards start at M201.
from knowledge_expanded import EXTRA_SOURCES, expanded_notes
SOURCES.update(EXTRA_SOURCES)
for entry in expanded_notes():
    entry['id'] = f'M{len(NOTES)+1:03}'
    NOTES.append(entry)


# Repair is a non-slider tool: the model can locate it, never execute edits.
SOURCES.update({
    'repair_doc': ('Adobe · 修复工具原理', 'https://helpx.adobe.com/lightroom/desktop/using/heal-tool.html'),
    'clone_doc': ('Adobe · 仿制取样原理', 'https://helpx.adobe.com/lightroom/desktop/edit-photos/clone-tool.html'),
})
TOOLS['repair.brush'] = dict(label='修复画笔', index='repair', local=False,
                            watch='放大检查补丁边界、重复纹理及残影')
for line in """修复画笔 自动修复 污点 灰尘|先以刚覆盖污点的笔刷点击或短涂。MAR在原图邻近区域比较边界颜色，寻找可用的纹理并羽化复制。这不是生成式填充；边缘自然、污点不再明显即可。|repair_doc
手动取样 仿制画笔 Alt 取样|相似纹理和光照区域更适合取样。切换手动仿制，点击取样按钮或 Alt/Option 后选一块干净区域，再涂目标区域。取样位置与涂抹按原图坐标保持偏移。|clone_doc
修复笔刷大小 直径|笔刷只需略大于瑕疵；加大可覆盖更多范围，也更可能覆盖不应变化的边缘。细小污点建议小笔刷与短笔触，检查周围纹理。|repair_doc
修复羽化 边缘融合|提高羽化让复制边界平滑过渡，降低羽化可保留较硬的结构边缘；软边太宽可能留下半透明残影。放大检查边缘再决定是否回退。|clone_doc
修复不透明度 强度|较低不透明度使原有信息保留更多，较高更充分替换目标像素；不要一味叠加多次以遮盖结构。观察自然过渡，出现重复图案时回退。|clone_doc
天空灰尘 CMOS 传感器污点|平滑天空中孤立暗点适合自动邻近取样；取样区域应在相近亮度和渐变方向上，避开云边。放大观察没有暗点、圆形补丁或明显断层再停。|repair_doc
皮肤瑕疵 痘印 杂乱发丝|只处理确实不想保留的小瑕疵，保留真实皮肤纹理；眼睫、皱褶等结构附近宜手动取样，用短笔触避免重复纹理和塑料感。|repair_doc
背景细小杂物 物体移除|简单墙面、天空或草地上的小杂物可试自动取样；复杂交叠背景、大面积遮挡可能失败。仿制只是借用可见像素，不能推断被遮挡的真实内容。|repair_doc
水印 自有水印 授权图片|只有自己拥有权利或获授权的图像才处理水印。简单背景上的自有标记可小范围仿制；文字跨越主体与复杂结构时不要承诺还原真实被遮挡内容。|clone_doc
修复出现重复花纹 断线 色块|自动取样后若出现重复纹理、断裂线条或亮度补丁，撤销并换成光照与结构更相近的手动取样；细节边缘适合较小笔刷，避免大面积覆盖。|clone_doc
修复撤销 重做 清除 非破坏|每笔保存独立归一化取样记录，使用撤销重做可逐笔恢复。清空修复仅移除修复记录，不重置色调或蒙版，原图不会被覆盖；导出生成新文件。|mar
修复和蒙版区别 裁剪旋转 导出|修复复制像素，蒙版只是限制局部调色范围。修复记录位于原始坐标，旋转、裁剪与导出时再重新渲染；对比时查看原图和结果，不把显示辅助标记写入成片。|mar""".splitlines():
    title,text,source=line.split('|')
    note(title,text,source,['repair.brush'])


def terms(text):
    result=[]
    for word in re.findall(r'[一-鿿]+|[a-z0-9]+',text.lower()):
        result.extend([word] if word.isascii() or len(word)<2 else [word[i:i+2] for i in range(len(word)-1)])
    return result


def index(entry):
    return Counter(terms(entry['title']+' '+entry['title']+' '+entry['text']))


INDEX=list(map(index,NOTES))
DF=Counter(w for doc in INDEX for w in doc)
LENGTHS=[sum(doc.values()) for doc in INDEX]
AVG=sum(LENGTHS)/len(INDEX)
TOOL_SETS=[frozenset(entry['tools']) for entry in NOTES]


def normalized(text):
    return re.sub(r'[^a-z0-9一-鿿]+','',text.lower())


SCENE_ALIASES={entry['scenario']: tuple(normalized(alias) for alias in entry['aliases'] if alias)
               for entry in NOTES if entry.get('derived') and entry['aliases']}


def retrieve(query, allowed=None, limit=5):
    """BM25, scenario-aware eligibility and topic diversity.

    No online embeddings: all data and indexing are local. Only matching
    scenarios are eligible, in addition to original and general guidance.
    """
    if limit<=0:
        return []
    wanted=set(terms(query))
    q=normalized(query)
    scenes={name for name, aliases in SCENE_ALIASES.items()
            if any(alias and alias in q for alias in aliases)}
    ranked=[]
    for i,(entry,doc) in enumerate(zip(NOTES,INDEX)):
        if allowed is not None and not TOOL_SETS[i]<=allowed:
            continue
        scenario=entry.get('scenario')
        if scenario and scenario!='通用照片' and scenario not in scenes:
            continue
        overlap=wanted.intersection(doc)
        if not overlap:
            continue
        k=1.2*(.25+.75*LENGTHS[i]/AVG)
        score=sum(math.log(1+(len(INDEX)-DF[w]+.5)/(DF[w]+.5))*doc[w]*2.2/(doc[w]+k)
                  for w in overlap)
        # Prefer specific scene cards when the query explicitly names that scene.
        if '水印' in q and entry['title'].startswith('水印 '):
            score+=4.0
        if scenario in scenes:
            score+=1.0
        # Original direct questions remain high-value curated answers.
        if not entry.get('derived') and normalized(entry['title']) in q:
            score+=1.0
        ranked.append((score,i,entry))
    ranked.sort(key=lambda item:(-item[0],item[1]))
    chosen=[]
    used_families=set()
    for _,_,entry in ranked:
        family=entry.get('family')
        if family and family in used_families:
            continue
        chosen.append(entry)
        if family:
            used_families.add(family)
        if len(chosen)>=limit:
            break
    return chosen
