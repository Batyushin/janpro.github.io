# -*- coding: utf-8 -*-
"""PDF-отчёт по заявке опросника JanPro (для отправки в WhatsApp)."""
from __future__ import annotations

import io
from datetime import datetime
from html import escape
from zoneinfo import ZoneInfo

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (LongTable, Paragraph, SimpleDocTemplate, Spacer,
                                Table, TableStyle)
from reportlab.platypus.flowables import HRFlowable

FONT_DIR = "/usr/share/fonts/truetype/dejavu/"
FONT_NORMAL = "OprosSans"
FONT_BOLD = "OprosSans-Bold"
FONT_ITALIC = "OprosSans-Oblique"
RED = colors.HexColor("#C8102E")
DARK = colors.HexColor("#17171A")
GREY = colors.HexColor("#777780")
LIGHT = colors.HexColor("#F4F1F1")
LINE = colors.HexColor("#D9D2D2")

_FONTS_READY = False


def _register_fonts() -> None:
    global _FONTS_READY
    if _FONTS_READY:
        return
    pdfmetrics.registerFont(TTFont(FONT_NORMAL, FONT_DIR + "DejaVuSans.ttf"))
    pdfmetrics.registerFont(TTFont(FONT_BOLD, FONT_DIR + "DejaVuSans-Bold.ttf"))
    pdfmetrics.registerFontFamily(FONT_NORMAL, normal=FONT_NORMAL, bold=FONT_BOLD,
                                  italic=FONT_NORMAL, boldItalic=FONT_BOLD)
    _FONTS_READY = True


def _safe(v) -> str:
    """Текст для reportlab Paragraph (экранирование + переносы строк)."""
    return escape(str(v if v is not None else "")).replace("\n", "<br/>")


def _fmt_dt(value) -> str:
    if not value:
        return ""
    try:
        s = str(value).replace("Z", "+00:00")
        d = datetime.fromisoformat(s)
        if d.tzinfo is None:
            d = d.replace(tzinfo=ZoneInfo("UTC"))
        return d.astimezone(ZoneInfo("Asia/Yekaterinburg")).strftime("%d.%m.%Y %H:%M")
    except Exception:
        return str(value)


def _section_from_summary(summary: str, heading: str) -> list[str]:
    """Вытаскивает пункты раздела из плоской сводки summary()."""
    lines = (summary or "").splitlines()
    out: list[str] = []
    started = False
    for line in lines:
        if line.strip() == heading:
            started = True
            continue
        if started:
            if not line.strip():
                if out:
                    break
                continue
            s = line.strip()
            if s.startswith("• "):
                out.append(s[2:].strip())
            else:
                out.append(s)
    return out


def build_opros_pdf(row: dict) -> bytes:
    """Собирает PDF из строки public.opros_responses (RPC opros_get)."""
    _register_fonts()
    buf = io.BytesIO()

    contact = row.get("contact") or {}
    view = row.get("view") or []
    files = row.get("files") or []
    answers = row.get("answers") or {}
    summary = row.get("summary") or ""
    number = str(row.get("id") or "").zfill(4)
    date_text = _fmt_dt(row.get("created_at"))
    object_name = (view[0][1] if view and isinstance(view[0], list) and len(view[0]) > 1 else answers.get("obj", ""))

    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=17 * mm,
        rightMargin=17 * mm,
        topMargin=15 * mm,
        bottomMargin=17 * mm,
        title=f"Опросный лист JanPro №{number}",
        author="JanPro.ru",
        subject="Опросный лист для проекта электрощита",
    )
    W = doc.width

    st = {
        "brand": ParagraphStyle("brand", fontName=FONT_BOLD, fontSize=9, leading=11, textColor=RED,
                               spaceAfter=3, alignment=TA_LEFT),
        "title": ParagraphStyle("title", fontName=FONT_BOLD, fontSize=20, leading=25,
                                textColor=DARK, spaceBefore=2, spaceAfter=5),
        "meta": ParagraphStyle("meta", fontName=FONT_NORMAL, fontSize=8.5, leading=12,
                               textColor=GREY, alignment=TA_RIGHT),
        "lead": ParagraphStyle("lead", fontName=FONT_NORMAL, fontSize=10, leading=14,
                               textColor=DARK, spaceAfter=5),
        "h2": ParagraphStyle("h2", fontName=FONT_BOLD, fontSize=12, leading=15, textColor=DARK,
                             spaceBefore=11, spaceAfter=6),
        "body": ParagraphStyle("body", fontName=FONT_NORMAL, fontSize=9, leading=13,
                               textColor=DARK),
        "small": ParagraphStyle("small", fontName=FONT_NORMAL, fontSize=8, leading=11,
                                textColor=GREY),
        "bullet": ParagraphStyle("bullet", fontName=FONT_NORMAL, fontSize=8.6, leading=12,
                                 leftIndent=10, firstLineIndent=-8, textColor=DARK,
                                 spaceAfter=2.5),
        "cell": ParagraphStyle("cell", fontName=FONT_NORMAL, fontSize=8.1, leading=10.5,
                               textColor=DARK),
        "cellb": ParagraphStyle("cellb", fontName=FONT_BOLD, fontSize=8.1, leading=10.5,
                                textColor=DARK),
        "cellhead": ParagraphStyle("cellhead", fontName=FONT_BOLD, fontSize=7.5, leading=9,
                                   textColor=colors.white),
        "label": ParagraphStyle("label", fontName=FONT_BOLD, fontSize=8.5, leading=11,
                                textColor=DARK),
    }

    story = []
    story.append(Paragraph("JANPRO.RU · ЗАЯВКА С САЙТА · ОПРОСНЫЙ ЛИСТ", st["brand"]))
    left = Paragraph("Опросный лист<br/>для проекта электрощита", st["title"])
    right = Paragraph("Заявка <b>№ " + _safe(number) + "</b><br/>" + _safe(date_text or ""),
                      st["meta"])
    ht = Table([[left, right]], colWidths=[W - 55 * mm, 55 * mm])
    ht.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))
    story.append(ht)
    story.append(Spacer(1, 4))
    story.append(HRFlowable(width="100%", thickness=2.2, color=RED, spaceAfter=7))

    # Контактная карточка
    contact_parts = []
    if contact.get("name"):
        contact_parts.append("Имя: " + str(contact.get("name")))
    if contact.get("phone"):
        contact_parts.append("Телефон: " + str(contact.get("phone")))
    if contact.get("how"):
        contact_parts.append("Связь: " + str(contact.get("how")))
    if contact.get("nomail"):
        contact_parts.append("Почта: нет")
    elif contact.get("email"):
        contact_parts.append("Почта: " + str(contact.get("email")))
    if contact.get("city"):
        contact_parts.append("Город: " + str(contact.get("city")))
    story.append(Paragraph(_safe("  ·  ".join(contact_parts)), st["body"]))
    if contact.get("comment"):
        story.append(Spacer(1, 2))
        story.append(Paragraph("<b>Комментарий:</b> " + _safe(contact.get("comment")), st["body"]))

    if answers.get("assembly") == "yes":
        story.append(Spacer(1, 3))
        story.append(Paragraph("<font color='#C8102E'><b>Нужна сборка щита.</b></font>", st["body"]))
    story.append(Spacer(1, 3))
    story.append(Paragraph("<b>Объект:</b> " + _safe(object_name), st["body"]))

    # Ответы
    story.append(Paragraph("ОТВЕТЫ", st["h2"]))
    data = [[Paragraph("№", st["cellhead"]), Paragraph("Пункт", st["cellhead"]),
             Paragraph("Ответ", st["cellhead"])]]
    for i, pair in enumerate(view, 1):
        q = pair[0] if isinstance(pair, (list, tuple)) and len(pair) > 0 else ""
        a = pair[1] if isinstance(pair, (list, tuple)) and len(pair) > 1 else ""
        data.append([Paragraph(str(i), st["cell"]), Paragraph(_safe(q), st["cellb"]),
                     Paragraph(_safe(a), st["cell"])])
    table = LongTable(data, colWidths=[8 * mm, 45 * mm, W - 53 * mm], repeatRows=1)
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), DARK),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 4.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4.5),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, LIGHT]),
        ("LINEBELOW", (0, 0), (-1, 0), 1, DARK),
        ("LINEBELOW", (0, 1), (-1, -1), 0.35, LINE),
    ]))
    story.append(table)

    # Блоки из сводки инженера
    attention = _section_from_summary(summary, "НА ЧТО ОБРАТИТЬ ВНИМАНИЕ")
    if attention:
        story.append(Paragraph("НА ЧТО ОБРАТИТЬ ВНИМАНИЕ", st["h2"]))
        for item in attention:
            story.append(Paragraph("• " + _safe(item), st["bullet"]))

    docs = _section_from_summary(summary, "ЗАПРОСИТЬ ПАСПОРТА / ИНСТРУКЦИИ")
    if docs:
        story.append(Paragraph("ЗАПРОСИТЬ ПАСПОРТА / ИНСТРУКЦИИ", st["h2"]))
        for item in docs:
            story.append(Paragraph("• " + _safe(item), st["bullet"]))

    if files:
        story.append(Paragraph("ПРИЛОЖЕННЫЕ ФАЙЛЫ", st["h2"]))
        for f in files:
            nm = f.get("name") if isinstance(f, dict) else str(f)
            story.append(Paragraph("• " + _safe(nm), st["bullet"]))

    story.append(Spacer(1, 8))
    story.append(HRFlowable(width="100%", thickness=0.7, color=LINE, spaceAfter=4))
    story.append(Paragraph(
        "Заявка создана на janpro.ru/opros.html · Ответы команде: janpro.ru/opros-admin.html · "
        "ID: " + _safe(row.get("response_id", "")), st["small"]))

    def footer(canv, doc_):
        canv.saveState()
        canv.setFont(FONT_NORMAL, 7.5)
        canv.setFillColor(GREY)
        canv.drawString(17 * mm, 9 * mm, "JanPro.ru · опросный лист для проекта электрощита")
        canv.drawRightString(A4[0] - 17 * mm, 9 * mm, "стр. " + str(doc_.page))
        canv.setStrokeColor(RED)
        canv.setLineWidth(0.7)
        canv.line(17 * mm, 13 * mm, A4[0] - 17 * mm, 13 * mm)
        canv.restoreState()

    doc.build(story, onFirstPage=footer, onLaterPages=footer)
    return buf.getvalue()
