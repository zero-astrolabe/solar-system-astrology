#!/usr/bin/env python3
"""Bundle the website as a self-contained file without including any local records."""
import argparse
from base64 import b64encode
from hashlib import sha256
from html import escape
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / 'docs'


def encoded(data):
    return b64encode(data).decode('ascii')


def policy(text):
    return "'sha256-" + encoded(sha256(text.encode('utf-8')).digest()) + "'"


def build(duo=False):
    html = (DOCS / 'index.html').read_text('utf-8')
    css = (DOCS / 'style.css').read_text('utf-8')
    sources = re.findall(r'<script src="([a-z]+\.js)"></script>', html)
    scripts = [(DOCS / filename).read_text('utf-8') for filename in sources]
    for src, js in zip(sources, scripts):
        html = html.replace(f'<script src="{src}"></script>', '<script>' + js + '</script>')
    html = html.replace("script-src 'self'", "script-src " + ' '.join(map(policy, scripts)))
    html = html.replace("style-src 'self'", "style-src " + policy(css))
    html = html.replace('<link rel="stylesheet" href="style.css">', '<style>' + css + '</style>')
    html = html.replace('mark.svg', 'data:image/svg+xml;base64,' + encoded((DOCS / 'mark.svg').read_bytes()))
    license_text = escape((ROOT / 'LICENSE').read_text('utf-8'))
    html = re.sub(r'<a id="source".*?</a>', '<details><summary>MIT 開源授權</summary>' +
                  license_text + '</details>', html, count=1)
    if duo:
        html = html.replace('<body>', '<body data-duo>')
    return html


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('destination', type=Path)
    parser.add_argument('--duo', action='store_true')
    args = parser.parse_args()
    with args.destination.open('x', encoding='utf-8', newline='\n') as file:
        file.write(build(args.duo))
