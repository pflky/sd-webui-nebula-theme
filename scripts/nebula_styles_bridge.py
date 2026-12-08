# Nebula Theme — expose Forge's real style database + extract_styles_from_prompt to the client.
# PNG metadata does not store style *names*; styles are expanded into the prompt at generate time.
# Matching must use shared.prompt_styles (same as stock PNG Info → Send).

from __future__ import annotations

import gradio as gr
from fastapi import Body, FastAPI
from fastapi.responses import JSONResponse

from modules import script_callbacks, shared


def _style_list():
    out = []
    try:
        styles = getattr(shared.prompt_styles, "styles", {}) or {}
    except Exception:
        styles = {}
    for name, st in styles.items():
        if not name:
            continue
        n = str(name)
        if n.startswith("---") or "----" in n:
            continue
        if n.lower().strip() in ("none",):
            continue
        prompt = getattr(st, "prompt", None)
        if prompt is None:
            prompt = getattr(st, "text", "") or ""
        neg = getattr(st, "negative_prompt", None)
        if neg is None:
            neg = ""
        out.append(
            {
                "name": n,
                "prompt": prompt or "",
                "negative_prompt": neg or "",
            }
        )
    return out


def _extract(prompt: str, negative: str):
    prompt = prompt or ""
    negative = negative or ""
    try:
        found, pos, neg = shared.prompt_styles.extract_styles_from_prompt(prompt, negative)
        return {
            "styles": list(found or []),
            "prompt": pos if pos is not None else prompt,
            "negative": neg if neg is not None else negative,
        }
    except Exception as e:
        return {"styles": [], "prompt": prompt, "negative": negative, "error": str(e)}


def on_app_started(_demo: gr.Blocks, app: FastAPI):
    @app.get("/nebula/prompt-styles")
    async def nebula_prompt_styles():
        return JSONResponse(_style_list())

    @app.post("/nebula/extract-styles")
    async def nebula_extract_styles(body: dict = Body(default={})):
        prompt = body.get("prompt") or body.get("positive") or ""
        negative = body.get("negative") or body.get("negative_prompt") or ""
        return JSONResponse(_extract(str(prompt), str(negative)))


script_callbacks.on_app_started(on_app_started)
