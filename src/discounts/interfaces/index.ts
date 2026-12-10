export interface DiscountReportRow {
    code: string;
    amount: number;
    date: Date;
}

export interface DiscountInterface {
    id: string;
    code: string;
    amount: number;
    date: Date;
    place: number;
    createdAt: string;
    updatedAt: string;
    createdBy: string;
}
