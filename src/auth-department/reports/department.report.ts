import { DepartmentReportRow } from "../interfaces/index.js";
import { Excel } from "../../common/classes/excel.class.js";
import ExcelJS from 'exceljs';

export class DepartmentsReport extends Excel<DepartmentReportRow> {
    constructor(public departments: DepartmentReportRow[]) {
        super(departments);
    }

    title() { return 'Departamentos'; }
    headings() {
        return ['Código', 'Nombre'];
    }
    map(d: DepartmentReportRow) { return [d.code, d.name]; }

    protected async build(ws: ExcelJS.Worksheet) {
        await super.build(ws);
    }
}
