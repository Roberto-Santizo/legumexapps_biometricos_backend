import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsDateString, IsOptional, Matches } from "class-validator";

export class EmployeesByLineQueryDto {
    @ApiPropertyOptional({
        description: 'Día (YYYY-MM-DD) en el que se valida si cada empleado tiene transacciones. Si se omite, hasTransaction es false en todos',
        type: String,
        example: '2026-12-28',
    })
    @IsOptional()
    @IsDateString({ strict: true })
    @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date debe tener el formato YYYY-MM-DD' })
    date?: string;
}
