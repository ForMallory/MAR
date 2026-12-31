import unittest
from unittest.mock import patch
import io,json
from teacher import teach, review_changes, complete, MODELS
from knowledge import TOOLS

def snapshot(values,avg):
    return {'adjustments':values,'statsAfter':{'avg':avg,'highClip':0.5,'lowClip':0.3}}
def plan(answer,steps,title='复查'):
    return {'answer':answer,'steps':steps,'title':title,'refs':[]}
def tool(key,tip='小幅调整，观感自然就停。',direction='up',**extra):
    return {'tool':key,'direction':direction,'tip':tip,**extra}
def data():
    return dict(kind='review',question='复查',scene='人像写真',stage='明暗',intent='自然',
                image='data:image/jpeg;base64,/9j/',stats={'avg':149,'highClip':0.2,'lowClip':0.4},
                history=[],smart=True,progress={},adjustments={'current':{'曝光':22,'对比度':4},'masks':[]},
                memory=[snapshot({},128),snapshot({'曝光':12,'对比度':8},139)])
def generate(result):
    return lambda *_:result

class ReviewSemantics(unittest.TestCase):
    def test_actual_deltas_and_chat_not_counted(self):
        d=data();d['memory'].insert(1,{'adjustments':{'曝光':99},'statsAfter':None})
        delta=review_changes(d)
        self.assertEqual(delta['repeatedTools'],['light.contrast','light.exposure'])
        self.assertEqual(delta['parameterDelta']['light.exposure'],{'before':12,'after':22})
        self.assertEqual(delta['statsDelta']['avg'],{'before':139,'after':149,'delta':10})
    def test_reset_to_zero_counts(self):
        d=data();d['adjustments']['current']={}
        self.assertEqual(review_changes(d)['repeatedTools'],['light.contrast','light.exposure'])
        d['adjustments']['current']={'曝光':12,'对比度':8}
        self.assertEqual(review_changes(d)['repeatedTools'],[])
    def test_missing_evidence_stops_generic_repeat(self):
        d=data()
        out=teach(d,generate(plan('继续调整亮度和对比度。',[tool('light.exposure'),tool('light.contrast')])))
        self.assertEqual(out['steps'],[])
        self.assertEqual(out['policy'],'review_guard')
        self.assertIn('重复推荐缺少',out['answer'])
        self.assertIn('139→149/255',out['answer'])
    def test_empty_or_vague_evidence_rejected(self):
        for evidence in [{},{'region':'画面','issue':'亮度仍然不足','observation':'还是需要继续调整亮度'}]:
            out=teach(data(),generate(plan('继续调整。',[tool('light.exposure',evidence=evidence)])))
            self.assertEqual(out['steps'],[])
            self.assertEqual(out['policy'],'review_guard')
    def test_concrete_repeat_passes(self):
        evidence={'region':'人物脸颊','issue':'暗部纹理仍然不足','observation':'鼻翼旁的阴影与衣领暗部仍连成一片'}
        out=teach(data(),generate(plan('背景亮度已回升，脸颊暗部仍需细调。',[tool('light.exposure',evidence=evidence)])))
        self.assertEqual(out['steps'][0]['tool'],'light.exposure')
        self.assertIn('人物脸颊',out['steps'][0]['tip'])
        self.assertIn('鼻翼旁',out['steps'][0]['tip'])
        self.assertIn('139→149/255',out['answer'])
        self.assertNotIn('policy',out)
    def test_switch_and_stop(self):
        for steps in [[],[tool('color.vibrance')]]:
            out=teach(data(),generate(plan('明暗已经改善，可以保留或微调色彩。',steps)))
            self.assertEqual(len(out['steps']),len(steps))
            self.assertNotIn('policy',out)
    def test_hard_numeric_gate_blocks(self):
        for bad_text in ['曝光必须精确调到 +37，否则继续复查。','对比度必须+30。','调整到50才停。','必须设置为20。']:
            out=teach(data(),generate(plan(bad_text,[tool('color.vibrance')])))
            self.assertEqual(out['policy'],'review_guard',bad_text)
        for optional in ['平均亮度从139变为149。','可以先试+10，观察自然即可，不需要精确达标。']:
            out=teach(data(),generate(plan(optional,[tool('color.vibrance')])))
            self.assertEqual(len(out['steps']),1,optional)
        out=teach(data(),generate(plan('建议微调。',[tool('color.vibrance','必须调到37才停。')])))
        self.assertEqual(out['steps'],[])
    def test_mask_perfection_blocks_but_coarse_is_allowed(self):
        out=teach(data(),generate(plan('发丝必须全部精确扣出才能继续。',[tool('mask.person',direction='select'),tool('local.shadows')])))
        self.assertEqual(out['policy'],'review_guard')
        out=teach(data(),generate(plan('粗略遮罩覆盖主体即可，发丝不需要精确扣出。',[tool('mask.person','大体覆盖主体即可；智能蒙版羽化或手动修边。',direction='select'),tool('local.shadows','降低强度，效果自然就停。')])))
        self.assertEqual([s['index'] for s in out['steps']],['person',48])
    def test_compact_payload_retains_review_guard_context(self):
        d=data();ctx={k:v for k,v in d.items() if k not in ('image','smart')}
        ctx['reviewChanges']=review_changes(ctx)
        payload=[]
        def capture(req,timeout):
            payload.append(json.loads(req.data))
            return io.BytesIO(json.dumps({'choices':[{'message':{'content':json.dumps(plan('完成',[]))}}]}).encode())
        with patch('teacher.urlopen',capture):
            complete(ctx,[],set(TOOLS),d['image'],MODELS[-1])
        content=payload[0]['messages'][-1]['content'][1]['text']
        c=json.loads(content.split(' 用户数据：',1)[1])
        self.assertEqual(c['reviewChanges']['repeatedTools'],['light.contrast','light.exposure'])
        self.assertEqual(len(c['memory']),2)
        self.assertEqual(c['stats']['highClip'],0.2)
if __name__=='__main__':unittest.main()

