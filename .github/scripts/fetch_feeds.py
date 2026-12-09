#!/usr/bin/env python3
"""Fetch the feeds that signalfeeds.html and youtube_feed.html show, and save each as XML.

The pages stay the single list of sources: this reads the feed URLs and channel ids
out of them, so editing SOURCES or CHANNELS in a page is all it takes.
A feed that fails keeps its last good copy. Usage: fetch_feeds.py OUT_DIR
"""
import re, sys, time, pathlib, urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'feeds-out')
UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'

def slug(url):  # the pages compute the same name: url.replace(/[^a-z0-9]+/gi, '_') + '.xml'
    return re.sub(r'[^A-Za-z0-9]+', '_', url) + '.xml'

def urls():
    sig = (ROOT / 'signalfeeds.html').read_text(encoding='utf-8')
    yt = (ROOT / 'youtube_feed.html').read_text(encoding='utf-8')
    out = re.findall(r"url:\s*'(https?://[^']+)'", sig)
    out += ['https://www.youtube.com/feeds/videos.xml?channel_id=' + i for i in re.findall(r"id:\s*'(UC[\w-]{20,})'", yt)]
    return list(dict.fromkeys(out))

def fetch(url):
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*'})
            with urllib.request.urlopen(req, timeout=20) as r:
                body = r.read()
            text = body[:4000].decode('utf-8', 'ignore').lower()
            if '<item' in text or '<entry' in text or '<rss' in text or '<feed' in text:
                return body
            raise ValueError('not a feed')
        except Exception as e:
            err = e
            time.sleep(2 * (attempt + 1))   # YouTube's feeds flicker between 404/503/200: back off and retry
    raise err

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    ok = bad = 0
    for u in urls():
        time.sleep(1)                     # be gentle: one request a second
        try:
            (OUT / slug(u)).write_bytes(fetch(u)); ok += 1
        except Exception as e:
            bad += 1
            kept = 'kept last copy' if (OUT / slug(u)).exists() else 'no copy yet'
            print(f'FAIL {u} ({e}); {kept}')
    print(f'{ok} fetched, {bad} failed')
    return 0 if ok else 1

if __name__ == '__main__':
    sys.exit(main())
