"""One-time local configuration for MAR."""
import os
from getpass import getpass
from pathlib import Path

ENV = Path(__file__).with_name('.env')


def read_key():
    key = os.getenv('ZHIPU_API_KEY', '').strip()
    if key:
        return key
    if ENV.is_file():
        for line in ENV.read_text(encoding='utf-8-sig').splitlines():
            name, _, value = line.partition('=')
            if name.strip() == 'ZHIPU_API_KEY':
                return value.strip().strip('"').strip("'")
    return ''


if __name__ == '__main__':
    if ENV.exists():
        raise SystemExit('已有 .env，请直接编辑其中的 ZHIPU_API_KEY 并重启服务。')
    key = os.getenv('ZHIPU_API_KEY', '').strip() or getpass('智谱 API Key（输入不显示）: ').strip()
    if not key or not key.isascii() or not key.isprintable() or ' ' in key:
        raise SystemExit('密钥为空或含非法字符，未保存。')
    with os.fdopen(os.open(ENV, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), 'w') as f:
        f.write('ZHIPU_API_KEY=' + key + '\n')
    print('已保存至项目本地 .env。请勿上传此文件。')
