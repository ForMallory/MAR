"""Bounded CPU inference for the quantized SegFormer smart-mask model."""
from pathlib import Path
import threading

import numpy as np
import onnxruntime as ort

ROOT = Path(__file__).resolve().parent
MODEL_PATH = ROOT / "models" / "segformer-b0" / "model_quantized.onnx"
MASK_SIDE = 512
MASK_INPUT_BYTES = MASK_SIDE * MASK_SIDE * 3
_session = None
_session_lock = threading.Lock()


def _get_session():
    global _session
    if _session is None:
        with _session_lock:
            if _session is None:
                if not MODEL_PATH.is_file():
                    raise FileNotFoundError(MODEL_PATH)
                options = ort.SessionOptions()
                options.intra_op_num_threads = 1
                options.inter_op_num_threads = 1
                options.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
                options.enable_mem_pattern = False
                _session = ort.InferenceSession(
                    str(MODEL_PATH), sess_options=options,
                    providers=["CPUExecutionProvider"],
                )
    return _session


def infer_mask(rgb_bytes):
    if len(rgb_bytes) != MASK_INPUT_BYTES:
        raise ValueError("expected a 512x512 RGB image")
    rgb = np.frombuffer(rgb_bytes, dtype=np.uint8).reshape(MASK_SIDE, MASK_SIDE, 3)
    image = rgb.astype(np.float32) / 255.0
    mean = np.asarray([0.485, 0.456, 0.406], dtype=np.float32)
    std = np.asarray([0.229, 0.224, 0.225], dtype=np.float32)
    tensor = np.ascontiguousarray(((image - mean) / std).transpose(2, 0, 1)[None])
    session = _get_session()
    output = session.run(None, {session.get_inputs()[0].name: tensor})[0]
    logits = np.asarray(output)
    if logits.ndim != 4 or logits.shape[0] != 1:
        raise RuntimeError("unexpected SegFormer output shape")
    labels = np.argmax(logits[0], axis=0).astype(np.uint8, copy=False)
    height, width = labels.shape
    return labels.tobytes(), width, height
