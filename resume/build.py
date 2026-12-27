"""Builds the parser-safe resume (PDF + DOCX) from the content below.

Run: uv run --with python-docx python resume/build.py [team-lead|vp]   (default: team-lead)

Rules that keep resume parsers happy:
- every job is three lines: title / company, location / MM/YYYY - MM/YYYY
- two roles at one company are two full jobs, each repeating the company
- no pipes, tables, columns, page headers/footers, Hebrew or invisible characters
"""
import html, subprocess, sys, tempfile
from pathlib import Path
from docx import Document
from docx.oxml.ns import qn
from docx.shared import Pt, Inches, RGBColor

OUT = Path(__file__).parent
VP = sys.argv[1:] == ["vp"]
FILE = "Alex_Sindalovsky_Resume_VP_RD" if VP else "Alex_Sindalovsky_Resume_Team_Lead"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

NAME = "Alex Sindalovsky"
HEADLINE = "Engineering Team Lead"
CONTACT = [
    "Hod HaSharon, Israel",
    "Phone: +972-58-449-1356",
    "Email: alex@acedzn.com",
    "LinkedIn: https://www.linkedin.com/in/alexsindalovsky",
    "Website: https://acedzn.dev",
]
SUMMARY = (
    "Hands-on engineering team lead with 20+ years in software engineering and 10+ years leading development teams. "
    "Leads web and AI development at TinyTap, including a cross-functional team of 12 on GoEddy, the company's flagship AI tutoring product, and drives "
    "AI adoption across the whole company (about 50 employees). Still writes production code daily: AI agents, MCP servers, voice and avatar "
    "agents, and full-stack TypeScript and Next.js platforms. Also solo-built Workbook, an agent-first EdTech platform "
    "with about 1,100 lesson modules and paid subscriptions."
)
SKILLS = [
    ("Leadership", "Team Leadership, Engineering Management, Planning and Delivery, Technical Roadmaps, AI Adoption, 0-to-1 Product Development, Team Building, Cross-functional Collaboration, Stakeholder Management"),
    ("AI and Agents", "Generative AI, LLM Applications, AI Agents, Multi-Agent Systems, Agentic Workflows, MCP (Model Context Protocol), Agent Skills and Plugins, Prompt Engineering, Voice Agents, AI Avatars, AI Discoverability (llms.txt)"),
    ("AI Platforms", "OpenAI GPT, Anthropic Claude, Google Gemini, xAI Grok, Vercel AI SDK, LangChain, ElevenLabs, HeyGen, D-ID, Fal.ai, Hugging Face"),
    ("Engineering", "TypeScript, JavaScript, React, Next.js, Node.js, Python, REST APIs, OpenAPI, Turborepo, Convex, MongoDB, Vercel, Clerk, Solidity, Web3, Git, CI/CD"),
]
JOBS = [
    ("Engineering Team Lead", "TinyTap", "Israel", "05/2025 - Present", [
        "Direct the company's AI R&D and AI products alongside the web team, while remaining a hands-on developer.",
        "Lead GoEddy, the company's flagship AI tutoring product, end to end (concept, architecture, roadmap and execution) with a team of 12: 7 developers (5 frontend, 2 backend), 2 QA, 2 content specialists and a designer.",
        "Took GoEddy to market for both universities (B2B) and paying consumers (B2C).",
        "Drove company-wide AI adoption: designed and built agentic team setups (skills, connectors and plugins) used by all employees (about 50) across Design, Sales, Marketing, Development and Project Management.",
        "Build real-time AI agents across text (chatbots), voice (voice agents) and video (AI avatars), and integrate AI services for content and rich-media generation.",
        "Shipped AI content-creation tools used by hundreds of creators on TinyTap's educational game-creation platform.",
        "Built public MCP servers and AI-discoverability pipelines that let LLM assistants find TinyTap and GoEddy apps and recommend them to users.",
        "Run AI research and rapid prototyping to evaluate emerging technologies for the products and the company.",
        "Technologies: TypeScript, Next.js, Node.js, Python, Vercel AI SDK, LangChain, MCP, OpenAI, Claude, Gemini, ElevenLabs, HeyGen.",
    ]),
    ("Web Development Team Lead", "TinyTap", "Israel", "08/2020 - Present", [
        "Promoted from Senior Frontend Developer to lead a web team of 5 developers.",
        "Lead development of TinyTap's WebSale and WebCreator web platforms, balancing hands-on frontend work with planning and delivery.",
        "Integrated generative AI into WebCreator with the team, delivering AI tools that speed up content creation for game creators.",
        "Headed the company's blockchain initiative: built the Publisher NFT Dashboard and delivered the $EDU token launch.",
        "Oversee web development of GoEddy; grew the team and coordinated cross-platform projects.",
        "Technologies: TypeScript, React, Redux, Next.js, Node.js, MongoDB, Solidity, Web3.js.",
    ]),
    ("Founder & Developer", "Workbook", "Israel", "12/2025 - Present", [
        "Founded and single-handedly built an interactive study platform (workbook.co.il) for Israeli middle-school students in grades 7 to 9, aligned with the Ministry of Education curriculum: product, curriculum architecture, code, content pipelines and launch.",
        "Delivered about 1,100 interactive lesson modules across Science, Math, Geography, History and English, with simulations, quizzes, chapter summaries and 800+ practice pages.",
        "Built AI generators for custom practice sheets (including from PDFs), English dictations and learning games such as crosswords, word searches and mazes.",
        "Architected the platform as agent-first: a public agent API with an OpenAPI spec, an MCP hub serving 23 tools across a network of apps, agent skills, and llms.txt.",
        "Launched free and paid subscription tiers for students, parents and schools.",
        "Technologies: Next.js, TypeScript, Turborepo, Vercel AI SDK, Vercel eve, Convex, Clerk, Google Gemini, OpenAI GPT, TypeSafe Jev.",
    ]),
    ("Senior Frontend Developer", "Wibbitz", "Tel Aviv, Israel", "05/2019 - 07/2020", [
        "Built reusable React components for Wibbitz Studio, a large-scale online video editor for media publishers, shipping via CI/CD with product, design and BI teams.",
    ]),
    ("Web Developer", "Magisto", "Ness Ziona, Israel", "07/2016 - 04/2019", [
        "Developed Magisto's AngularJS video-creation web app from design to launch, plus React and AngularJS widgets embedded on third-party partner websites.",
        "Maintained the company website, blog, landing pages and email campaigns, setting web R&D priorities with international vendors and partners.",
    ]),
    ("Lead Frontend Developer", "Initial Rewards", "Tel Aviv, Israel", "05/2014 - 06/2016", [
        "Managed a team of 4 developers and QA (planning, deadlines, releases) building the white-label loyalty platform, e-commerce shops and PHP back office.",
    ]),
    ("Lead Frontend Developer", "Modlin Online Services", "Ramat Gan, Israel", "11/2011 - 04/2014", [
        "Led a team of 6 developers and QA building websites, finance widgets and a Django-based multilingual social platform for financial-sector clients.",
    ]),
    ("Lead Web Developer", "H.L.C. High Logic Computing", "Hod HaSharon, Israel", "09/2010 - 09/2011", [
        "Managed tasks, deadlines and releases for client websites.",
    ]),
    ("Founder & Web Developer", "AceDesigns", "Hod HaSharon, Israel", "2003 - 2024", [
        "Ran a freelance web studio, designing, coding and launching websites and online stores.",
    ]),
    ("UI Designer", "CreoScitex", "", "2002 - 2003", []),
]
EDUCATION = [
    ("HackerU", "iOS (Swift) and Android (Java) App Development", "2014 - 2015"),
    ("Hadassim High School", "Photography and Video Editing", ""),
]
CERTIFICATIONS = ["Multi-Agent Systems (course)"]
LANGUAGES = ["Hebrew: Native", "English: Professional working proficiency"]

if VP:
    HEADLINE = "VP R&D"
    SUMMARY = (
        "Hands-on R&D leader with 20+ years in software engineering and 10+ years leading development teams. VP R&D at "
        "TinyTap, leading a cross-functional team of 12 on GoEddy, the company's flagship AI tutoring product, end to end, and "
        "driving AI adoption across the whole company (about 50 employees). Still writes production code daily: AI agents, MCP "
        "servers, voice and avatar agents, and full-stack TypeScript and Next.js platforms. Founded and solo-built Workbook, "
        "an agent-first EdTech platform with about 1,100 lesson modules and paid subscriptions."
    )
    SKILLS[0] = ("Leadership", "R&D Leadership, Engineering Management, Technical Strategy and Roadmaps, AI Transformation and Adoption, 0-to-1 Product Development, Team Building, Cross-functional Collaboration, Stakeholder Management")
    _, company, place, dates, bullets = JOBS[0]
    JOBS[0] = ("VP R&D", company, place, dates, [
        "Appointed the company's first VP R&D, a newly created role, while remaining Web Development Team Lead and a hands-on developer.",
    ] + bullets[1:])

# One flat list of (style, text) drives both formats, so they cannot drift apart.
blocks = [("name", NAME), ("headline", HEADLINE)] + [("contact", c) for c in CONTACT]
blocks += [("h", "PROFESSIONAL SUMMARY"), ("p", SUMMARY), ("h", "SKILLS")]
blocks += [("skill", s) for s in SKILLS] + [("h", "WORK EXPERIENCE")]
for title, company, place, dates, bullets in JOBS:
    blocks += [("title", title), ("meta", f"{company}, {place}" if place else company), ("dates", dates)]
    blocks += [("li", b) for b in bullets]
blocks += [("h", "EDUCATION")]
for school, study, dates in EDUCATION:
    blocks += [("title", school), ("meta" if dates else "dates", study)] + ([("dates", dates)] if dates else [])
blocks += [("h", "CERTIFICATIONS")] + [("p", c) for c in CERTIFICATIONS]
blocks += [("h", "LANGUAGES")] + [("p", l) for l in LANGUAGES]

for _, t in blocks:
    text = " ".join(t) if isinstance(t, tuple) else t
    assert text.isascii() and "|" not in text, text

CSS = """
@page { size: A4; margin: 11mm 15mm }
* { margin: 0; padding: 0; font-variant-ligatures: none }
body { font: 9.5pt/1.25 Arial, sans-serif; color: #1f2430 }
h1 { font-size: 21pt; line-height: 1.15 }
.headline { font-size: 12pt; font-weight: bold; color: #12823c; margin: 1pt 0 3pt }
.contact { color: #444 }
h2 { font-size: 11.5pt; color: #12823c; margin: 9pt 0 3pt; break-after: avoid }
h3 { font-size: 10.2pt; margin-top: 6pt; break-after: avoid }
h2 + h3 { margin-top: 0 }
.meta, .dates { color: #444; break-after: avoid }
.dates { margin-bottom: 1.5pt }
ul { padding-left: 11pt; list-style-type: "\\2022  " } /* text bullets: the default disc is a drawn shape parsers cannot see */
li { break-inside: avoid }
"""
TAGS = {"name": "h1", "h": "h2", "title": "h3", "li": "li"}
body, in_list = [], False
for style, t in blocks:
    if (style == "li") != in_list:
        in_list = not in_list
        body.append("<ul>" if in_list else "</ul>")
    tag = TAGS.get(style, "p")
    inner = f"<b>{html.escape(t[0])}:</b> {html.escape(t[1])}" if style == "skill" else html.escape(t)
    body.append(f'<{tag} class="{style}">{inner}</{tag}>')
page = (f'<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>{NAME} Resume</title>'
        f"<style>{CSS}</style><body>{''.join(body)}</body></html>")
with tempfile.TemporaryDirectory() as tmp:
    src = Path(tmp) / "resume.html"
    src.write_text(page)
    subprocess.run([CHROME, "--headless", f"--user-data-dir={tmp}/profile", "--no-pdf-header-footer",
                    f"--print-to-pdf={OUT / FILE}.pdf", src.as_uri()], check=True, capture_output=True, timeout=90)

doc = Document()
doc.core_properties.author, doc.core_properties.title = NAME, f"{NAME} Resume"
doc.core_properties.comments = ""
sec = doc.sections[0]
sec.page_width, sec.page_height = Inches(8.27), Inches(11.69)
sec.top_margin = sec.bottom_margin = Inches(0.55)
sec.left_margin = sec.right_margin = Inches(0.65)
GREEN, DARK = RGBColor(0x12, 0x82, 0x3C), RGBColor(0x1F, 0x24, 0x30)
def setup(name, size, color=DARK, bold=False, before=0, after=0):
    s = doc.styles[name]
    s.font.name, s.font.size, s.font.bold, s.font.color.rgb = "Arial", Pt(size), bold, color
    fonts = s.element.get_or_add_rPr().get_or_add_rFonts()
    for a in ("asciiTheme", "hAnsiTheme", "eastAsiaTheme", "cstheme"):
        fonts.attrib.pop(qn("w:" + a), None)
    f = s.paragraph_format
    f.space_before, f.space_after, f.line_spacing = Pt(before), Pt(after), 1.05
setup("Normal", 9.5)
setup("Heading 1", 20, bold=True)
setup("Heading 2", 11.5, GREEN, True, 8, 2)
setup("Heading 3", 10, bold=True, before=5)
setup("List Bullet", 9.5)
STYLES = {"name": "Heading 1", "h": "Heading 2", "title": "Heading 3", "li": "List Bullet"}
for style, t in blocks:
    p = doc.add_paragraph(style=STYLES.get(style, "Normal"))
    if style == "skill":
        p.add_run(t[0] + ":").bold = True
        p.add_run(" " + t[1])
        continue
    run = p.add_run(t)
    if style == "headline":
        run.bold, run.font.size, run.font.color.rgb = True, Pt(12), GREEN
    if style in ("meta", "dates"):
        p.paragraph_format.keep_with_next = True
doc.save(f"{OUT / FILE}.docx")
print("built", FILE)
