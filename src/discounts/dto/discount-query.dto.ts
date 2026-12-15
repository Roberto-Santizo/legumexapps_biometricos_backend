import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsInt, IsOptional, Max, Min } from "class-validator";
import { PaginationDto } from "../../common/dto/pagination.dto.js";
import { Type } from "class-transformer";
import { User } from "../../auth/entities/user.entity.js";

export class DiscountQueryDto extends PaginationDto {
    @ApiPropertyOptional({
        description: 'Filtra por código (pin) del empleado (búsqueda parcial)',
        type: String,
        example: '1001',
    })
    @IsOptional()
    code: string;

    @ApiPropertyOptional({
        description: 'Filtra por fecha del descuento. Acepta `YYYY-MM-DD`, un rango `desde,hasta` o una fecha ISO',
        type: String,
        example: '2026-11-01,2026-11-12',
    })
    @IsOptional()
    date: string;

    @ApiPropertyOptional({
        description: 'Filtra por planta del descuento: 1 = Planta Tejar, 2 = Planta Parramos',
        type: Number,
        enum: [1, 2],
        example: 1,
    })
    @IsOptional()
    @IsInt()
    @Type(() => Number)
    @Min(1)
    @Max(2)
    place: number;
}