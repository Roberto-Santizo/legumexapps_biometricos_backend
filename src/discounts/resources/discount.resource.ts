import { Discount } from "../entities/discount.entity.js";
import { DiscountInterface } from "../interfaces/index.js";

export class DiscountResource {
    static collection(discounts: Discount[]): DiscountInterface[] {
        return discounts.map(discount => this.toJson(discount));
    }

    static toJson(discount: Discount): DiscountInterface {
        return {
            id: discount.id,
            code: discount.code,
            amount: discount.amount,
            date: discount.date,
            place: discount.place,
            createdAt: discount.createdAt,
            updatedAt: discount.updatedAt,
            createdBy: discount.createdBy.name
        }
    }
}