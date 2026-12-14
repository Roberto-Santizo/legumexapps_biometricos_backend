export interface DiscountReportRow {
    code: string;
    name: string;
    position: string;
    date: string;
    amount: number;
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
