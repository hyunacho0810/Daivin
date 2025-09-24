import re

_EXAM_ID_RE = re.compile(r"exam:([A-Za-z0-9_\-]+)")


def extract_exam_id(refs) -> str | None:
    if not refs:
        return None
    for tag in refs:
        try:
            if isinstance(tag, str):
                m = _EXAM_ID_RE.search(tag)
                if m:
                    return m.group(1)
            elif isinstance(tag, dict):
                val = tag.get("exam_id") or tag.get("id")
                if isinstance(val, str) and val:
                    return val
        except Exception:
            continue
    return None


