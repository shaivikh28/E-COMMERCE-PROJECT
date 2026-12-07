"""Builds E-Commerce_Source_Code.pdf from the project files (run: python build_source_pdf.py)."""
import os, textwrap
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import cm
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Preformatted, Spacer, PageBreak

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
OUT = os.path.join(HERE, "E-Commerce_Source_Code.pdf")
STUDENT = "Tanmayi Vasista G"; USN = "1BM25CD114"
SKIP_DIRS = {"node_modules", "target", ".git", "dist", ".angular", "submission", "project-test-evidence", "postman", "scripts", "tools"}
EXT = (".java", ".ts", ".html", ".css", ".json", ".properties", ".sql", ".xml", ".md")
SKIP_NAMES = {"package-lock.json"}

def wanted(rel):
    p = rel.replace("\\", "/")
    if p.split("/")[0] not in ("backend", "frontend", "database") and p not in ("README.md", "ORDER-MANAGEMENT-API.md"): return False
    if any(part in SKIP_DIRS for part in p.split("/")) or os.path.basename(p) in SKIP_NAMES: return False
    if "src/test" in p or p.endswith(".spec.ts"): return False        # tests are in the ZIP
    if p.startswith("frontend/public") or p.startswith("frontend/.vscode"): return False
    return p.endswith(EXT)

files = []
for d, dirs, fs in os.walk(ROOT):
    dirs[:] = sorted(x for x in dirs if x not in SKIP_DIRS)
    for f in sorted(fs):
        rel = os.path.relpath(os.path.join(d, f), ROOT)
        if wanted(rel): files.append(rel.replace("\\", "/"))
order = {"README.md": 0, "ORDER-MANAGEMENT-API.md": 1}
def rank(p):
    return order[p] if p in order else 2 + ["backend", "database", "frontend"].index(p.split("/")[0])
files.sort(key=lambda p: (rank(p), p))

h = ParagraphStyle("h", fontName="Helvetica-Bold", fontSize=10, textColor=colors.HexColor("#0d3b8e"), spaceBefore=8, spaceAfter=3)
t = ParagraphStyle("t", fontName="Helvetica-Bold", fontSize=18, textColor=colors.HexColor("#0d3b8e"), spaceAfter=6)
b = ParagraphStyle("b", fontName="Helvetica", fontSize=9.5, leading=13)
c = ParagraphStyle("c", fontName="Courier", fontSize=6.6, leading=8.1)

story = [Paragraph("E-Commerce Management System", t), Paragraph("Source code (Angular + Spring Boot + MySQL)", b),
         Paragraph(f"Student: {STUDENT} | USN: {USN}", b), Spacer(1, 8),
         Paragraph("This PDF contains the project source files (node_modules, target and build output excluded; automated tests are in the project ZIP). To run: see README.md below.", b), Spacer(1, 6),
         Paragraph("Files included:", h)]
story += [Paragraph(f, ParagraphStyle("l", parent=b, fontName="Courier", fontSize=7.5, leading=9.5)) for f in files]
for f in files:
    story += [PageBreak() if False else Spacer(1, 4), Paragraph(f, h)]
    text = open(os.path.join(ROOT, f), encoding="utf-8", errors="replace").read().replace("\t", "    ")
    lines = []
    for ln in text.splitlines():
        lines += textwrap.wrap(ln, 125, subsequent_indent="    ", replace_whitespace=False, drop_whitespace=False) or [""]
    for i in range(0, len(lines), 90):
        story.append(Preformatted("\n".join(lines[i:i+90]), c))

def foot(cv, d):
    cv.saveState(); cv.setFont("Helvetica", 7.5); cv.setFillColor(colors.HexColor("#777777"))
    cv.drawCentredString(A4[0]/2, 0.9*cm, f"E-Commerce Management System | Source Code | {STUDENT}, {USN} | Page {d.page}"); cv.restoreState()
SimpleDocTemplate(OUT, pagesize=A4, leftMargin=1.5*cm, rightMargin=1.5*cm, topMargin=1.5*cm, bottomMargin=1.6*cm,
                  title="E-Commerce Management System - Source Code", author=STUDENT).build(story, onFirstPage=foot, onLaterPages=foot)
print("files:", len(files), "->", OUT)
