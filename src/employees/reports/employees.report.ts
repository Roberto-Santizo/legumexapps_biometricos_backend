import { EmployeeReportRow } from "../interfaces/interfaces.js";
import { Excel } from "../../common/classes/excel.class.js";
import ExcelJS from 'exceljs';

export class EmployeesReport extends Excel<EmployeeReportRow> {
    constructor(public discounts: EmployeeReportRow[]) {
        super(discounts);
    }

    title() { return 'Empleados'; }
    headings() {
        return ['Código', 'Nombre', 'Posición', 'Código de Departamento', 'Departamento'];
    }
    map(d: EmployeeReportRow) { return [d.pin, d.name, d.last_name, d.authDepartment.code, d.authDepartment.name]; }

    protected async build(ws: ExcelJS.Worksheet) {
        await super.build(ws);
    }
}
