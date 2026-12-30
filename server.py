"""Production entry: uvicorn server:app --host 127.0.0.1 --port 8000"""
import asyncio
import logging
from anyio import fail_after

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, FileResponse, Response
from starlette.concurrency import run_in_threadpool
from mask_inference import infer_mask, MASK_INPUT_BYTES, MODEL_PATH
from app import ROOT, CONFIG, PUBLIC
from teacher import MAX_BODY, dispatch

app=FastAPI(docs_url=None,redoc_url=None,openapi_url=None)
mask_slots=asyncio.Semaphore(1)
mask_capacity=asyncio.BoundedSemaphore(3)
teach_capacity=asyncio.BoundedSemaphore(2)


@app.get('/api/config')
def config():
    return JSONResponse(dict(CONFIG,mask=MODEL_PATH.is_file()),headers={'Cache-Control':'no-store'})


@app.post('/api/teach')
async def teach(request:Request):
    if request.headers.get('content-type','').split(';')[0]!='application/json':
        return Response(status_code=415)
    if teach_capacity.locked():
        return Response(status_code=429)
    async with teach_capacity:
        try:
            body=await asyncio.wait_for(read_body(request,MAX_BODY),timeout=10)
        except asyncio.TimeoutError:
            return Response(status_code=408)
        if body is None:
            return Response(status_code=413)
        status,result=await run_in_threadpool(dispatch,body)
    return JSONResponse(result,status_code=status,headers={'Cache-Control':'no-store'})


@app.post('/api/mask')
async def mask(request:Request):
    if request.headers.get('content-type','').split(';')[0]!='application/octet-stream':
        return Response(status_code=415)
    # No await between the capacity check and immediate acquisition.
    if mask_capacity.locked():
        return Response(status_code=429,headers={'Retry-After':'5'})
    async with mask_capacity:
        try:
            with fail_after(12):
                await mask_slots.acquire()
        except TimeoutError:
            return Response(status_code=429,headers={'Retry-After':'5'})
        try:
            return await process_mask(request)
        finally:
            mask_slots.release()


async def process_mask(request:Request):
    try:
        body=await asyncio.wait_for(read_body(request,MASK_INPUT_BYTES),timeout=10)
    except asyncio.TimeoutError:
        return Response(status_code=408)
    if body is None or len(body)!=MASK_INPUT_BYTES:
        return Response(status_code=413)
    if await request.is_disconnected():
        return Response(status_code=499)
    try:
        labels,width,height=await run_in_threadpool(infer_mask,body)
    except FileNotFoundError:
        return JSONResponse({'error':'mask model is not installed'},status_code=503)
    except Exception:
        logging.exception('Mask inference failed')
        return JSONResponse({'error':'mask inference failed'},status_code=503)
    return Response(labels,media_type='application/octet-stream',headers={
        'Cache-Control':'no-store','X-Mask-Width':str(width),'X-Mask-Height':str(height)
    })


async def read_body(request:Request,limit:int):
    body=bytearray()
    async for part in request.stream():
        if len(body)+len(part)>limit:
            return None
        body.extend(part)
    return body


@app.get('/')
@app.get('/{name}')
def asset(name:str='index.html'):
    if name not in PUBLIC:
        return Response(status_code=404)
    return FileResponse(ROOT/name,media_type=PUBLIC[name])

