import { Excel } from "../../common/classes/excel.class.js";
import { TransactionReportRow } from "../interfaces/index.js";
import ExcelJS from 'exceljs';

const HEADER_FILL = 'FF1F4E78';
const BAND_FILL = 'FFDDEBF7';
const TOTAL_FILL = 'FFBDD7EE';
const BORDER_COLOR = 'FF9BC2E6';
const WHITE = 'FFFFFFFF';

export class TransactionsExport extends Excel<TransactionReportRow> {
    constructor(public transactions: TransactionReportRow[]) {
        super(transactions);
    }

    title() { return 'Marcajes'; }
    headings() {
        return [
            { header: 'Nombre', width: 35 },
            { header: 'Código', width: 12 },
            { header: 'Posición', width: 25 },
            { header: 'Departamento', width: 25 },
            { header: 'Primer Marcaje', width: 22 },
            { header: 'Ultimo Marcaje', width: 22 },
            { header: 'Total horas', width: 14 },
        ];
    }
    map(t: TransactionReportRow) {
        return [
            t.name, t.pin, t.last_name, t.dept_name,
            this.formatDate(t.first_event_time),
            this.formatDate(t.last_event_time),
            this.hoursBetween(t.first_event_time, t.last_event_time),
        ];
    }

    private formatDate(value: Date) { return new Date(value).toLocaleString('es-GT', { hourCycle: 'h23' }); }

    private hoursBetween(from: Date, to: Date) {
        const diff = new Date(to).getTime() - new Date(from).getTime();
        return Math.round((diff / 3_600_000) * 100) / 100;
    }

    protected async build(ws: ExcelJS.Worksheet) {
        await super.build(ws);

        ws.addRow(['Total general', this.data.length]);
    }

    protected styles(ws: ExcelJS.Worksheet) {
        const columns = this.headings().length;
        const lastDataRow = this.data.length + 1;
        const totalRow = lastDataRow + 1;
        const thin: Partial<ExcelJS.Border> = { style: 'thin', color: { argb: BORDER_COLOR } };
        const border: Partial<ExcelJS.Borders> = { top: thin, left: thin, bottom: thin, right: thin };
        const solid = (argb: string): ExcelJS.Fill => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });

        ws.getColumn(columns).numFmt = '0.00';
        ws.views = [{ state: 'frozen', ySplit: 1 }];
        ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: lastDataRow, column: columns } };

        const header = ws.getRow(1);
        header.height = 24;
        for (let col = 1; col <= columns; col++) {
            const cell = header.getCell(col);
            cell.fill = solid(HEADER_FILL);
            cell.font = { bold: true, color: { argb: WHITE } };
            cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
            cell.border = { ...border, bottom: { style: 'medium', color: { argb: HEADER_FILL } } };
        }

        for (let r = 2; r <= lastDataRow; r++) {
            const row = ws.getRow(r);
            for (let col = 1; col <= columns; col++) {
                const cell = row.getCell(col);
                cell.border = border;
                cell.alignment = { vertical: 'middle', horizontal: col === 2 || col >= 5 ? 'center' : 'left' };
                if (r % 2 === 1) cell.fill = solid(BAND_FILL);
            }
        }

        const total = ws.getRow(totalRow);
        for (let col = 1; col <= columns; col++) {
            const cell = total.getCell(col);
            cell.fill = solid(TOTAL_FILL);
            cell.font = { bold: true, color: { argb: HEADER_FILL } };
            cell.alignment = { vertical: 'middle', horizontal: col === 2 ? 'center' : 'left' };
            cell.border = { ...border, top: { style: 'double', color: { argb: HEADER_FILL } } };
        }
    }
}
