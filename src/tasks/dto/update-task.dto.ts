import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID, Matches } from 'class-validator';
import { InactivationField } from '../interfaces/index.js';

export class UpdateTaskDto {
    @ApiPropertyOptional({ description: 'Nueva planificación semanal; el scheduled_at final debe caer en su semana', format: 'uuid', example: '3f2b8c1e-6d4a-4b9e-9c1a-2e7f5d8a9b10' })
    @IsOptional()
    @IsUUID()
    planification_id?: string;

    @ApiPropertyOptional({ description: 'Nueva fecha programada (YYYY-MM-DD); debe ser hoy o posterior', example: '2026-11-04' })
    @IsOptional()
    @IsDateString({ strict: true })
    @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'scheduled_at debe tener el formato YYYY-MM-DD' })
    scheduled_at?: string;

    @ApiPropertyOptional({ description: 'Nueva posición en texto libre (solo movimiento); se guarda en last_name al ejecutar', example: 'POS-001' })
    @IsOptional()
    @IsString()
    @IsNotEmpty()
    position?: string;

    @ApiPropertyOptional({ description: 'Nuevo departamento (solo alta y movimiento)', example: '4028898594b7f9660194b7fb5d7a0300' })
    @IsOptional()
    @IsString()
    auth_dept_id?: string;

    @ApiPropertyOptional({ description: 'Nuevos niveles de acceso separados por coma (solo alta y movimiento)', example: '4028898594b7f9660194b7fb5d7a0430' })
    @IsOptional()
    @IsString()
    accLevelIds?: string;

    @ApiPropertyOptional({ description: 'Nuevo nombre (solo alta)', example: 'Juan Carlos' })
    @IsOptional()
    @IsString()
    name?: string;

    @ApiPropertyOptional({ description: 'Nueva posición del empleado, se guarda en last_name (solo alta)', example: 'POS-001' })
    @IsOptional()
    @IsString()
    lastName?: string;

    @ApiPropertyOptional({ description: 'Nuevo tipo de baja (solo baja)', enum: InactivationField, example: InactivationField.TEMP })
    @IsOptional()
    @IsEnum(InactivationField)
    type?: InactivationField;
}
