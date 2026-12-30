export interface EmployeeList {
    id: string;
    name: string;
    last_name: string;
    pin: string;
    createdBy: string;
    updatedBy: string;
    department: string;
    departmentCode: string;
    hasPhoto: boolean;
    photoUrl: string;
    position: string;
    hasTransaction?: boolean;
}

export interface EmployeeReportRow {
    pin: string;
    name: string;
    last_name: string;
    authDepartment:{ name: string, code: string  }
}