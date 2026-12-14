import { DiscountReportRow } from "../interfaces/index.js";
import { Excel, ExcelColumn } from "../../common/classes/excel.class.js";
import ExcelJS from 'exceljs';

export class DiscountsReport extends Excel<DiscountReportRow> {
    constructor(public discounts: DiscountReportRow[]) {
        super(discounts);
    }

    title() { return 'Descuentos'; }
    headings(): ExcelColumn[] {
        return [
            { header: 'Código', width: 12 },
            { header: 'Nombre', width: 35 },
            { header: 'Posición', width: 20 },
            { header: 'Fecha', width: 14 },
            { header: 'Monto Total', width: 15 },
        ];
    }
    map(d: DiscountReportRow) {
        return [d.code, d.name, d.position, this.formatDate(d.date), d.amount];
    }

    private formatDate(value: string) {
        return new Date(`${value}T00:00:00Z`).toLocaleDateString('es-GT', { timeZone: 'UTC' });
    }

    protected async build(ws: ExcelJS.Worksheet) {
        await super.build(ws);
        ws.getColumn(5).numFmt = '#,##0.00';
    }
}
