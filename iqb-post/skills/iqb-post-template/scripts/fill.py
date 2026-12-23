"""Isi halaman IQB Post tanpa Node. Pakai: python3 fill.py doc.json keluar.html

doc.json: {"kind": "post"|"brand", "lang": "id", "brand": {...}, "post": {...} atau "guide": {...},
           "files": {"foto.jpg": "path/foto.jpg", "brand:logo.png": "path/logo.png"}}
Dengan "from": "guideline.html", brand dan foto brand diambil dari file itu.
"""
import base64, html, json, mimetypes, pathlib, re, sys

ASSETS = pathlib.Path(__file__).resolve().parent.parent / "assets"


def tag(name):
    return f'<script type="application/json" id="{name}">'


def block(text, name):
    start = text.index(tag(name)) + len(tag(name))
    return json.loads(text[start:text.index("</script>", start)])


def embed(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")


def main(source, target):
    source = pathlib.Path(source)
    doc = json.loads(source.read_text("utf-8"))
    files, raw = {}, []
    if "from" in doc:
        old = (source.parent / doc.pop("from")).read_text("utf-8")
        data = block(old, "iqb-data")
        files = block(old, "iqb-files")
        raw = data.get("raw", [])
        doc = {**{k: data[k] for k in ("lang", "brand", "templates", "guide", "post") if k in data}, **doc}
    for key, path in doc.pop("files", {}).items():
        path = source.parent / path
        kind = mimetypes.guess_type(path.name)[0]
        if kind not in ("image/jpeg", "image/png", "image/webp", "image/svg+xml"):
            sys.exit(f"ERROR: {path}: use JPG, PNG, WebP or SVG.")
        files[key] = f"data:{kind};base64,{base64.b64encode(path.read_bytes()).decode()}"
        raw.append(key)

    if doc["kind"] == "post":
        doc.pop("guide", None)
        known = {t["id"]: t for t in json.loads((ASSETS / "templates.json").read_text("utf-8")) + doc.get("templates", [])}
        post = doc["post"]
        for key in ("id", "title", "slides"):
            if not post.get(key):
                sys.exit(f'ERROR: post needs "{key}".')
        post = {"status": "draf", "date": None, "caption": "", "scheduled": None, "createdAt": "2000-01-01T00:00:00Z", "updatedAt": "2000-01-01T00:00:00Z", **post, "brandId": doc["brand"]["id"]}
        for n, slide in enumerate(post["slides"], 1):
            template = known.get(slide["template"]) or sys.exit(f'ERROR: slide {n}: no template "{slide["template"]}".')
            wrong = set(slide.get("text", {})) - {f["key"] for f in template["fields"]}
            if wrong:
                sys.exit(f"ERROR: slide {n}: no text field {sorted(wrong)}.")
            slide.setdefault("id", f"s{n}")
            for key, empty in (("text", {}), ("options", {}), ("inset", None), ("photos", [])):
                slide.setdefault(key, empty)
            slide["photos"] = [{"transparent": False, "x": 50, "y": 50, "zoom": 1, **(p if isinstance(p, dict) else {"src": p})} for p in slide["photos"]]
            for photo in slide["photos"]:
                if photo["src"] not in files:
                    sys.exit(f'ERROR: slide {n}: photo "{photo["src"]}" is not in "files". Available: {", ".join(files) or "none"}')
        doc["post"] = post
        title = post["title"]
    else:
        doc.pop("post", None)
        lists = ("products", "voice", "say", "avoid", "captions", "claimsAllowed", "claimsForbidden", "cta", "hashtags", "sources")
        doc["guide"] = {"summary": "", "audience": "", **{k: [] for k in lists}, **doc.get("guide", {})}
        brand = {"handle": "@namaakun", "logo": None, "uppercase": False, "highlightStyle": "warna", **doc["brand"]}
        brand.setdefault("assets", [{"src": k[6:], "transparent": False} for k in files if k.startswith("brand:")])
        doc["brand"] = brand
        title = f'Brand {brand["name"]}'

    doc = {"v": 1, "lang": "id", "rev": 1, **doc, **({"raw": sorted(set(raw))} if raw else {})}
    page = (ASSETS / "shell.html").read_text("utf-8")
    page = re.sub(r"<title>.*?</title>", lambda _: f"<title>{html.escape(title)}</title>", page, count=1)
    page = page.replace(tag("iqb-data") + "null", tag("iqb-data") + embed(doc), 1)
    page = page.replace(tag("iqb-files") + "{}", tag("iqb-files") + embed(files), 1)
    pathlib.Path(target).write_text(page, "utf-8")
    print(f"Wrote {target}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(*sys.argv[1:])
