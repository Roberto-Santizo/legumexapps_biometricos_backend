import { ApiProperty } from "@nestjs/swagger";
import { DiscountInterface } from "../interfaces/index.js";

export class DiscountResponse implements DiscountInterface {
    @ApiProperty({ description: 'Identificador único del descuento', format: 'uuid', example: '3f1c2a9e-8b7d-4e6f-9a12-5c4b3d2e1f00' })
    id: string;

    @ApiProperty({ description: 'Código (pin) del empleado', example: '1001' })
    code: string;

    @ApiProperty({ description: 'Monto del descuento', type: Number, example: 25.5 })
    amount: number;

    @ApiProperty({ description: 'Fecha del descuento', type: String, format: 'date', example: '2026-11-12' })
    date: Date;

    @ApiProperty({ description: 'Planta del descuento: 1 = Planta Tejar, 2 = Planta Parramos', type: Number, enum: [1, 2], example: 1 })
    place: number;

    @ApiProperty({ description: 'Fecha de creación del registro', format: 'date-time', example: '2026-11-12T14:30:00.000Z' })
    createdAt: string;

    @ApiProperty({ description: 'Fecha de última actualización del registro', format: 'date-time', example: '2026-11-12T14:30:00.000Z' })
    updatedAt: string;

    @ApiProperty({ description: 'Nombre del usuario que registró el descuento', example: 'Juan Pérez López' })
    createdBy: string;
}
