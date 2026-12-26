"""Local smoke test. python3 scripts/check-seo.py [port] > revision.json"""
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
import json
import re
import sys
import urllib.parse as urls
import urllib.request
from urllib.error import HTTPError
from xml.etree import ElementTree

origin = "http://localhost:" + str(int(sys.argv[1]) if len(sys.argv) > 1 else 3014)


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def read(path):
    assert path.startswith("/") and not path.startswith("//")
    try:
        with urllib.request.build_opener(NoRedirect).open(origin + path, timeout=60) as res:
            return res.status, res.read().decode()
    except HTTPError as error:
        return error.code, ""


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.h1 = 0
        self.links = set()
        self.canonical = []
        self.schemas = []
        self.json = False
        self.blocked = False
        self.text = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "h1":
            self.h1 += 1
        if tag == "a" and a.get("href"):
            self.links.add(a["href"])
        if tag == "link" and a.get("rel") == "canonical":
            self.canonical.append(urls.urlsplit(a["href"]).path or "/")
        if tag == "meta" and a.get("name") == "robots" and "noindex" in a.get("content", ""):
            self.blocked = True
        if tag == "script":
            self.json = a.get("type") == "application/ld+json"

    def handle_endtag(self, tag):
        if tag == "script":
            self.json = False

    def handle_data(self, data):
        if self.json:
            doc = json.loads(data)
            self.schemas.extend(doc.get("@graph", [doc]))
        elif self.lasttag not in ("script", "style"):
            self.text.append(data)


def check(path):
    status, html = read(path)
    page = Page()
    page.feed(html)
    errors = []
    kinds = [s.get("@type") for s in page.schemas]
    if status != 200:
        errors.append("HTTP " + str(status))
    if page.h1 != 1:
        errors.append("H1 " + str(page.h1))
    if page.canonical != [path]:
        errors.append("canonical " + str(page.canonical))
    if page.blocked:
        errors.append("noindex")
    required = ["ProfessionalService", "WebSite"]
    if re.match(r"^/(trabajos|en/work)/", path):
        required.append("CreativeWork")
    if re.match(r"^/(servicios/|en/services/|diseno-web-)", path):
        required += ["Service", "FAQPage"]
    if path in ("/estudio", "/en/studio"):
        required.append("AboutPage")
    if path in ("/trabajos", "/en/work"):
        required.append("ItemList")
    if path in ("/precios", "/en/pricing"):
        required.append("FAQPage")
    for kind in required:
        if kinds.count(kind) != 1:
            errors.append(kind + " × " + str(kinds.count(kind)))
    visible = " ".join(page.text)
    for schema in page.schemas:
        if schema.get("@type") == "FAQPage":
            for item in schema["mainEntity"]:
                if item["name"] not in visible or item["acceptedAnswer"]["text"] not in visible:
                    errors.append("FAQ differs: " + item["name"])
    internal = set()
    for href in page.links:
        link = urls.urlsplit(urls.urljoin(origin + path, href))
        if link.hostname in ("localhost", "bellostas.studio") and link.path.startswith("/"):
            internal.add(link.path)
    return dict(path=path, status=status, schemas=kinds, errors=errors), internal


xml = ElementTree.fromstring(read("/sitemap.xml")[1])
paths = [urls.urlsplit(n.text).path or "/" for n in xml.findall(".//{*}loc")]
assert paths and len(paths) == len(set(paths))
links = {}
for url in re.findall(r"\]\((https://bellostas\.studio/[^)]*)\)", read("/llms.txt")[1]):
    links.setdefault(urls.urlsplit(url).path, set()).add("/llms.txt")
llms = len(links)
pages = []
with ThreadPoolExecutor(3) as pool:
    for row, hrefs in pool.map(check, paths):
        pages.append(row)
        for href in hrefs:
            links.setdefault(href, set()).add(row["path"])
missing = {}
for path in sorted(links.keys() - set(paths)):
    if path.startswith(("/api/", "/payload-api/", "/descargar/", "/admin", "/_next/")):
        continue
    status, _ = read(path)
    if status != 200:
        missing[path] = dict(status=status, sources=sorted(links[path]))
errors = [page for page in pages if page["errors"]]
print(json.dumps(dict(sitemap=len(paths), internal=len(links), llms=llms,
                      missing=missing, errors=errors, pages=pages), ensure_ascii=False, indent=2))
sys.exit(int(bool(missing or errors)))
