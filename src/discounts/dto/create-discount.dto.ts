import { ApiProperty } from "@nestjs/swagger";
import { IsDateString, IsInt, IsNumber, IsOptional, IsString, Max, Min } from "class-validator";

export class CreateDiscountDto {
    @ApiProperty({
        description: 'Código (pin) del empleado en ZKBioAccess al que se aplica el descuento',
        type: String,
        example: '1001',
    })
    @IsString()
    code: string;

    @ApiProperty({
        description: 'Monto del descuento',
        type: Number,
        minimum: 0.1,
        example: 25.5,
    })
    @IsNumber()
    @Min(0.1)
    amount: number;

    @ApiProperty({
        description: 'Fecha del descuento (YYYY-MM-DD). Si se omite se usa la fecha actual',
        type: String,
        format: 'date',
        required: false,
        example: '2026-11-12',
    })
    @IsOptional()
    @IsString()
    date: string;

    @ApiProperty({
        description: 'Planta del descuento: 1 = Planta Tejar, 2 = Planta Parramos',
        type: Number,
        enum: [1, 2],
        example: 1,
    })
    @IsInt()
    @Min(1)
    @Max(2)
    place: number;
}
