"""MAR RAG: 40 scenario profiles × 45 conditional teaching topics.

Original Chinese synthesis of the cited principles, adapted to MAR's actual tools.
Not 1,800 independent publications, not an expert-reviewed corpus. Every scenario
card is conditional; it does not assert that a pictured feature actually exists.
"""
EXTRA_SOURCES = {
    'exposure': ('Adobe · 明暗调整原理', 'https://helpx.adobe.com/in_hi/lightroom-cc/how-to/brighten-images.html'),
    'curve': ('Adobe · 曲线和色调原理', 'https://helpx.adobe.com/lightroom/desktop/edit-photos/edit-photos.html'),
    'color_mixer': ('Adobe · 分色和色彩调整', 'https://helpx.adobe.com/lightroom-classic/desktop/process-and-develop-photos/color-mixer.html'),
    'grading': ('darktable · RGB 色彩平衡', 'https://darktable-org.github.io/dtdocs/en/module-reference/processing-modules/color-balance-rgb/'),
    'scope': ('darktable · 直方图、波形和色度矢量', 'https://darktable-org.github.io/dtdocs/en/module-reference/utility-modules/shared/scopes/'),
    'sharpen': ('Adobe · 锐化与噪声', 'https://helpx.adobe.com/in/lightroom-classic/desktop/process-and-develop-photos/retouch-photos.html'),
    'effects': ('Adobe · 清晰度、暗角与细节', 'https://helpx.adobe.com/vn_vi/lightroom-cc/how-to/apply-clarity-dehaze-sharpen-lightroom-cc.html'),
    'composition': ('Adobe · 摄影构图', 'https://www.adobe.com/creativecloud/photography/technique/composition.html'),
    'crop': ('Adobe · 裁剪与旋转', 'https://helpx.adobe.com/lightroom/desktop/edit-photos/crop-rotate-geometry.html'),
    'export': ('Adobe · 文件导出与尺寸', 'https://helpx.adobe.com/lightroom-classic/desktop/export-photos/export-files-disk-or-cd.html'),
}

# Scene fields: label, aliases, subject, bright region, shadows, neutral
# reference, conditional colour, HSL band, detail, framing edge, preferred
# mask, scene-specific safeguard. The examples are hypothetical, never detections.
SCENE_ROWS = """通用照片|通用|主体|主要亮部|主要暗部|应为中性的物体|关键颜色|1|主体边缘|画面边缘|mask.mode|以用户意图和真实画面为准，不能按场景标签假定对象存在
日常街拍|日常分享/街拍/随手拍|街头生活主体|亮墙或路面反光|店铺阴影|无染色的水泥或白墙|橙暖色|1|人和建筑轮廓|临近人物与街道边缘|mask.mode|保留现场气氛，不把背景修得与主体一样醒目
逆光人像|逆光人像/人像逆光/背光|人物脸部|天空与发丝高光|眼窝与背光脸颊|可靠的中性衣物|橙色肤色|1|发丝和睫毛|头顶与视线方向|mask.person|脸与天空曝光分开判断，不能为了天空而把脸压暗
窗光人像|窗边人像/窗光/室内人像|面部|窗光照亮的脸颊|远离窗的面部|窗边中性墙面|橙色肤色|1|眼睛和发丝|脸部朝向的留白|mask.person|保留面部明暗塑形，避免抹平自然光过渡
高调人像|高调人像/明亮人像/清新人像|明亮的脸部|白衣与额头|发丝及淡阴影|中性白衣|橙色肤色|1|睫毛与衣服纹理|头部与肩膀|mask.person|允许画面整体偏亮，只保护必要亮部纹理
低调人像|低调人像/暗黑人像/暗调人像|受光的脸部|鼻梁与脸部受光区|黑色背景或衣物|确认中性的布料|橙色肤色|1|受光侧的眼睛|轮廓与暗背景空白|mask.person|保留有目的的暗调，不要求全脸均匀提亮
合影|合影/团体照/全家福|多人面部|亮衣与受光脸|边侧或后排人物|无彩色的衣物或墙面|橙色肤色|1|每张脸与人物间界线|最外侧人物和手脚|mask.mode|优先保持多人的明暗与肤色一致，不假定同一光照
舞台人像|舞台人像/彩灯人像/演唱会人像|受光人物|彩色灯斑与面部高光|未受光背景|没有被舞台灯染色的中性物体|洋红灯光|7|人物轮廓与舞台灯|舞台动作空间|mask.person|彩色灯光是环境信息，不应一律中和
婚礼纪实|婚礼/婚纱/婚庆|新人|白纱或高亮礼服|深色西装|未染色的白纱或灰物|橙色肤色|1|纱线、花束和眼睛|人物与手捧花|mask.mode|白纱纹理和自然肤色比强烈滤镜更重要
宠物照片|宠物/猫咪/狗狗/小猫/小狗|动物主体|浅色毛发及眼睛反光|深色毛发与耳后|中性背景|橙棕毛色|1|毛发与胡须|耳朵爪子和视线方向|mask.subject|保留毛发的亮暗细节，避免把黑毛强行变灰
儿童照片|儿童/宝宝/儿童写真|孩子|受光皮肤与浅色衣物|头发与下巴阴影|中性浅色衣物|橙色肤色|1|眼睛和头发|手势及活动方向|mask.person|优先自然肤色和表情，警惕过度磨皮式柔化
山地风景|山景/山脉/山地/旅行风景|主要山体|云层与明亮山肩|背光山谷|中性岩石或灰物|蓝色远山|5|山脊及植被细节|山峰和天空比例|mask.sky|保留远近空气透视，远山不必与前景同样清晰
森林绿植|森林/绿植/树叶/树林|树木与植被|阳光斑与亮叶|林下阴影|可靠中性树干或物体|绿色叶片|3|叶脉与枝条边缘|树冠及前景路径|mask.mode|保持黄绿变化和林下空间感，不把所有绿叶调成一色
海岸沙滩|海边/沙滩/海景/海岸|海岸线与海面|白浪与沙滩|礁石阴影|中性白浪或岩石|青色近海|4|浪边、礁石和沙纹|海平线及岸线|mask.sky|海面闪光可能合理，浪花不应失去纹理
雪景|雪景/雪地/雪山|雪面与景物|明亮雪面|树木或雪阴影|未染色的雪面|蓝色雪影|5|雪纹和树枝|山峰及雪地边缘|mask.mode|高亮雪是正常的，雪影可以偏冷
沙漠|沙漠/沙丘/戈壁|沙丘轮廓|受光沙脊|沙丘背阴面|可靠中性岩石|橙黄沙色|1|沙纹及山脊|沙丘起伏和留白|mask.mode|保留明暗层次与自然暖色，不必把沙面校成灰白
雾景|雾景/薄雾/雾中/晨雾|雾中主要轮廓|亮雾及天际|近处景物暗部|可靠中性参照|蓝灰远景|5|前景轮廓与远景过渡|远近层次及雾的留白|mask.mode|雾的低反差是表现内容，避免强行拉满黑白场
夕阳日落|夕阳/日落/晚霞/落日|天际和剪影|太阳及彩云|地景与剪影|可靠中性物体|红橙晚霞|0|云纹与轮廓|天际线和落日位置|mask.sky|保留暖色和合理剪影，不必把太阳细节修出来
蓝调黄昏|蓝调/黄昏/暮色|天际与灯光主体|灯光与亮天空|道路或建筑阴影|不受彩灯影响的中性物体|蓝色天空|5|灯边与天际线|建筑轮廓及天空|mask.sky|保留冷天暖灯的关系，避免白平衡把两者混成一色
城市夜景|城市夜景/夜景/夜间街景|灯光建筑或街景|灯牌、路灯及反光|暗街与建筑背面|未染色灰物|蓝色夜景|5|灯边与细小文字|楼体与道路|mask.mode|夜景本来偏暗，优先照顾亮灯剪切和噪点
星空银河|星空/银河/夜空|星点和银河|亮星及地面光源|天空背景|仅在有可信中性色参照时使用|蓝色夜空|5|星点与细弱纹理|银河走向和地景|mask.mode|不要把噪点当星星，也不能靠锐化恢复不存在的星点
瀑布流水|瀑布/溪流/流水|水流|白色水花|岩石和水边阴影|未染色白水或灰岩|青色水面|4|水纹与岩石边缘|流向及岸边|mask.mode|长曝光水丝可以柔和，不把刻意的运动模糊当失焦
湖泊倒影|湖泊/倒影/湖景|湖岸、倒影或船|水面亮反光|岸边阴影|可靠中性船身或石块|蓝色湖面|5|水面纹理与倒影|水岸和地平线|mask.mode|保留倒影与实景的联系，勿过度锐化柔和水面
建筑外观|建筑/建筑摄影/外立面|主体建筑|亮立面或玻璃反光|背光立面|中性混凝土|蓝色玻璃|5|窗框、线条与墙纹|楼顶、立面边界|mask.mode|透视倾斜和整体旋转不同，本站不提供透视拉伸
室内空间|室内/室内摄影/房间|室内主要空间|窗户或灯|家具和房间暗角|无色灯下中性墙面|黄暖灯光|2|家具边缘与墙材纹理|门窗及垂直线|mask.mode|混合照明可保留不同区域的光感
霓虹街景|霓虹/招牌/彩灯街景|彩色招牌与街道|灯管或发光文字|建筑暗面|无色灯照到的中性表面|洋红霓虹|7|灯管和文字边缘|招牌与街景留白|mask.mode|彩灯本身可很鲜艳，保留招牌文字，不强行去色
舞台表演|舞台/演出/音乐会|表演动作与舞台|聚光灯和脸部高光|舞台暗区|仅使用未染色的可信中性物|紫色灯光|6|动作轮廓与服装纹理|动作方向和乐器|mask.mode|允许环境色与高反差存在，避免把主体亮斑磨成灰
餐厅美食|美食/餐厅/黄灯美食|食物|油光及白盘高光|食物底部阴影|未染色的中性餐具|橙红食物|1|食材纹理和盘边|餐盘与摆盘边缘|mask.subject|保持食材真实颜色与光泽，不让油光遮蔽结构
自然光美食|日光美食/自然光食物/早餐|菜品|窗边受光餐盘|远离窗的食物|白盘或无染色餐具|绿色蔬菜|3|食物纤维与摆盘|盘边及餐具|mask.subject|保留光线方向，避免所有菜品亮度完全相同
咖啡茶饮|咖啡/茶饮/饮品/拿铁|饮品及杯子|奶泡、杯沿或玻璃反光|杯底与桌面暗部|中性杯子或纸巾|橙棕咖啡|1|奶泡纹理与杯沿|杯柄及桌面留白|mask.subject|色温影响饮品观感但不应使中性杯子泛黄
甜点烘焙|甜点/蛋糕/烘焙/面包|甜点和表面装饰|奶油及糖霜|蛋糕底部或烤色暗面|白盘或无色奶油参照|黄色烤色|2|糖霜、蛋糕孔隙|甜点边缘与摆盘|mask.subject|保留浅色奶油与深色烤面之间的层次
白底商品|白底商品/白底产品/电商白底|商品|白色背景和商品受光面|商品底部阴影|可信白背景|主要商品橙色区域|1|商品轮廓及材质|商品四边与标准留白|mask.subject|白底可以亮，浅色商品边缘仍必须可辨认
深色商品|黑色商品/深色产品/黑底产品|深色商品|描边高光|商品暗面与背景|可靠中性色标|商品蓝色区域|5|暗部材质和边缘轮廓|商品四周|mask.subject|不把黑色商品整体抬成灰色，优先边缘分离
金属玻璃|金属/玻璃/珠宝/镜面|反光材质|镜面亮点与高亮边|反射较暗区域|可信中性参照物|青色反射|4|轮廓、折射与反光过渡|商品轮廓和反射|mask.mode|镜面高光是材质的一部分，不能恢复被反射完全遮盖的信息
花卉|花卉/花朵/红花/鲜花|花瓣与花蕊|受光花瓣|花瓣褶皱与叶影|可靠中性花盆或灰物|红色花瓣|0|花瓣纹理及花蕊|花头和茎叶走向|mask.subject|防止红色通道剪切、保留花瓣色阶
微距纹理|微距/昆虫/纹理特写|近摄主体|微小亮斑|凹陷与背光纹理|可靠中性背景|绿色背景|3|焦平面内的细纹|主体完整轮廓|mask.subject|浅景深之外的虚化属于成像，不能用锐化全部补回
文档文字|文档/书页/截图/文字|可读信息|纸面或白底|字迹与暗边|纸张或画面中可信中性白|蓝色标注|5|细笔画与边缘|文字页边与图表|mask.mode|以可读性和内容真实性为先，不更改文字或证据
运动纪实|运动/体育/跑步/比赛|动作主体|受光服装或场地|人物背光与背景|可信中性场地标记|红色队服|0|主体轮廓与号码|动作方向和关节|mask.person|运动模糊可能表现速度，不强行锐化出不存在的细节
复古电影|复古/胶片风/电影大片/电影感|故事主角|有叙事意义的受光区|环境阴影|有意保留的中性色参照|橙色暖调|1|人物、物件与层次|视线、叙事空间|mask.mode|风格是选择而非统一滤镜，保留必要场景色与主体可见性
演示封面|PPT/演示汇报/答辩/海报/封面|重要图形或主体|浅色图形或背景|深色文字或主体|背景中可信中性色|蓝色图形|5|小字与图形线条|标题位置和留白|mask.mode|优先投影和缩略图可读性，不靠过度锐化提升信息量"""

# Topic fields: family, category, title keywords, principle source, actual MAR
# tool IDs, original conditional guidance and visual stopping cue.
TOPIC_ROWS = """histogram|图像分析|直方图 亮度分布 曝光判断|scope|light.exposure light.whites light.blacks|先看直方图是否压到两端，再对照{main}、{bright}和{shadow}。偏左可能是有意暗调，偏右可能是有意高调；不要为了让分布居中而改变正常亮度。
waveform|图像分析|亮度波形 局部亮暗位置|scope|light.contrast light.highlights light.shadows|波形保留水平位置线索；用它检查{bright}与{shadow}的相对亮暗，再回到实际照片定位对应区域。波形不能识别主体或判断审美。
vectorscope|图像分析|色度矢量 色彩浓度 偏色|scope|color.saturation wb.tint|矢量图离中心更远通常表示色彩更浓。围绕{color}观察集中方向，确认是否来自本应有颜色的物体；不要强行让全图色度归零，也不要凭图直接断言肤色正确。
underexposure|整体明暗|曝光不足 整体太暗 提亮|exposure|light.exposure|若{main}和大部分画面都偏暗，向右轻推曝光，直到主体可读；同时观察{bright}的纹理。若只有{shadow}太暗，改用阴影或局部蒙版，不把全图提亮。
overexposure|整体明暗|曝光过高 整张太亮 压暗|exposure|light.exposure light.highlights|若整幅都偏亮，向左减曝光，观察{main}是否恢复层次；若只是{bright}亮度过高，则优先控制高光。暗部细节丢失时回退，已经剪切的纹理无法凭 SDR 编辑重建。
flat|整体明暗|反差不足 画面发灰 对比度|tone|light.contrast|若{main}和相邻区域难以区分，可增加对比度，让{bright}与{shadow}分开；两端仍有必要细节即可。雾、柔光及有意低反差画面不必拉满。
harsh|整体明暗|反差过强 明暗生硬 对比度降低|tone|light.contrast|如果亮暗切换太突兀或{shadow}被压成一块，降低整体对比度，使{detail}可辨认；当{main}开始发灰、轮廓失去层次时停止或回退。
highlights|整体明暗|高光过亮 云纹 亮部层次|tone|light.highlights|当{bright}发刺眼但整体曝光合适，向左降低高光，检查细微过渡和亮部结构。出现灰块而没有纹理并不代表恢复；若{main}变得沉闷，减少调整。
shadows|整体明暗|阴影暗部细节 阴影提亮|tone|light.shadows|若{shadow}细节太难辨认，可提高阴影而不是把白场一起拉亮。观察{detail}是否清楚、噪点是否被放大；暗部开始发灰或失去立体感便停。
whites|整体明暗|白色色阶 白场 控制最亮端|tone|light.whites|检查{bright}最靠近白色的一段，白色色阶提高会让高亮更有冲击，降低可收住白场。允许小而合理的镜面亮点；不能让浅色主体与背景轮廓消失。
blacks|整体明暗|黑色色阶 黑场 深黑|tone|light.blacks|若{shadow}发灰可适度降低黑色色阶来压实黑场，若必要的暗纹看不清则提高一些。检查{main}轮廓和{detail}；有意深黑不必全部提亮。
clipping|图像分析|剪切警告 过曝死白 死黑 细节恢复|scope|light.highlights light.whites light.blacks|先区分单通道饱和、三个通道都到顶以及真实近白物体；查看{bright}和{shadow}的剪切区域。纯白或纯黑输入失去的信息不会因滑杆重现，保留符合拍摄意图的小亮点。
temperature_warm|白平衡|画面偏蓝 偏冷 增加色温|tone|wb.temperature|若可信中性物{neutral}偏蓝，可提高色温使其更接近中性，同时观察{color}是否过黄；冷色环境可有意保留。不要用任意彩色区域作白平衡基准。
temperature_cool|白平衡|画面偏黄 暖色过重 降低色温|tone|wb.temperature|如{neutral}不该泛黄，向左降低色温，观察{main}是否变得自然；若{color}失去了真实环境暖色，回退。混合光通常需要区域独立判断。
tint|白平衡|色调 偏绿偏洋红 灰平衡|tone|wb.tint|当{neutral}偏绿，向洋红方向提高色调；偏洋红则降低，观察中性色是否恢复。若只有一处物体偏色，不宜用全局色调统一整幅照片。
eyedropper|白平衡|白平衡吸管 中性灰 取样 RGB|tone|wb.temperature wb.tint|先找本应中性的{neutral}，避开彩色照明、反射和剪切区。用吸管作为试验起点，再看{main}与环境色；全图 RGB 平均值不必相等。
saturation|整体色彩|饱和度 太艳 发灰 全局色彩|color_mixer|color.saturation|整体颜色太艳时降低饱和度，发灰且颜色确实不足时可提高。重点对照{color}与{main}，颜色间的过渡仍清楚即可；若只有某一种颜色不合适，改用分色。
vibrance|整体色彩|自然饱和度 淡色 增色|color_mixer|color.vibrance|当{color}中较淡的区域缺少表现力，可轻推自然饱和度，再检查已经浓烈的颜色。不要假定一定保护肤色或高光；出现色块、偏荧光就回退。
hue|分色 HSL|色相 HSL 单一颜色偏移|color_mixer|hsl.{band}.0|若{color}确实需要改色相，只尝试相应分色的色相控制，观察主体及其它同色物体。调整方向取决于当前色和目标色；不要为了修局部而让全图相关色一起失真。
hsl_saturation|分色 HSL|单色饱和度 某种颜色太浓|color_mixer|hsl.{band}.1|当{color}过浓或过淡时，针对对应颜色范围减少或提高饱和度，再对照{main}及边缘同色元素。颜色过渡仍自然就停；若色范围作用异常则复位改用蒙版。
hsl_luminance|分色 HSL|单色明度 HSL 某颜色太亮太暗|color_mixer|hsl.{band}.2|只有{color}的明亮程度不合适时，优先考虑相应分色明度而不是整体曝光。看同色区域及{detail}边缘是否出现不自然的亮暗带。
red_channel|通道控制|RGB 红通道 偏红 青色|rgb|rgb.red|红色通道增大可能使色彩偏红，减小可能偏青。只在{neutral}或应受影响区域存在明确红青偏差时调整，保持{color}和中性色不过度染色。
green_channel|通道控制|RGB 绿通道 偏绿 洋红|rgb|rgb.green|增加绿通道通常增加绿感，减小可能偏洋红。观察{neutral}与{main}真实颜色，尤其不要把自然的环境绿色都判为偏色。
blue_channel|通道控制|RGB 蓝通道 偏蓝 黄色|rgb|rgb.blue|调高蓝通道通常增加蓝感，调低可能偏黄。以{neutral}验证偏差是否全局存在，检查{bright}会不会染色；无法确认中性物时只提供方向，不强制校正。
curve_dark|主曲线|暗调曲线 黑部细节 压暗|curve|curve.阴影|暗调控制点向上使对应暗段更亮，向下压实暗段。观察{shadow}和{detail}，相邻亮度也会随曲线变化；避免暗部变灰或发生突兀跳变。
curve_mid|主曲线|中间调曲线 主体亮度|curve|curve.中间调|中间调控制点可改变{main}所在的中亮度范围，而不是只看最亮和最暗端。上移提亮、下移压暗；如果{bright}或{shadow}也被牵动，减小幅度。
curve_bright|主曲线|亮调曲线 高光与亮度过渡|curve|curve.高光|用亮调点调整{bright}到中间调的过渡。向下压低、向上提亮；保持连续渐变，并结合剪切警告验证，不能恢复原有纯白信息。
wheel_dark|色轮与分离色调|阴影色轮 暗部色彩 电影感|grading|wheel.0.hue wheel.0.amount|若希望给{shadow}带一点特定颜色，先选色相，再增加少量阴影强度；不要把这些控件当白平衡。观察{main}中同样暗的区域是否染色，强度过高就减弱。
wheel_mid|色轮与分离色调|中间调色轮 中间调染色|grading|wheel.1.hue wheel.1.amount|中间调色轮改变中亮区域的色彩倾向。给{main}设定视觉氛围时先选择色相，再从低强度观察；若{neutral}失真或{color}不自然，降低强度。
wheel_bright|色轮与分离色调|高光色轮 冷暖对比 染色|grading|wheel.2.hue wheel.2.amount|高光色轮适合调整{bright}的色彩氛围，而不是压低亮度。先选目标色相、保守增加强度，检查白衣、灯光和{neutral}是否被染脏；需降低亮度时改用高光滑杆。
sharpen|细节与质感|锐化 清晰 细节边缘 100%|sharpen|detail.sharpness|在100% 查看{detail}，适度提高锐化让已有边缘更明确。出现白边、黑边或噪点增强时回退；锐化不能创造因失焦或运动丢失的真实信息。
noise|细节与质感|噪点 模糊 柔化 过度锐化|effects|detail.sharpness light.shadows|若{shadow}出现颗粒或{detail}有光晕，先减少过度提亮和锐化，必要时可少量柔化。本站没有独立降噪或去运动模糊工具，不承诺恢复细节；不要把刻意胶片颗粒当作噪声。
vignette|细节与质感|暗角 四角太暗 边缘引导|effects|detail.vignette|若边角分散注意力，可以轻度增加暗角来突出{main}；若{border}细节被压黑或边界明显，降低暗角。注意对有用留白与浅色背景的影响。
grain|细节与质感|颗粒 胶片质感 噪声|effects|detail.grain|如用户想要胶片质感，可增加少量颗粒，在100%及最终输出大小比较{detail}；不想要颗粒就复位。它是风格叠加，不是降噪或真实纹理重建。
crop|构图与尺寸|自由裁剪 构图 三分线 留白 比例|composition||若边缘干扰{main}，打开裁剪框重新取景，先确保{border}仍完整，再比较不同留白与输出比例。三分线只是参考；裁剪不自动改善构图，也不应切掉重要内容。
straighten|构图与尺寸|地平线倾斜 水平校正 旋转|crop|crop.tilt|检查{border}中实际应该水平或垂直的结构，朝相反方向小幅校正整体旋转。保留重要边缘；站位透视、广角变形和整体倾斜不是同一问题，本站裁剪不会纠正透视。
mask|蒙版选择|天空 人物 主体 蒙版 羽化 误选|mask|{mask}|需要只改局部时，创建独立蒙版，检查选区是否真正包含{main}或目标区域；沿{detail}核对漏选与误选，使用画笔、擦除和羽化修正。只在确定较准确时再调局部参数。
local_exposure|局部调整|局部曝光 主体提亮 背景不变|mask|{subject_mask} local.exposure|若{main}亮度不合适而周围正常，先限定主体选区，再小幅提高或降低局部曝光。对照{border}和背景，边缘出现亮环或暗带就回退并修正羽化。
local_highlights|局部调整|局部高光 压亮区域 保留其他部分|mask|{bright_mask} local.highlights|若只有{bright}过亮，先圈定这个区域，再降低局部高光；同时对照{main}不应受影响的区域。若已经纯白、没有原始纹理，只能改变亮度不能恢复细节。
local_shadows|局部调整|局部阴影 背光暗处 保持亮背景|mask|{subject_mask} local.shadows|若{shadow}需要更清楚而亮背景正常，限定暗处选区，轻推局部阴影，核对{detail}和相邻区域。暗部噪点过重或发灰时回退。
local_contrast|局部调整|局部对比度 主体分离 局部反差|mask|{subject_mask} local.contrast|如果{main}缺少局部层次而其余画面正常，建立目标蒙版后适度改变局部对比度。观察{bright}与{shadow}交界，避免让选区内细节出现硬边。
local_clarity|局部调整|局部清晰度 纹理 柔化 光晕|mask|{subject_mask} local.clarity|对{detail}使用精确局部选区，增强清晰度可以让局部反差更明显、减弱则可柔化。平滑背景或肤色不宜一概加强；100%观察边缘光晕。
local_temperature|局部调整|局部色温 混合光 冷暖偏色|mask|mask.mode local.temperature|只有{main}附近受不同光线而偏暖或偏冷时，用手动蒙版限定该处，向冷或暖微调。与{neutral}及背景真实环境色比较，不要强制整个场景同色。
local_saturation|局部调整|局部饱和度 同色区域不受影响|mask|{subject_mask} local.saturation|若{color}相关物体颜色不自然但全图颜色正常，先明确蒙版，再局部降低或增强饱和度。保护其它同色物体并检查{detail}是否仍有细腻颜色过渡。
export|输出与复查|导出 JPEG PNG 尺寸 复查 前后对比|export||在导出前用前后对比检查{main}、{border}、剪切及边缘过渡。依据用途选择原尺寸或缩小，JPEG适合照片分享，PNG可避免有损重压缩；本站导出不保留EXIF，输出图不是可编辑原稿。"""


def expanded_notes():
    """Yield stable, deterministic scenarios and topics in source order."""
    scenes = [line.split('|') for line in SCENE_ROWS.splitlines() if line]
    topics = [line.split('|') for line in TOPIC_ROWS.splitlines() if line]
    assert len(scenes) == 40 and len(topics) == 45
    seen_texts = set()
    for name, aliases, main, bright, shadow, neutral, color, band, detail, border, mask, guard in scenes:
        general = name == '通用照片'
        if general:
            color = '已确认需要修正的颜色'
        fields = dict(main=main, bright=bright, shadow=shadow, neutral=neutral,
                      color=color, band=band, detail=detail, border=border, mask=mask,
                      subject_mask='mask.mode' if mask == 'mask.sky' else mask,
                      bright_mask='mask.sky' if mask == 'mask.sky' else 'mask.mode')
        alias_list = [] if general else aliases.split('/')
        for family, category, title, source, tool_pattern, guidance in topics:
            tools = tool_pattern.format(**fields).split()
            # General HSL principle applies to any band, not an assumed orange.
            if general and family in ('hue', 'hsl_saturation', 'hsl_luminance'):
                axis = {'hue': 0, 'hsl_saturation': 1, 'hsl_luminance': 2}[family]
                tools = [f'hsl.{i}.{axis}' for i in range(8)]
            text = guidance.format(**fields)
            # A snow scene is naturally high key; distinguish gray snow from lost texture.
            if name == '雪景' and family == 'underexposure':
                title = title + ' 雪面太灰 雪景发灰 白雪不够白'
                text += ' 若白雪整体偏灰且亮部没有剪切，可增加曝光；雪面有纹理、阴影仍可辨认时停止。'
            if family in ('histogram', 'underexposure', 'overexposure', 'temperature_warm',
                          'temperature_cool', 'clipping', 'crop', 'mask', 'local_exposure'):
                text += '场景提醒：' + guard + '。'
            if family == 'local_highlights' and fields['bright_mask'] == 'mask.sky':
                text += ' 只有确认目标是天空时才使用天空蒙版；若亮区在前景，改用手动画笔。'
            if text in seen_texts:
                text += ' 场景区别：' + guard + '。'
            seen_texts.add(text)
            yield dict(title=name+' · '+title, text=text, source=source, tools=tools,
                       category=category, family=family, scenario=name, aliases=alias_list,
                       derived=True)
