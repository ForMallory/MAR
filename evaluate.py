"""Offline by default. With explicit opt-in, send test JPEG thumbnails twice for comparison."""
import argparse
import base64
import json
from pathlib import Path
from knowledge import retrieve
from teacher import KEY,teach
from test_teacher import CASES


def evaluate(folder=None):
    for i,(query,expected) in enumerate(CASES,1):
        rows=retrieve(query)
        hit=any(expected in r['tools'] for r in rows)
        print(json.dumps(dict(case=i,query=query,expected=expected,hit=hit,
                              top5=[r['id'] for r in rows]),ensure_ascii=False))
        if folder is None: continue
        photo=folder/f'{i:02d}.jpg'
        if not photo.exists(): continue
        raw=photo.read_bytes()
        if len(raw)>900000 or not raw.startswith(b'\xff\xd8\xff') or b'Exif\x00\x00' in raw:
            raise ValueError('请使用无 EXIF 且小于 900 KB 的 JPEG 测试图')
        payload=dict(kind='analyze',stats={},smart=True,intent=query,
                     image='data:image/jpeg;base64,'+base64.b64encode(raw).decode())
        for rag in (False,True):
            record=dict(case=i,rag=rag,unsupported=None,expectedTool=expected)
            try:
                result=teach(payload,use_rag=rag)
                record.update(valid=True,result=result,matched=any(s['tool']==expected for s in result['steps']))
            except (RuntimeError,ValueError) as exc:
                record.update(valid=False,error=str(exc))
            print(json.dumps(record,ensure_ascii=False),flush=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--send-test-jpegs',type=Path)
    args=parser.parse_args()
    if args.send_test_jpegs and not KEY:
        parser.error('缺少 ZHIPU_API_KEY')
    evaluate(args.send_test_jpegs)

