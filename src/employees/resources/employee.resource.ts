import { Employee } from "../entities/employee.entity.js";
import { EmployeeList } from "../interfaces/interfaces.js";

export class EmployeeResource {

    static collection(employees: Employee[], pinsWithTransactions?: Set<string>): EmployeeList[] {
        return employees.map(employee => this.employeeList(employee, pinsWithTransactions));
    }

    static employeeList(employee: Employee, pinsWithTransactions?: Set<string>): EmployeeList {
        const hasPhoto = employee.photo_path ? true : false;
        const hasDepartment = employee.authDepartment ? true : false;


        return {
            id: employee.id,
            name: employee.name,
            last_name: employee.last_name,
            pin: employee.pin,
            createdBy: employee.creater_name,
            updatedBy: employee.updater_name,
            department: hasDepartment ? employee.authDepartment.name : '',
            departmentCode:  hasDepartment ? employee.authDepartment.code : '',
            hasPhoto: hasPhoto,
            photoUrl: hasPhoto ? this.getPhotoUrl(employee.pin) : '',
            position: employee.last_name,
            ...(pinsWithTransactions && { hasTransaction: pinsWithTransactions.has(employee.pin) })
        };
    }

    static getPhotoUrl(key: string) {
        const appUrl = process.env.APP_URL;
        return `${appUrl}/api/photos/${encodeURIComponent(key)}.jpg`;
    }
}