"""Download the quantized SegFormer ONNX weights on the Linux server."""
from hashlib import sha256
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent
DEST = ROOT / "models" / "segformer-b0" / "model_quantized.onnx"
URL = "https://huggingface.co/Xenova/segformer-b0-finetuned-ade-512-512/resolve/main/onnx/model_quantized.onnx"
EXPECTED_SHA256 = "9a98d6daf3d926869ab8cc4c2ed7374a2bc23b889bb7ca3b0915d15e3c4756bb"


def main():
    DEST.parent.mkdir(parents=True, exist_ok=True)
    temporary = DEST.with_suffix(".onnx.part")
    digest = sha256()
    print(f"Downloading model to {DEST}", flush=True)
    try:
        with urlopen(URL, timeout=60) as response, temporary.open("wb") as output:
            while True:
                chunk = response.read(1024 * 1024)
                if not chunk:
                    break
                output.write(chunk)
                digest.update(chunk)
        actual = digest.hexdigest()
        if actual != EXPECTED_SHA256:
            raise RuntimeError(f"SHA-256 mismatch: {actual}")
        temporary.replace(DEST)
    finally:
        temporary.unlink(missing_ok=True)
    print(f"Model ready; SHA-256 verified: {EXPECTED_SHA256}", flush=True)


if __name__ == "__main__":
    main()
