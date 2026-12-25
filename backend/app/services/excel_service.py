import io
from typing import Any

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter


HEADER_FILL = PatternFill(start_color="292723", end_color="292723", fill_type="solid")
HEADER_FONT = Font(color="F8F6F1", bold=True, size=11)
TITLE_FONT = Font(color="252525", bold=True, size=14)
SUB_FONT = Font(color="A88B62", italic=True, size=10)


def build_excel_workbook(title: str, subtitle: str, headers: list[str], rows: list[list[Any]]) -> io.BytesIO:
    wb = Workbook()
    ws = wb.active
    ws.title = title[:31]

    # Title row
    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=max(len(headers), 1))
    title_cell = ws.cell(row=1, column=1, value=f"Vivah Photos Bharuch — {title}")
    title_cell.font = TITLE_FONT
    title_cell.alignment = Alignment(horizontal="left", vertical="center")
    ws.row_dimensions[1].height = 28

    # Subtitle row
    ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=max(len(headers), 1))
    sub_cell = ws.cell(row=2, column=1, value=subtitle)
    sub_cell.font = SUB_FONT
    sub_cell.alignment = Alignment(horizontal="left", vertical="center")
    ws.row_dimensions[2].height = 18

    # Blank spacer
    ws.row_dimensions[3].height = 8

    # Header row
    for col_idx, header in enumerate(headers, start=1):
        cell = ws.cell(row=4, column=col_idx, value=header)
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    ws.row_dimensions[4].height = 24

    # Data rows
    for row_idx, row_data in enumerate(rows, start=5):
        for col_idx, value in enumerate(row_data, start=1):
            cell = ws.cell(row=row_idx, column=col_idx, value=value)
            cell.alignment = Alignment(vertical="center", wrap_text=True)
        ws.row_dimensions[row_idx].height = 20

    # Auto column widths
    for col_idx in range(1, len(headers) + 1):
        max_len = len(str(headers[col_idx - 1]))
        for row_data in rows[:200]:
            if col_idx - 1 < len(row_data) and row_data[col_idx - 1] is not None:
                max_len = max(max_len, len(str(row_data[col_idx - 1])))
        ws.column_dimensions[get_column_letter(col_idx)].width = min(max(max_len + 4, 14), 48)

    ws.freeze_panes = "A5"

    stream = io.BytesIO()
    wb.save(stream)
    stream.seek(0)
    return stream
