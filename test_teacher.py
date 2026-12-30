import unittest
import json
import io
import app
from unittest.mock import patch
from knowledge import TOOLS, NOTES, SOURCES, retrieve
from teacher import teach, validate, dispatch

CASES=[
 ('天空太白，别动脸','mask.sky'),('逆光人像 人脸太黑','local.shadows'),
 ('白平衡偏黄','wb.temperature'),('照片模糊','detail.sharpness'),
 ('地平线歪','crop.tilt'),('皮肤质感','local.clarity'),
 ('蓝天层次','hsl.5.2'),('黑色服装','light.shadows'),
 ('树叶荧光 绿色植物','hsl.3.1'),('暗部噪点','light.shadows'),
 ('美食摄影 白盘','wb.temperature'),('演示汇报','detail.sharpness')]
DATA=dict(kind='analyze',stats={'avg':130},image='data:image/jpeg;base64,/9j/',smart=True,intent=CASES[0][0])
MASK=dict(tool='mask.sky',direction='select',tip='检查选区')
HIGH=dict(tool='local.highlights',direction='down',tip='观察云纹')
PLAN=dict(answer='天空过亮',steps=[MASK,HIGH])


class TestTeacher(unittest.TestCase):
    def test_catalog(self):
        self.assertEqual(len(NOTES),2012)
        self.assertEqual(len({row["id"] for row in NOTES}),2012)
        self.assertEqual(len({(row["title"],row["text"]) for row in NOTES}),2012)
        self.assertEqual(sorted(v['index'] for v in TOOLS.values() if isinstance(v['index'],int)),list(range(66)))
        for row in NOTES:
            self.assertIn(row['source'],SOURCES)
            self.assertTrue(set(row['tools'])<=TOOLS.keys())

    def test_search(self):
        hits=0
        for query,key in CASES:
            found=any(key in row['tools'] for row in retrieve(query))
            if not found: print('miss:',query,key)
            hits+=found
        print('Hit@5:',hits,'/',len(CASES))
        self.assertGreaterEqual(hits,10)

    def test_expanded_scenarios(self):
        derived=[row for row in NOTES if row.get('derived')]
        self.assertEqual(len(derived),1800)
        self.assertEqual(len({row['text'] for row in derived}),1800)
        self.assertEqual(len({row['scenario'] for row in derived}),40)
        self.assertEqual(len({row['family'] for row in derived}),45)
        cases=[
            ('雪景白色雪面太灰','light.exposure','雪景'),
            ('咖啡杯颜色偏黄','wb.temperature','咖啡茶饮'),
            ('霓虹招牌太艳','color.saturation','霓虹街景'),
            ('宠物毛发太模糊','detail.sharpness','宠物照片'),
            ('森林绿色叶片饱和度太高','hsl.3.1','森林绿植'),
            ('海边地平线倾斜','crop.tilt','海岸沙滩'),
            ('夜景灯牌亮部死白','light.highlights','城市夜景'),
            ('窗光人像脸暗但窗户正常','local.shadows','窗光人像'),
            ('白底商品边缘不清楚','light.whites','白底商品'),
            ('文档文字导出 PNG',None,'文档文字'),
            ('花卉红色过艳','hsl.0.1','花卉'),
            ('沙丘画面发灰反差不足','light.contrast','沙漠')]
        for query,key,scene in cases:
            with self.subTest(query=query):
                rows=retrieve(query)
                self.assertTrue(any(row.get('scenario')==scene for row in rows))
                self.assertTrue(any(key in row['tools'] if key else row.get('family')=='export'
                                    for row in rows))
                families=[row['family'] for row in rows if row.get('family')]
                self.assertEqual(len(families),len(set(families)))
        self.assertFalse(any(row.get('scenario') not in (None,'通用照片')
                             for row in retrieve('高光')))
        allowed={'light.highlights','light.exposure'}
        self.assertTrue(all(set(row['tools'])<=allowed for row in retrieve('夜景 高光',allowed)))
        self.assertIn('M137',[row['id'] for row in retrieve('天空太白，别动脸')])

    def test_repair_teaching(self):
        from teacher import requested_tools
        self.assertEqual(requested_tools('打开修复画笔'),{'repair.brush'})
        self.assertTrue(any('repair.brush' in r['tools'] for r in retrieve('照片有灰尘污点怎么修复')))
        plan=dict(answer='去除小污点',steps=[dict(tool='repair.brush',direction='select',tip='选择干净邻近纹理并短涂，边缘自然就停')])
        result=validate(plan,TOOLS,[],'analyze')
        self.assertEqual(result['steps'][0]['index'],'repair')
        for direction in ['up','down']:
            with self.assertRaises(ValueError):
                validate(dict(plan,steps=[dict(plan['steps'][0],direction=direction)]),TOOLS,[],'analyze')
        with self.assertRaises(ValueError):
            validate(dict(plan,steps=[plan['steps'][0],dict(HIGH)]),TOOLS,[],'analyze')
        self.assertEqual(teach(dict(DATA,smart=False),lambda *args:plan)['steps'][0]['index'],'repair')

    def test_pipeline(self):
        for enabled in (True,False):
            def fake(context,notes,allowed,image):
                self.assertEqual(bool(notes),enabled)
                return dict(PLAN,refs=['M137','fake'])
            answer=teach(DATA,fake,enabled)
            self.assertEqual([s['index'] for s in answer['steps']],['sky',47])
            self.assertEqual(len(answer['refs']),int(enabled))

    def test_guards(self):
        for steps in [[HIGH],[MASK],[dict(HIGH,tool='run')],[MASK,dict(HIGH,direction='bad')]]:
            with self.assertRaises(ValueError):
                validate(dict(PLAN,steps=steps),TOOLS,[],'analyze')
        with self.assertRaises(RuntimeError):
            teach(dict(DATA,smart=False),lambda *args:PLAN)
        with self.assertRaises(ValueError):
            teach(dict(DATA,kind='chat'))
        with patch('teacher.KEY',''):
            self.assertEqual(dispatch(b'{}')[0],503)


    def test_provider_errors(self):
        from urllib.error import HTTPError, URLError
        cases = [
            (HTTPError('https://example.invalid',401,'secret',{},io.BytesIO(
                b'{"error":{"code":"1002","message":"secret"}}')),
             dict(error='provider_http',status=401,code='1002')),
            (URLError(TimeoutError()),dict(error='timeout')),
            (json.JSONDecodeError('bad','secret',0),dict(error='invalid_json'))]
        for failure, expected in cases:
            with patch('teacher.KEY','dummy'), patch('teacher.urlopen',side_effect=failure):
                self.assertEqual(dispatch(b'{"kind":"chat"}'),(502,expected))

    def test_chat_handoff(self):
        from teacher import MODELS, requested_tools
        data=dict(kind='chat',question='直接进入色彩优化阶段',progress={'step':2},memory=['风景'])
        step=dict(tool='color.vibrance',direction='up',tip='增强较淡颜色，保留云层细节')
        plan=dict(answer='让背景的色彩更清晰',steps=[step])
        with patch('teacher.complete',side_effect=[TimeoutError(),dict(answer=data['question'],steps=[]),plan]) as call:
            out=teach(data)
            self.assertEqual([c.args[4] for c in call.call_args_list],list(MODELS))
            self.assertEqual(call.call_args.args[0]['memory'],['风景'])
            self.assertEqual(out['steps'][0]['index'],12)
            self.assertIn('回退',out['steps'][0]['tip'])
        self.assertEqual(len(validate(dict(plan,steps=[step,dict(step,direction='down')]),TOOLS,[],'chat')['steps']),1)
        self.assertEqual(requested_tools('打开自然饱和度'),{'color.vibrance'})
        for q in ['为什么要这么调','不要切换阶段']:
            self.assertFalse(teach(dict(data,question=q),lambda *args:plan)['steps'])

    def test_no_auth_retry(self):
        from urllib.error import HTTPError
        with patch('teacher.complete',side_effect=HTTPError('x',401,'',{},io.BytesIO())) as call:
            with self.assertRaises(RuntimeError):
                teach(DATA)
            self.assertEqual(call.call_count,1)

    def test_http_offline(self):
        # In-memory HTTP request through the actual preview handler.
        class Socket:
            def makefile(self,*args):
                return io.BytesIO(self.request)

            def sendall(self,chunk):
                self.output.extend(chunk)

        def exchange(path, payload=None):
            sock=Socket()
            sock.output=bytearray()
            body=json.dumps(payload).encode() if payload else b''
            method='POST' if body else 'GET'
            sock.request=(f'{method} {path} HTTP/1.0\r\nContent-Type: application/json\r\n'
                          f'Content-Length: {len(body)}\r\n\r\n').encode()+body
            app.Site(sock,('127.0.0.1',0),None)
            return sock.output.split(b'\r\n\r\n',1)

        self.assertIn(b'404',exchange('/.env.example')[0])
        self.assertIn(b'200',exchange('/mentor.js')[0])
        self.assertIn(b'200',exchange('/repair.js')[0])
        upstream=dict(choices=[dict(message=dict(content=json.dumps(PLAN)))])
        with patch('teacher.KEY','dummy'), patch('teacher.urlopen',return_value=io.BytesIO(json.dumps(upstream).encode())) as send:
            status,data=exchange('/api/teach',DATA)
            self.assertIn(b'200',status)
            self.assertEqual(json.loads(data)['steps'][1]['index'],47)
            body=json.loads(send.call_args.args[0].data)
            self.assertEqual(body['messages'][1]['content'][0]['image_url']['url'],DATA['image'])
            self.assertIn('天空太白',body['messages'][0]['content'])


if __name__=='__main__':
    unittest.main()
