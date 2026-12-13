#!/usr/bin/env python3
"""Static checks for the generated Jekyll site. No files are modified."""
from __future__ import annotations

import posixpath
import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

import tinycss2

SITE = Path(sys.argv[1] if len(sys.argv) > 1 else "_site").resolve()
CONFIG = Path("_config.yml")
BASEURL = ""
if CONFIG.exists():
    match = re.search(r"^\s*baseurl:\s*[\"']?([^\"'\s#]+)", CONFIG.read_text(encoding="utf-8"), re.M)
    if match:
        BASEURL = match.group(1).rstrip("/")

errors: list[str] = []
warnings: list[str] = []
html_ids: dict[Path, set[str]] = {}
html_files = sorted(SITE.rglob("*.html")) if SITE.exists() else []

class SiteParser(HTMLParser):
    def __init__(self, path: Path):
        super().__init__(convert_charrefs=True)
        self.path = path
        self.ids: set[str] = set()
        self.seen: set[str] = set()
        self.idrefs: list[tuple[str, str]] = []
        self.links: list[tuple[str, str]] = []
        self.style_blocks: list[str] = []
        self.inline_styles: list[str] = []
        self._in_style = False
        self._style_parts: list[str] = []

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        ident = values.get("id")
        if ident:
            if ident in self.seen:
                errors.append(f"{self.path.relative_to(SITE)}: duplicate id={ident!r}")
            self.seen.add(ident)
            self.ids.add(ident)
        for attr in ("for", "form", "list", "headers", "aria-labelledby", "aria-describedby", "aria-errormessage", "aria-controls", "aria-owns", "aria-activedescendant", "aria-details", "aria-flowto"):
            value = values.get(attr)
            if value:
                self.idrefs.extend((attr, token) for token in value.split())
        if tag.lower() == "img" and "alt" not in values:
            errors.append(f"{self.path.relative_to(SITE)}: img without alt attribute")
        for attr in ("href", "src", "poster"):
            value = values.get(attr)
            if value:
                self.links.append((attr, value))
        srcset = values.get("srcset")
        if srcset and "data:" not in srcset:
            for candidate in srcset.split(","):
                parts = candidate.strip().split()
                if parts:
                    self.links.append(("srcset", parts[0]))
        if values.get("style"):
            self.inline_styles.append(values["style"])
        if tag.lower() == "style":
            self._in_style = True
            self._style_parts = []

    def handle_endtag(self, tag):
        if tag.lower() == "style" and self._in_style:
            self.style_blocks.append("".join(self._style_parts))
            self._in_style = False
            self._style_parts = []

    def handle_data(self, data):
        if self._in_style:
            self._style_parts.append(data)

def local_target(raw_url: str, source_file: Path) -> tuple[Path | None, str]:
    value = raw_url.strip()
    if not value or value.startswith("#"):
        return source_file, value[1:] if value.startswith("#") else ""
    parsed = urlsplit(value)
    if parsed.scheme or parsed.netloc:
        return None, ""
    raw_path = unquote(parsed.path)
    if not raw_path:
        return source_file, unquote(parsed.fragment)
    if raw_path.startswith("/"):
        if BASEURL and (raw_path == BASEURL or raw_path.startswith(BASEURL + "/")):
            raw_path = raw_path[len(BASEURL):] or "/"
        candidate = SITE / raw_path.lstrip("/")
    else:
        candidate = source_file.parent / raw_path
    normalized = Path(posixpath.normpath(str(candidate)))
    try:
        normalized.relative_to(SITE)
    except ValueError:
        return None, ""
    if raw_path.endswith("/") or (normalized.exists() and normalized.is_dir()):
        normalized = normalized / "index.html"
    elif not normalized.exists() and not normalized.suffix:
        if normalized.with_suffix(".html").exists():
            normalized = normalized.with_suffix(".html")
        elif (normalized / "index.html").exists():
            normalized = normalized / "index.html"
    return normalized, unquote(parsed.fragment)

def check_url(raw_url: str, source_file: Path, label: str):
    target, fragment = local_target(raw_url, source_file)
    if target is None:
        return
    if not target.exists() or not target.is_file():
        errors.append(f"{label}: missing local target {raw_url!r}")
        return
    if fragment and target.suffix.lower() == ".html" and target in html_ids:
        if fragment not in html_ids[target]:
            errors.append(f"{label}: missing fragment #{fragment} in {target.relative_to(SITE)}")

def walk_css_rules(rules, label: str):
    nested_at_rules = {"media", "supports", "container", "layer", "document", "scope",
                       "keyframes", "-webkit-keyframes"}
    for rule in rules:
        if rule.type == "error":
            errors.append(f"{label}: CSS parse error: {rule.message} (line {rule.source_line})")
            continue
        content = getattr(rule, "content", None)
        if content is None:
            continue
        if rule.type == "at-rule":
            if rule.lower_at_keyword in nested_at_rules:
                walk_css_rules(tinycss2.parse_rule_list(content, skip_whitespace=True, skip_comments=True), label)
            else:
                declarations = tinycss2.parse_declaration_list(content, skip_whitespace=True, skip_comments=True)
                for item in declarations:
                    if item.type == "error":
                        errors.append(f"{label}: CSS parse error: {item.message} (line {item.source_line})")
        elif rule.type == "qualified-rule":
            declarations = tinycss2.parse_declaration_list(content, skip_whitespace=True, skip_comments=True)
            for item in declarations:
                if item.type == "error":
                    errors.append(f"{label}: CSS parse error: {item.message} (line {item.source_line})")

def css_urls(tokens):
    for token in tokens:
        if token.type == "url":
            yield token.value
        elif token.type == "function" and token.lower_name == "url":
            yield tinycss2.serialize(token.arguments).strip().strip("\\\"'")
        else:
            nested = getattr(token, "content", None) or getattr(token, "value", None)
            if nested and isinstance(nested, (list, tuple)):
                yield from css_urls(nested)

def check_inline_declarations(css_text: str, source_file: Path, label: str):
    declarations = tinycss2.parse_declaration_list(css_text, skip_whitespace=True, skip_comments=True)
    for item in declarations:
        if item.type == "error":
            errors.append(f"{label}: CSS parse error: {item.message} (line {item.source_line})")
    for url in css_urls(declarations):
        check_url(url, source_file, f"{label} inline CSS url()")

if not SITE.exists():
    print(f"ERROR: generated site directory not found: {SITE}")
    sys.exit(1)

parsers: dict[Path, SiteParser] = {}
for path in html_files:
    parser = SiteParser(path)
    try:
        parser.feed(path.read_text(encoding="utf-8"))
        parser.close()
    except Exception as exc:
        errors.append(f"{path.relative_to(SITE)}: HTML parse failed: {exc}")
    parsers[path] = parser
    html_ids[path] = parser.ids

for path, parser in parsers.items():
    label = str(path.relative_to(SITE))
    for attr, ident in parser.idrefs:
        if ident not in parser.ids:
            errors.append(f"{label} [{attr}]: missing referenced id={ident!r}")
    for attr, value in parser.links:
        check_url(value, path, f"{label} [{attr}]")
    for index, css_text in enumerate(parser.inline_styles, 1):
        check_inline_declarations(css_text, path, f"{label} style-attribute-{index}")
    for index, css_text in enumerate(parser.style_blocks, 1):
        rules = tinycss2.parse_stylesheet(css_text, skip_whitespace=True, skip_comments=True)
        walk_css_rules(rules, f"{label} style-block-{index}")
        for url in css_urls(rules):
            check_url(url, path, f"{label} inline CSS url()")

css_files = sorted(SITE.rglob("*.css"))
for path in css_files:
    label = str(path.relative_to(SITE))
    css_text = path.read_text(encoding="utf-8")
    rules = tinycss2.parse_stylesheet(css_text, skip_whitespace=True, skip_comments=True)
    walk_css_rules(rules, label)
    for url in css_urls(rules):
        check_url(url, path, f"{label} CSS url()")

print(f"Checked {len(html_files)} HTML files and {len(css_files)} CSS files.")
print(f"Found {sum(len(p.ids) for p in parsers.values())} static HTML IDs.")
if warnings:
    for item in warnings:
        print(f"WARNING: {item}")
if errors:
    for item in errors:
        print(f"ERROR: {item}")
    print(f"Site checks failed with {len(errors)} issue(s).")
    sys.exit(1)
print("Site checks passed: unique IDs, static label/ARIA ID references, img alt attributes, local links/resources and CSS syntax.")
