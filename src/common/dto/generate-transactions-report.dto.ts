import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsDate, IsInt, IsNotEmpty, IsOptional, IsString, Max, Min } from "class-validator";

export class GenerateTransactionsReportDto {
    @ApiProperty({
        description: 'Fecha de inicio del reporte (inclusiva, UTC)',
        type: String,
        format: 'date',
        example: '2026-10-12',
    })
    @IsDate()
    @Type(() => Date)
    start_date: Date;

    @ApiProperty({
        description: 'Fecha de fin del reporte (incluye el día completo, UTC). No puede estar a más de 7 días de start_date',
        type: String,
        format: 'date',
        example: '2026-10-18',
    })
    @IsDate()
    @Type(() => Date)
    end_date: Date;

    @ApiPropertyOptional({
        description: 'Solo reporte de descuentos: filtra por planta (1 = Planta Tejar, 2 = Planta Parramos). Si se omite incluye todas',
        type: Number,
        enum: [1, 2],
        example: 1,
    })
    @IsOptional()
    @IsInt()
    @Min(1)
    @Max(2)
    place: number;

    @ApiPropertyOptional({
        description: 'Solo reporte de transacciones: ID del departamento (auth_department) por el cual filtrar. Si se omite incluye todos',
        example: '4028898594b7f9660194b7fb25b00010',
    })
    @IsOptional()
    @IsString()
    @IsNotEmpty()
    department_id: string;
}
