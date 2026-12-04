#!/usr/bin/env python3
"""Stamp the shared nav, footer and icon set into every page.

The site stays plain HTML: each page keeps a full copy of the shared parts
between marker comments, so it can be served as-is. Edit the files in
partials/, then run:

    python3 build.py          # update every page
    python3 build.py --check  # list pages that are out of date, change nothing

Markers in a page:

    <!-- @icons -->  ... <!-- /@icons -->
    <!-- @nav -->    ... <!-- /@nav -->
    <!-- @footer --> ... <!-- /@footer -->

Placeholders in partials:

    {{root}}  the path back to the site root, e.g. "../" for products/milk.html
    {{find}}  "#find" on pages with a Find Us section, else the homepage's

The script also sets ?v= on every css/ and js/ link to a hash of that file,
so browsers (Safari especially) pick up changed CSS and JS.
"""
import hashlib
import re
import sys
from pathlib import Path

SITE = Path(__file__).resolve().parent
PARTS = ('icons', 'nav', 'footer')
SKIP = {'partials', '.git', '.claude', 'node_modules'}


def pages():
    for path in sorted(SITE.rglob('*.html')):
        rel = path.relative_to(SITE)
        if not SKIP.intersection(rel.parts):
            yield path, rel


def asset_versions():
    versions = {}
    for path in list(SITE.glob('css/*.css')) + list(SITE.glob('js/*.js')):
        digest = hashlib.md5(path.read_bytes()).hexdigest()[:8]
        versions[path.relative_to(SITE).as_posix()] = digest
    return versions


def render(part, rel, html):
    root = '../' * (len(rel.parts) - 1)
    find = '#find' if 'id="find"' in html else f'{root}index.html#find'
    text = (SITE / 'partials' / f'{part}.html').read_text()

    # Mark the link to the current page, so CSS can highlight it.
    here = rel.as_posix()
    targets = {here}
    if here.endswith('index.html'):
        targets.add(here[: -len('index.html')])

    def current(m):
        attr = ' aria-current="page"' if m.group(1) in targets else ''
        return f'href="{{{{root}}}}{m.group(1)}"{attr}'

    text = re.sub(r'href="\{\{root\}\}([^"]*)"', current, text)
    text = text.replace('{{root}}', root).replace('{{find}}', find)
    return ''.join('  ' + line if line.strip() else line
                   for line in text.splitlines(keepends=True))


def build(path, rel, versions):
    html = path.read_text()
    out = html
    for part in PARTS:
        pattern = re.compile(rf'(<!-- @{part} -->\n).*?(  <!-- /@{part} -->)', re.S)
        if pattern.search(out):
            body = render(part, rel, out)
            out = pattern.sub(lambda m: m.group(1) + body + m.group(2), out)

    def version(m):
        target = (path.parent / m.group(1)).resolve()
        key = target.relative_to(SITE).as_posix() if SITE in target.parents else None
        return f'{m.group(1)}?v={versions[key]}' if key in versions else m.group(0)

    out = re.sub(r'((?:\.\./)*(?:css|js)/[\w.-]+\.(?:css|js))\?v=[\w]*', version, out)
    return html, out


def main():
    check = '--check' in sys.argv
    versions = asset_versions()
    stale = []
    for path, rel in pages():
        before, after = build(path, rel, versions)
        if before != after:
            stale.append(rel.as_posix())
            if not check:
                path.write_text(after)
    verb = 'Out of date' if check else 'Updated'
    print(f'{verb}: {len(stale)} page(s)' + ''.join(f'\n  {p}' for p in stale))
    return 1 if check and stale else 0


if __name__ == '__main__':
    sys.exit(main())
