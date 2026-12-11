"""
Nebula LoRA bridge — applies chip tags server-side when "hide tags" is enabled.

Hidden Gradio textboxes (positive + negative, per tab) are kept in sync by
javascript/nebula_lora_chips.js. On generate, this AlwaysVisible script merges
those tags into p.prompt / p.negative_prompt so the visible fields stay clean.
"""

from __future__ import annotations

import re

import gradio as gr
import modules.scripts as scripts
from modules import shared


LORA_RE = re.compile(r"<lora:[^>]+>", re.IGNORECASE)


def _merge(prompt: str, tags: str) -> str:
    prompt = prompt or ""
    tags = (tags or "").strip()
    if not tags:
        return prompt
    if LORA_RE.search(prompt):
        return prompt
    if tags in prompt:
        return prompt
    return (prompt.rstrip() + " " + tags).strip()


class Script(scripts.Script):
    def title(self):
        return "Nebula LoRA bridge"

    def show(self, is_img2img):
        return scripts.AlwaysVisible

    def ui(self, is_img2img):
        suffix = "img2img" if is_img2img else "txt2img"
        pos = gr.Textbox(
            value="",
            visible=False,
            elem_id=f"nebula_lora_tags_{suffix}",
            elem_classes=["nebula-lora-tags-bridge"],
            label=f"nebula_lora_tags_{suffix}",
            lines=1,
            max_lines=2,
            interactive=True,
        )
        neg = gr.Textbox(
            value="",
            visible=False,
            elem_id=f"nebula_lora_tags_{suffix}_neg",
            elem_classes=["nebula-lora-tags-bridge"],
            label=f"nebula_lora_tags_{suffix}_neg",
            lines=1,
            max_lines=2,
            interactive=True,
        )
        return [pos, neg]

    def process(self, p, tags_pos, tags_neg):
        try:
            if getattr(shared.opts, "nebula_chips_enabled", True) is False:
                return
        except Exception:
            pass

        try:
            hide = bool(getattr(shared.opts, "nebula_chips_hide_tags", True))
        except Exception:
            hide = False

        if not hide:
            return

        tags_pos = (tags_pos or "").strip()
        tags_neg = (tags_neg or "").strip()

        if tags_pos:
            p.prompt = _merge(getattr(p, "prompt", "") or "", tags_pos)
            if hasattr(p, "all_prompts") and p.all_prompts:
                p.all_prompts = [_merge(pr, tags_pos) for pr in p.all_prompts]
            if hasattr(p, "hr_prompt") and getattr(p, "hr_prompt", None):
                p.hr_prompt = _merge(p.hr_prompt, tags_pos)

        if tags_neg:
            p.negative_prompt = _merge(getattr(p, "negative_prompt", "") or "", tags_neg)
            if hasattr(p, "all_negative_prompts") and p.all_negative_prompts:
                p.all_negative_prompts = [_merge(pr, tags_neg) for pr in p.all_negative_prompts]
            if hasattr(p, "hr_negative_prompt") and getattr(p, "hr_negative_prompt", None):
                p.hr_negative_prompt = _merge(p.hr_negative_prompt, tags_neg)
