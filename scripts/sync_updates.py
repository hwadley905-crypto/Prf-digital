#!/usr/bin/env python3
"""Sync public JustPaste.it update text to same-origin updates.json for GitHub Pages."""
import hashlib
import json
import os
import re
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen
from bs4 import BeautifulSoup

SOURCE = 'https://jpst.it/5mXqx'
OUTPUT = Path(__file__).resolve().parents[1] / 'updates.json'
request = Request(SOURCE, headers={'User-Agent':'Mozilla/5.0 (compatible; PRF-Update-Sync/1.0)','Accept':'text/html'})
with urlopen(request, timeout=25) as response:
    html = response.read().decode('utf-8', errors='replace')
soup = BeautifulSoup(html, 'html.parser')
for node in soup(['script','style','nav','footer','header','aside','form']):
    node.decompose()
# JustPaste.it uses an article/content container. Fail closed rather than publish website chrome.
selectors = ['#articleContent', '#article-content', '.article-content', '.articleContent', '.article-body', 'article .content', 'article']
content = next((soup.select_one(selector) for selector in selectors if soup.select_one(selector)), None)
if content is None:
    raise RuntimeError('Update article not found; keeping previous updates.json unchanged. Inspect JustPaste.it markup.')
for node in content.select('button, .share, .social, .advertisement, .ads'):
    node.decompose()
text = content.get_text('\n', strip=True)
text = '\n'.join(line.strip() for line in text.splitlines() if line.strip())
if not text or len(text) < 3:
    raise RuntimeError('No update text found; existing feed retained.')
if len(text) > 25000:
    raise RuntimeError('Update content unexpectedly large; check selector before publishing.')
identifier = hashlib.sha256(text.encode('utf-8')).hexdigest()[:20]
previous = json.loads(OUTPUT.read_text()) if OUTPUT.exists() else {}
if previous.get('id') == identifier:
    print('No changes to update text.')
else:
    result = {'id': identifier, 'published': datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC'), 'source': SOURCE, 'text': text}
    OUTPUT.write_text(json.dumps(result, indent=2, ensure_ascii=False) + '\n')
    print('Published new update revision:', identifier)
