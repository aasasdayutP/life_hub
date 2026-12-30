import {
  type EntryType,
  getMonthEnd,
  sumSatang,
  TYPE_LABEL,
  type WalletEntry,
} from "@/lib/wallet";
import { createZip } from "./zip";

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const REL =
  "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PACKAGE = "http://schemas.openxmlformats.org/package/2006";
const DRAWING = "http://schemas.openxmlformats.org/drawingml/2006";
const TYPE = "application/vnd.openxmlformats-officedocument";

// สีเดียวกับกราฟในหน้าเว็บ
const COLOR: Record<EntryType, string> = {
  income: "4F59BD",
  expense: "C2622D",
};

// ลำดับใน cellXfs ของ styles.xml
const STYLE = {
  normal: 0,
  title: 1,
  header: 2,
  money: 3,
  percent: 4,
  date: 5,
  month: 6,
  totalLabel: 7,
  totalMoney: 8,
  heading: 9,
};

type Cell =
  | null
  | { text: string; style?: number }
  | { value: number; formula?: string; style?: number };
type Series = { nameRef: string; name: string; color: string; column: string };

function escapeXml(text: string) {
  return (
    text
      // อักขระควบคุมใส่ใน XML ไม่ได้
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
  );
}

function toSerial(date: string) {
  return Date.parse(`${date}T00:00:00Z`) / 86_400_000 + 25_569;
}

function renderRows(rows: Cell[][]) {
  return rows
    .map((cells, rowIndex) => {
      const row = rowIndex + 1;
      const content = cells
        .map((cell, columnIndex) => {
          if (!cell) return "";

          const attributes = `r="${String.fromCharCode(65 + columnIndex)}${row}" s="${cell.style ?? STYLE.normal}"`;

          // ข้อความเก็บเป็นตัวหนังสือล้วน โน้ตที่ขึ้นต้นด้วย = จะไม่กลายเป็นสูตร
          if ("text" in cell) {
            return `<c ${attributes} t="inlineStr"><is><t xml:space="preserve">${escapeXml(cell.text)}</t></is></c>`;
          }

          return `<c ${attributes}>${cell.formula ? `<f>${escapeXml(cell.formula)}</f>` : ""}<v>${cell.value}</v></c>`;
        })
        .join("");

      return `<row r="${row}">${content}</row>`;
    })
    .join("");
}

function renderSheet(
  rows: Cell[][],
  widths: number[],
  { frozenRows = 0, extra = "" }: { frozenRows?: number; extra?: string } = {}
) {
  const pane = frozenRows
    ? `<pane ySplit="${frozenRows}" topLeftCell="A${frozenRows + 1}" activePane="bottomLeft" state="frozen"/>`
    : "";

  return `${XML}<worksheet xmlns="${MAIN}" xmlns:r="${REL}"><sheetViews><sheetView showGridLines="0" workbookViewId="0">${pane}</sheetView></sheetViews><cols>${widths
    .map(
      (width, index) =>
        `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`
    )
    .join("")}</cols><sheetData>${renderRows(rows)}</sheetData>${extra}</worksheet>`;
}

function renderRels(links: [type: string, target: string][]) {
  return `${XML}<Relationships xmlns="${PACKAGE}/relationships">${links
    .map(
      ([type, target], index) =>
        `<Relationship Id="rId${index + 1}" Type="${REL}/${type}" Target="${target}"/>`
    )
    .join("")}</Relationships>`;
}

function renderChart({
  title,
  sheet,
  firstRow,
  rows,
  labelFormat,
  horizontal = false,
  series,
}: {
  title: string;
  sheet: string;
  firstRow: number;
  rows: { label: string | number; values: number[] }[];
  labelFormat?: string;
  horizontal?: boolean;
  series: Series[];
}) {
  const lastRow = firstRow + rows.length - 1;
  const range = (column: string) =>
    `'${sheet}'!$${column}$${firstRow}:$${column}$${lastRow}`;
  const points = (values: (string | number)[]) =>
    `<c:ptCount val="${values.length}"/>${values
      .map(
        (value, index) =>
          `<c:pt idx="${index}"><c:v>${escapeXml(String(value))}</c:v></c:pt>`
      )
      .join("")}`;
  const labels = points(rows.map((row) => row.label));
  const categories = labelFormat
    ? `<c:numRef><c:f>${range("A")}</c:f><c:numCache><c:formatCode>${escapeXml(labelFormat)}</c:formatCode>${labels}</c:numCache></c:numRef>`
    : `<c:strRef><c:f>${range("A")}</c:f><c:strCache>${labels}</c:strCache></c:strRef>`;
  const textStyle = (size: number, bold = false) =>
    `<a:defRPr sz="${size}" b="${bold ? 1 : 0}"><a:solidFill><a:srgbClr val="55575A"/></a:solidFill></a:defRPr>`;
  const axisText = `<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr>${textStyle(900)}</a:pPr><a:endParaRPr lang="th-TH"/></a:p></c:txPr>`;
  const noLine = "<c:spPr><a:ln><a:noFill/></a:ln></c:spPr>";

  return `${XML}<c:chartSpace xmlns:c="${DRAWING}/chart" xmlns:a="${DRAWING}/main" xmlns:r="${REL}"><c:roundedCorners val="0"/><c:chart><c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr>${textStyle(1300, true)}</a:pPr><a:r><a:rPr lang="th-TH" sz="1300" b="1"/><a:t>${escapeXml(title)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/><c:plotArea><c:layout/><c:barChart><c:barDir val="${horizontal ? "bar" : "col"}"/><c:grouping val="clustered"/><c:varyColors val="0"/>${series
    .map(
      ({ nameRef, name, color, column }, index) =>
        `<c:ser><c:idx val="${index}"/><c:order val="${index}"/><c:tx><c:strRef><c:f>'${sheet}'!${nameRef}</c:f><c:strCache>${points([name])}</c:strCache></c:strRef></c:tx><c:spPr><a:solidFill><a:srgbClr val="${color}"/></a:solidFill></c:spPr><c:invertIfNegative val="0"/>${
          horizontal
            ? `<c:dLbls><c:numFmt formatCode="#,##0" sourceLinked="0"/><c:spPr><a:noFill/></c:spPr>${axisText}<c:showLegendKey val="0"/><c:showVal val="1"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/><c:showBubbleSize val="0"/></c:dLbls>`
            : ""
        }<c:cat>${categories}</c:cat><c:val><c:numRef><c:f>${range(column)}</c:f><c:numCache><c:formatCode>#,##0.00</c:formatCode>${points(rows.map((row) => row.values[index]))}</c:numCache></c:numRef></c:val></c:ser>`
    )
    .join(
      ""
    )}<c:gapWidth val="60"/><c:axId val="1"/><c:axId val="2"/></c:barChart><c:catAx><c:axId val="1"/><c:scaling><c:orientation val="${horizontal ? "maxMin" : "minMax"}"/></c:scaling><c:delete val="0"/><c:axPos val="${horizontal ? "l" : "b"}"/><c:numFmt formatCode="${escapeXml(labelFormat ?? "General")}" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="low"/>${axisText}<c:crossAx val="2"/><c:crosses val="autoZero"/><c:auto val="0"/></c:catAx><c:valAx><c:axId val="2"/><c:scaling><c:orientation val="minMax"/><c:min val="0"/></c:scaling><c:delete val="${horizontal ? 1 : 0}"/><c:axPos val="${horizontal ? "t" : "l"}"/>${
    horizontal
      ? ""
      : '<c:majorGridlines><c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="DCDCD9"/></a:solidFill></a:ln></c:spPr></c:majorGridlines>'
  }<c:numFmt formatCode="#,##0" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/>${noLine}${axisText}<c:crossAx val="1"/><c:crosses val="autoZero"/></c:valAx></c:plotArea>${
    series.length > 1
      ? `<c:legend><c:legendPos val="b"/><c:overlay val="0"/>${axisText}</c:legend>`
      : ""
  }<c:plotVisOnly val="1"/></c:chart></c:chartSpace>`;
}

function renderDrawing(
  charts: { name: string; fromRow: number; toRow: number }[]
) {
  return `${XML}<xdr:wsDr xmlns:xdr="${DRAWING}/spreadsheetDrawing" xmlns:a="${DRAWING}/main">${charts
    .map(
      ({ name, fromRow, toRow }, index) =>
        `<xdr:twoCellAnchor><xdr:from><xdr:col>4</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${fromRow}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>14</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${toRow}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${index + 2}" name="${escapeXml(name)}" descr="${escapeXml(name)}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="${DRAWING}/chart"><c:chart xmlns:c="${DRAWING}/chart" xmlns:r="${REL}" r:id="rId${index + 1}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`
    )
    .join("")}</xdr:wsDr>`;
}

const STYLES = `${XML}<styleSheet xmlns="${MAIN}"><numFmts count="3"><numFmt numFmtId="164" formatCode="#,##0.00;[Red]\\-#,##0.00"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/><numFmt numFmtId="166" formatCode="mmm\\ yyyy"/></numFmts><fonts count="4"><font><sz val="11"/><name val="Tahoma"/></font><font><b/><sz val="16"/><name val="Tahoma"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Tahoma"/></font><font><b/><sz val="11"/><name val="Tahoma"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF536845"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top style="thin"><color rgb="FF111111"/></top><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="10">${[
  [0, 0, 0, 0],
  [0, 1, 0, 0],
  [0, 2, 2, 0],
  [164, 0, 0, 0],
  [10, 0, 0, 0],
  [165, 0, 0, 0],
  [166, 0, 0, 0],
  [0, 3, 0, 1],
  [164, 3, 0, 1],
  [0, 3, 0, 0],
]
  .map(
    ([format, font, fill, border]) =>
      `<xf numFmtId="${format}" fontId="${font}" fillId="${fill}" borderId="${border}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>`
  )
  .join("")}</cellXfs></styleSheet>`;

/** period = YYYY-MM (แยกรายวัน) หรือ YYYY (แยกรายเดือน) */
export function createWalletWorkbook({
  title,
  period,
  entries,
}: {
  title: string;
  period: string;
  entries: WalletEntry[];
}) {
  const isMonth = period.length === 7;
  const periodSheet = isMonth ? "รายวัน" : "รายเดือน";
  const text = (value: string, style?: number): Cell => ({ text: value, style });
  const money = (
    satang: number,
    formula: string,
    style = STYLE.money
  ): Cell => ({ value: satang / 100, formula, style });
  const total = (type: EntryType, list = entries) =>
    sumSatang(list.filter((entry) => entry.category.entry_type === type));

  // ชีต "รายการ" เป็น Table ชื่อ Entries เพิ่มแถวต่อท้ายแล้วสูตรทุกชีตนับให้เอง
  const columns = ["วันที่", "ประเภท", "หมวด", "จำนวนเงิน", "โน้ต"];
  const sorted = [...entries].sort((a, b) =>
    a.entry_date.localeCompare(b.entry_date)
  );
  const entryRows: Cell[][] = [
    columns.map((name) => text(name, STYLE.header)),
    ...sorted.map((entry): Cell[] => [
      { value: toSerial(entry.entry_date), style: STYLE.date },
      text(TYPE_LABEL[entry.category.entry_type]),
      text(entry.category.category_name),
      { value: entry.amount, style: STYLE.money },
      entry.note ? text(entry.note) : null,
    ]),
  ];
  const tableRef = `A1:E${entryRows.length}`;

  // ชีต "สรุป"
  const summary: Cell[][] = [
    [text(title, STYLE.title)],
    [],
    ...(["income", "expense"] as const).map((type): Cell[] => [
      text(TYPE_LABEL[type]),
      money(
        total(type),
        `SUMIFS(Entries[จำนวนเงิน],Entries[ประเภท],"${TYPE_LABEL[type]}")`
      ),
    ]),
    [
      text("คงเหลือ", STYLE.totalLabel),
      money(total("income") - total("expense"), "B3-B4", STYLE.totalMoney),
    ],
  ];
  const categoryCharts: {
    type: EntryType;
    firstRow: number;
    rows: { label: string; values: number[] }[];
  }[] = [];

  for (const type of ["expense", "income"] as const) {
    const sums = new Map<string, number>();

    for (const entry of entries) {
      if (entry.category.entry_type !== type) continue;

      const name = entry.category.category_name;
      sums.set(name, (sums.get(name) ?? 0) + sumSatang([entry]));
    }

    if (sums.size === 0) continue;

    const rows = [...sums].sort((a, b) => b[1] - a[1]);
    const totalCell = type === "income" ? "$B$3" : "$B$4";

    summary.push(
      [],
      [text(`${TYPE_LABEL[type]}ตามหมวด`, STYLE.heading)],
      [
        text("หมวด", STYLE.header),
        text(TYPE_LABEL[type], STYLE.header),
        text("สัดส่วน", STYLE.header),
      ]
    );
    const firstRow = summary.length + 1;

    for (const [name, satang] of rows) {
      const row = summary.length + 1;

      summary.push([
        text(name),
        // SUMPRODUCT เทียบชื่อตรงตัว ชื่อหมวดที่มี * หรือ ? จึงไม่เพี้ยน
        money(
          satang,
          `SUMPRODUCT((Entries[ประเภท]="${TYPE_LABEL[type]}")*(Entries[หมวด]=A${row})*Entries[จำนวนเงิน])`
        ),
        {
          value: satang / total(type),
          formula: `IF(${totalCell}=0,0,B${row}/${totalCell})`,
          style: STYLE.percent,
        },
      ]);
    }

    const lastRow = summary.length;
    summary.push([
      text("รวม", STYLE.totalLabel),
      money(total(type), `SUM(B${firstRow}:B${lastRow})`, STYLE.totalMoney),
      text("", STYLE.totalLabel),
    ]);
    categoryCharts.push({
      type,
      firstRow,
      rows: rows.map(([label, satang]) => ({ label, values: [satang / 100] })),
    });
  }

  // ชีต "รายวัน" หรือ "รายเดือน"
  const slots = isMonth
    ? Array.from(
        { length: Number(getMonthEnd(period).slice(8)) },
        (_, index) => `${period}-${String(index + 1).padStart(2, "0")}`
      )
    : Array.from(
        { length: 12 },
        (_, index) => `${period}-${String(index + 1).padStart(2, "0")}`
      );
  const periodValues = slots.map((slot) => {
    const list = entries.filter((entry) => entry.entry_date.startsWith(slot));

    return {
      serial: toSerial(isMonth ? slot : `${slot}-01`),
      income: total("income", list),
      expense: total("expense", list),
    };
  });
  const periodFormula = (type: EntryType, row: number) =>
    `SUMIFS(Entries[จำนวนเงิน],Entries[ประเภท],"${TYPE_LABEL[type]}",Entries[วันที่],">="&A${row},Entries[วันที่],"<"&${isMonth ? `A${row}+1` : `EDATE(A${row},1)`})`;
  const periodRows: Cell[][] = [
    [isMonth ? "วันที่" : "เดือน", "รายรับ", "รายจ่าย", "คงเหลือ"].map((name) =>
      text(name, STYLE.header)
    ),
    ...periodValues.map(({ serial, income, expense }, index): Cell[] => {
      const row = index + 2;

      return [
        { value: serial, style: isMonth ? STYLE.date : STYLE.month },
        money(income, periodFormula("income", row)),
        money(expense, periodFormula("expense", row)),
        money(income - expense, `B${row}-C${row}`),
      ];
    }),
  ];
  const lastPeriodRow = periodRows.length;
  periodRows.push([
    text("รวม", STYLE.totalLabel),
    ...(["B", "C", "D"] as const).map((column) =>
      money(
        {
          B: total("income"),
          C: total("expense"),
          D: total("income") - total("expense"),
        }[column],
        `SUM(${column}2:${column}${lastPeriodRow})`,
        STYLE.totalMoney
      )
    ),
  ]);

  // ในเดือนเดียว เงินเดือนก้อนเดียวจะกดแท่งรายจ่ายจนมองไม่เห็น จึงแสดงแค่รายจ่าย
  const periodTypes: EntryType[] = isMonth ? ["expense"] : ["income", "expense"];
  const charts = [
    {
      name: `${periodTypes.map((type) => TYPE_LABEL[type]).join("และ")}${periodSheet}`,
      height: 17,
      xml: (name: string) =>
        renderChart({
          title: name,
          sheet: periodSheet,
          firstRow: 2,
          rows: periodValues.map((value) => ({
            label: value.serial,
            values: periodTypes.map((type) => value[type] / 100),
          })),
          labelFormat: isMonth ? "d" : "mmm",
          series: periodTypes.map((type) => ({
            nameRef: type === "income" ? "$B$1" : "$C$1",
            name: TYPE_LABEL[type],
            color: COLOR[type],
            column: type === "income" ? "B" : "C",
          })),
        }),
    },
    ...categoryCharts.map(({ type, firstRow, rows }) => ({
      name: `${TYPE_LABEL[type]}ตามหมวด`,
      height: Math.max(8, Math.ceil(rows.length * 1.4) + 4),
      xml: (name: string) =>
        renderChart({
          title: name,
          sheet: "สรุป",
          firstRow,
          rows,
          horizontal: true,
          series: [
            {
              nameRef: `$B$${firstRow - 1}`,
              name: TYPE_LABEL[type],
              color: COLOR[type],
              column: "B",
            },
          ],
        }),
    })),
  ];
  let nextRow = 1;
  const anchors = charts.map(({ name, height }) => {
    const fromRow = nextRow;
    nextRow += height + 1;

    return { name, fromRow, toRow: fromRow + height };
  });

  const sheets = ["สรุป", periodSheet, "รายการ"];
  const files: Record<string, string> = {
    "[Content_Types].xml": `${XML}<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${TYPE}.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${TYPE}.spreadsheetml.styles+xml"/>${sheets.map((_, index) => `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="${TYPE}.spreadsheetml.worksheet+xml"/>`).join("")}<Override PartName="/xl/tables/table1.xml" ContentType="${TYPE}.spreadsheetml.table+xml"/><Override PartName="/xl/drawings/drawing1.xml" ContentType="${TYPE}.drawing+xml"/>${charts.map((_, index) => `<Override PartName="/xl/charts/chart${index + 1}.xml" ContentType="${TYPE}.drawingml.chart+xml"/>`).join("")}</Types>`,
    "_rels/.rels": renderRels([["officeDocument", "xl/workbook.xml"]]),
    "xl/workbook.xml": `${XML}<workbook xmlns="${MAIN}" xmlns:r="${REL}"><sheets>${sheets.map((name, index) => `<sheet name="${name}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`).join("")}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`,
    "xl/_rels/workbook.xml.rels": renderRels([
      ...sheets.map((_, index): [string, string] => [
        "worksheet",
        `worksheets/sheet${index + 1}.xml`,
      ]),
      ["styles", "styles.xml"],
    ]),
    "xl/styles.xml": STYLES,
    "xl/worksheets/sheet1.xml": renderSheet(summary, [28, 18, 12, 4], {
      extra: '<drawing r:id="rId1"/>',
    }),
    "xl/worksheets/_rels/sheet1.xml.rels": renderRels([
      ["drawing", "../drawings/drawing1.xml"],
    ]),
    "xl/worksheets/sheet2.xml": renderSheet(periodRows, [16, 18, 18, 18], {
      frozenRows: 1,
    }),
    "xl/worksheets/sheet3.xml": renderSheet(entryRows, [14, 12, 24, 16, 40], {
      frozenRows: 1,
      extra: '<tableParts count="1"><tablePart r:id="rId1"/></tableParts>',
    }),
    "xl/worksheets/_rels/sheet3.xml.rels": renderRels([
      ["table", "../tables/table1.xml"],
    ]),
    "xl/tables/table1.xml": `${XML}<table xmlns="${MAIN}" id="1" name="Entries" displayName="Entries" ref="${tableRef}" totalsRowShown="0"><autoFilter ref="${tableRef}"/><tableColumns count="${columns.length}">${columns.map((name, index) => `<tableColumn id="${index + 1}" name="${name}"/>`).join("")}</tableColumns><tableStyleInfo name="TableStyleLight1" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>`,
    "xl/drawings/drawing1.xml": renderDrawing(anchors),
    "xl/drawings/_rels/drawing1.xml.rels": renderRels(
      charts.map((_, index) => ["chart", `../charts/chart${index + 1}.xml`])
    ),
  };

  charts.forEach(({ name, xml }, index) => {
    files[`xl/charts/chart${index + 1}.xml`] = xml(name);
  });

  return new Blob(createZip(files), {
    type: `${TYPE}.spreadsheetml.sheet`,
  });
}
