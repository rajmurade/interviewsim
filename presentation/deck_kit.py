"""Shared colours, fonts and drawing helpers for the InterviewSim deck."""
import struct
from pathlib import Path

from lxml import etree
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_CONNECTOR, MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.opc.constants import RELATIONSHIP_TYPE as RT
from pptx.oxml import parse_xml
from pptx.oxml.ns import nsdecls, qn
from pptx.util import Inches, Pt

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
SHOTS = ROOT / "docs" / "evidence" / "r6"

FONT = "Segoe UI"
MONO = "Consolas"

INK = "09090B"
BODY = "3F3F46"
MUTED = "71717A"
FAINT = "A1A1AA"
LINE = "E4E4E7"
SUBTLE = "FAFAFA"
WHITE = "FFFFFF"
INDIGO = "4F46E5"
INDIGO_D = "3730A3"
INDIGO_L = "EEF2FF"
INDIGO_LL = "C7D2FE"
INDIGO_T = "A5B4FC"
EMER = "059669"
EMER_L = "ECFDF5"
EMER_B = "A7F3D0"
AMBER_D = "B45309"
AMBER = "F59E0B"
AMBER_L = "FFFBEB"
AMBER_B = "FDE68A"
RED = "DC2626"
RED_L = "FEF2F2"
RED_B = "FECACA"
DARK_CARD = "111114"
DARK_MUTED = "A1A1AA"

TOTAL = 20
SLIDES = {}
PENDING_LINKS = []


def R(hexstr):
    return RGBColor.from_string(hexstr)


# --------------------------------------------------------------------------- primitives
def new_slide(prs, key, bg=WHITE):
    s = prs.slides.add_slide(prs.slide_layouts[6])
    s.background.fill.solid()
    s.background.fill.fore_color.rgb = R(bg)
    SLIDES[key] = s
    return s


def box(slide, x, y, w, h, fill=None, line=None, lw=0.75,
        shape=MSO_SHAPE.ROUNDED_RECTANGLE, radius=0.06, dash=None):
    shp = slide.shapes.add_shape(shape, Inches(x), Inches(y), Inches(w), Inches(h))
    if fill is None:
        shp.fill.background()
    else:
        shp.fill.solid()
        shp.fill.fore_color.rgb = R(fill)
    if line is None:
        shp.line.fill.background()
    else:
        shp.line.color.rgb = R(line)
        shp.line.width = Pt(lw)
        if dash is not None:
            shp.line.dash_style = dash
    shp.shadow.inherit = False
    if shape == MSO_SHAPE.ROUNDED_RECTANGLE:
        try:
            shp.adjustments[0] = radius
        except Exception:
            pass
    shp.text_frame.word_wrap = True
    return shp


def txt(slide, x, y, w, h, anchor=MSO_ANCHOR.TOP, pad=0.0):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = Inches(pad)
    tf.margin_top = tf.margin_bottom = Inches(pad)
    tf.vertical_anchor = anchor
    return tf


def P(tf, content, size=12, color=INK, bold=False, font=FONT, align=PP_ALIGN.LEFT,
      sb=0, sa=0, ls=None, italic=False):
    first = tf.paragraphs[0]
    if len(tf.paragraphs) == 1 and not first.runs and not first.text:
        p = first
    else:
        p = tf.add_paragraph()
    p.alignment = align
    if sb:
        p.space_before = Pt(sb)
    if sa:
        p.space_after = Pt(sa)
    if ls:
        p.line_spacing = ls
    segs = content if isinstance(content, list) else [(content, {})]
    for text, ov in segs:
        r = p.add_run()
        r.text = text
        f = r.font
        f.name = ov.get("font", font)
        f.size = Pt(ov.get("size", size))
        f.bold = ov.get("bold", bold)
        f.italic = ov.get("italic", italic)
        f.color.rgb = R(ov.get("color", color))
        if ov.get("link"):
            r.hyperlink.address = ov["link"]
        if ov.get("slide"):
            PENDING_LINKS.append((r, ov["slide"]))
    return p


def shape_text(shp, content, size=10, color=INK, bold=False, align=PP_ALIGN.CENTER,
               anchor=MSO_ANCHOR.MIDDLE, pad=0.05, ls=None, font=FONT):
    tf = shp.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = Inches(pad)
    tf.margin_top = tf.margin_bottom = Inches(0.02)
    tf.vertical_anchor = anchor
    P(tf, content, size=size, color=color, bold=bold, align=align, ls=ls, font=font)


def tag_width(text, size=8.5, pad=0.34):
    return len(text) * 0.072 * (size / 8.5) + pad


def tag(slide, x, y, text, fill=INDIGO_L, color=INDIGO, size=8.5, line=None,
        h=0.27, w=None, bold=True):
    if w is None:
        w = tag_width(text, size)
    c = box(slide, x, y, w, h, fill=fill, line=line, radius=0.5)
    shape_text(c, text, size=size, color=color, bold=bold, pad=0.04)
    return c


def pill_label(slide, x, y, text, fill=SUBTLE, color=MUTED, size=8.25):
    w = tag_width(text, size, pad=0.3)
    c = box(slide, x, y, w, 0.24, fill=fill, line=LINE, radius=0.5)
    shape_text(c, text, size=size, color=color, bold=True, pad=0.03)
    return c, w


# --------------------------------------------------------------------------- arrows / lines
def line(slide, x1, y1, x2, y2, color=LINE, width=1.0, dash=None):
    c = slide.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(x1), Inches(y1), Inches(x2), Inches(y2))
    c.line.color.rgb = R(color)
    c.line.width = Pt(width)
    if dash is not None:
        c.line.dash_style = dash
    return c


def arrow(slide, x1, y1, x2, y2, color=INDIGO, width=1.75, dash=None):
    c = slide.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(x1), Inches(y1), Inches(x2), Inches(y2))
    c.line.color.rgb = R(color)
    c.line.width = Pt(width)
    if dash is not None:
        c.line.dash_style = dash
    ln = c.line._get_or_add_ln()
    ln.append(parse_xml(f'<a:tailEnd {nsdecls("a")} type="triangle" w="med" len="med"/>'))
    return c


def double_arrow(slide, x, y, w, h, color=INDIGO):
    shp = box(slide, x, y, w, h, fill=color, shape=MSO_SHAPE.LEFT_RIGHT_ARROW, radius=0.3)
    return shp


# --------------------------------------------------------------------------- chrome
def header(slide, idx, stage, title, lead=None, title_size=25):
    """Stage chip + slide title (+ optional lead) + agenda/footer chrome."""
    if stage:
        tag(slide, 0.55, 0.33, stage)
        # reusable agenda link on the top right
        tf = txt(slide, 11.38, 0.37, 1.4, 0.22)
        P(tf, [("↩ ", {"color": FAINT}), ("Agenda", {"color": MUTED, "slide": "agenda"})],
          size=8, align=PP_ALIGN.RIGHT)
    tf = txt(slide, 0.55, 0.68, 12.23, 0.55)
    P(tf, title, size=title_size, color=INK, bold=True)
    if lead:
        tf = txt(slide, 0.55, 1.2, 12.23, 0.3)
        P(tf, lead, size=11.5, color=BODY)
        top = 1.64
    else:
        top = 1.44
    # footer
    line(slide, 0.55, 7.02, 12.78, 7.02, color=LINE, width=0.75)
    tf = txt(slide, 0.55, 7.09, 6.0, 0.22)
    P(tf, "InterviewSim — AI Interview Simulator", size=8, color=MUTED)
    tf = txt(slide, 10.78, 7.09, 2.0, 0.22)
    P(tf, f"{idx:02d} / {TOTAL}", size=8, color=MUTED, align=PP_ALIGN.RIGHT)
    return top


# --------------------------------------------------------------------------- pictures
def png_size(path):
    with open(path, "rb") as fh:
        head = fh.read(24)
    return struct.unpack(">II", head[16:24])


def picture_fill(slide, path, x, y, w, h, focus="top"):
    iw, ih = png_size(path)
    src_aspect = iw / ih
    frame_aspect = w / h
    pic = slide.shapes.add_picture(str(path), Inches(x), Inches(y), Inches(w), Inches(h))
    if src_aspect > frame_aspect:
        keep = frame_aspect / src_aspect
        if focus == "left":
            cl, cr = 0.0, 1.0 - keep
        elif focus == "right":
            cl, cr = 1.0 - keep, 0.0
        else:
            cl = cr = (1.0 - keep) / 2
        pic.crop_left, pic.crop_right = cl, cr
    else:
        keep = src_aspect / frame_aspect
        if focus == "bottom":
            ct, cb = 1.0 - keep, 0.0
        elif focus == "center":
            ct = cb = (1.0 - keep) / 2
        else:
            ct, cb = 0.0, 1.0 - keep
        pic.crop_top, pic.crop_bottom = ct, cb
    return pic


def browser(slide, shot, x, y, w, h, focus="top", bar=0.27, path_hint=None):
    """Rounded browser frame with three dots and a screenshot inside."""
    box(slide, x, y, w, h, fill=WHITE, line=LINE, lw=0.75, radius=0.035)
    bar_shape = box(slide, x, y, w, bar, fill=SUBTLE, line=LINE, lw=0.6, radius=0.08)
    for i in range(3):
        d = 0.07
        box(slide, x + 0.13 + i * 0.14, y + bar / 2 - d / 2, d, d,
            fill="D4D4D8", shape=MSO_SHAPE.OVAL)
    tf = txt(slide, x + w * 0.2, y + 0.035, w * 0.6, bar - 0.07, anchor=MSO_ANCHOR.MIDDLE)
    P(tf, path_hint or "interviewsim.local", size=7, color=MUTED, align=PP_ALIGN.CENTER)
    pad = 0.025
    picture_fill(slide, SHOTS / shot, x + pad, y + bar, w - 2 * pad, h - bar - pad, focus=focus)


# --------------------------------------------------------------------------- finishing
def resolve_links():
    for run, key in PENDING_LINKS:
        target = SLIDES[key]
        rId = run.part.relate_to(target.part, RT.SLIDE)
        rPr = run._r.get_or_add_rPr()
        hlink = etree.SubElement(rPr, qn("a:hlinkClick"))
        hlink.set(qn("r:id"), rId)
        hlink.set("action", "ppaction://hlinksldjump")


def add_fade(slide):
    sld = slide._element
    clr = sld.find(qn("p:clrMapOvr"))
    trans = parse_xml(f'<p:transition {nsdecls("p")} spd="med"><p:fade/></p:transition>')
    if clr is not None:
        clr.addnext(trans)
    else:
        sld.append(trans)


def notes(slide, text):
    slide.notes_slide.notes_text_frame.text = text
