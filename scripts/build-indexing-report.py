"""Workspace Shell: python scripts/build-indexing-report.py"""
import base64
import html
import json
from pathlib import Path
import re


OUT = Path("generated-artifacts/indexing-verification")
inventory = json.loads((OUT / "production-inventory.json").read_text())
environment = json.loads((OUT / "environment-evaluation.json").read_text())
source = Path("docs/indexing-final-verification.md").read_text()


def inline(value):
    value = html.escape(str(value))
    value = re.sub(r"`([^`]+)`", r"<code>\1</code>", value)
    return re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", value)


def markdown(text):
    result = []
    paragraph = []
    table = False
    code = False
    def flush():
        if paragraph:
            result.append("<p>" + inline(" ".join(paragraph)) + "</p>")
            paragraph.clear()
    for line in text.splitlines():
        if line.startswith("```"):
            flush()
            result.append("</code></pre>" if code else "<pre><code>")
            code = not code
        elif code:
            result.append(html.escape(line) + "\n")
        elif line.startswith("|"):
            flush()
            if not table:
                result.append('<div class="scroll"><table>')
                table = True
            cells = [cell.strip() for cell in line.strip("|").split("|")]
            if not all(re.fullmatch(r"[- :]+", cell) for cell in cells):
                result.append("<tr>" + "".join("<td>" + inline(cell) + "</td>" for cell in cells) + "</tr>")
        else:
            if table:
                result.append("</table></div>")
                table = False
            if line.startswith("#"):
                flush()
                level = min(len(line) - len(line.lstrip("#")), 4)
                result.append(f"<h{level}>" + inline(line[level:].strip()) + f"</h{level}>")
            elif not line.strip():
                flush()
            elif line.startswith("- ") or re.match(r"^\d+\. ", line):
                flush()
                result.append('<p class="list">' + inline(line) + "</p>")
            else:
                paragraph.append(line)
    flush()
    if table:
        result.append("</table></div>")
    return "\n".join(result)


def table(headers, rows):
    return '<div class="scroll"><table><thead><tr>' + "".join(
        "<th>" + inline(header) + "</th>" for header in headers
    ) + "</tr></thead><tbody>" + "".join(
        "<tr>" + "".join("<td>" + inline(cell if cell is not None else "—") + "</td>" for cell in row) + "</tr>"
        for row in rows
    ) + "</tbody></table></div>"


def download(path, title, media):
    encoded = base64.b64encode(path.read_bytes()).decode()
    return f'<a class="download" download="{html.escape(path.name)}" href="data:{media};base64,{encoded}">{html.escape(title)}</a>'


rows = [[
    row["path"], row["group"], row["agent"], row["status"],
    row["robotsMeta"], row["googlebotMeta"], row["xRobotsTag"],
    " | ".join(row["canonical"]) or "—", row["redirect"],
    "Yes" if row["inSitemap"] else "No",
] for row in inventory["results"]]
scenario_rows = [[
    row["scenario"], row["host"],
    "Allowed" if row["currentPolicyAllowsIndexing"] else "Blocked",
    "Allowed" if row["proposedPolicyAllowsIndexing"] else "Blocked",
] for row in environment["scenarios"]]
redirect_rows = [[row["source"], row["destination"], row.get("permanent"), json.dumps(row.get("has", []))]
                 for row in environment["configs"]["production"]["redirects"]]
downloads = "".join(download(OUT / name, title, media) for name, title, media in [
    ("production-inventory.csv", "Download exact HTTP inventory", "text/csv"),
    ("spanish-url-inventory.txt", "Download 341 Spanish URL counterparts", "text/plain"),
    ("clean-production-build.log", "Download clean build log", "text/plain"),
    ("production-robots.txt", "Download verified production-build robots.txt", "text/plain"),
])
document = """<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Zivel — Final indexing verification</title><style>
:root{color-scheme:light}*{box-sizing:border-box}body{margin:0;background:#f5f4ef;color:#20252b;font:16px/1.65 system-ui,sans-serif}
header{background:#17191c;border-bottom:5px solid #c7a540;color:white;padding:40px max(24px,calc((100vw - 1200px)/2))}
header h1{margin:0;font-size:32px}header p{color:#e0d9c2;max-width:900px}
main{max-width:1280px;margin:auto;padding:32px 24px 80px}h1{font-size:30px}h2{font-size:25px;border-top:1px solid #d2d0c5;padding-top:30px;margin-top:42px}
h3{font-size:20px}p{max-width:1050px}code{font-size:.9em;overflow-wrap:anywhere;background:#eae7dc;padding:2px 4px}pre{background:#eae7dc;padding:18px;overflow:auto}
.scroll{overflow:auto;background:white;border:1px solid #d6d3c8;margin:22px 0}table{border-collapse:collapse;width:100%;font-size:13px;line-height:1.5}
th{background:#20252b;color:white;position:sticky;top:0}th,td{padding:11px;text-align:left;vertical-align:top;border:1px solid #deddd6;min-width:110px;overflow-wrap:anywhere}
tr:nth-child(even){background:#f4f3ee}.list{padding-left:14px;margin:7px 0}.download{display:inline-block;background:#25292d;color:white;padding:10px 15px;margin:0 10px 10px 0;text-decoration:none;border-radius:4px}
input{width:100%;padding:12px;font:inherit;border:1px solid #999;margin:12px 0}.note{padding:18px;background:#fff6dc;border-left:4px solid #997400}
@media print{header{padding:20px}main{max-width:none}.scroll{overflow:visible}input,.download{display:none}th,td{min-width:0;font-size:9px}}
</style></head><body><header><h1>Zivel — Final indexing verification</h1>
<p>Read-only page-restriction audit • Clean isolated production build passed • No publication performed</p></header><main>"""
document += '<div class="note"><strong>Release status:</strong> Page-specific restrictions remain unchanged. The explicit production gate is a tested proposal only. Live post-publication verification is pending.</div>'
document += "<p>" + downloads + "</p>" + markdown(source)
document += "<h2>Appendix A — Explicit-production policy evaluation</h2><p>Proposal only. No new deployment variable or hostname gate was activated.</p>"
document += table(["Scenario", "Hostname", "Current policy", "Proposed gate"], scenario_rows)
document += "<h2>Appendix B — Exact HTTP inventory</h2><p>433 production-build HTTP checks, including repeat requests under advertising-review identities. Brecksville was excluded. Admin 500 responses reflect the isolated server’s missing auth configuration, not a verified live failure.</p>"
document += '<label for="filter">Filter inventory by URL, crawler, directive or status</label><input id="filter" placeholder="Example: /es/ or noindex or AdsBot">'
document += '<section id="inventory">' + table([
    "URL path", "Group", "Crawler identity", "HTTP", "Robots meta", "Googlebot meta",
    "X-Robots-Tag", "Canonical", "Redirect", "In sitemap",
], rows) + "</section>"
document += "<h2>Appendix C — Existing configured redirects</h2><p>Source inventory only; external destinations were not followed. Redirect rules were not changed.</p>"
document += table(["Source pattern", "Destination", "Permanent", "Host condition"], redirect_rows)
document += """</main><script>document.getElementById('filter').addEventListener('input',function(){
const value=this.value.toLowerCase();for(const row of document.querySelectorAll('#inventory tbody tr')){
row.hidden=!row.textContent.toLowerCase().includes(value);}});</script></body></html>"""
target = OUT / "zivel-final-indexing-audit.html"
target.write_text(document)
print(f"Wrote self-contained report: {target} ({target.stat().st_size} bytes)")
