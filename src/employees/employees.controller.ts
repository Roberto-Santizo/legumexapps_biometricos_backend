import { Auth } from '../auth/decorators/auth.decorator.js';
import { Controller, Get, Post, Patch, Body, Param, Query, UseInterceptors, UploadedFile, BadRequestException, Req, Res, Delete } from '@nestjs/common';
import type { Request, Response } from 'express';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiProduces,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ApiPaginatedResponse } from '../common/decorators/index.js';
import { CreateEmployeeDto } from './dto/create-employee.dto.js';
import { UpdateEmployeeDto } from './dto/update-employee.dto.js';
import { EmployeesByLineQueryDto } from './dto/employees-by-line-query.dto.js';
import { EmployeesQueryDto } from './dto/employees-query.dto.js';
import { EmployeesService } from './employees.service.js';
import { GetUser } from '../auth/decorators/get-user.decorator.js';
import { User } from '../auth/entities/user.entity.js';
import { ValidRoles } from '../auth/interfaces/interfaces.js';
import { EmployeeListResponse } from './resources/employee.response.js';
import { AccLevelEmployeeResponse } from '../acc-level/resources/acc-level.response.js';
import { FileInterceptor } from '@nestjs/platform-express';
import { imageFilter } from '../common/helpers/image-filter.js';

@ApiTags('Empleados')
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: 'Token ausente o inválido ("Token not valid") o el usuario no está activo ("User is not active")',
})
@ApiForbiddenResponse({ description: 'El usuario autenticado no tiene el rol admin o rrhh ("Unauthorized")' })
@Controller('employees')
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) { }

  @Post()
  @Auth(ValidRoles.admin, ValidRoles.rrhh)
  @UseInterceptors(FileInterceptor('file', { fileFilter: imageFilter }))
  @ApiOperation({
    summary: 'Crear empleado',
    description: 'Valida que el PIN no exista y envía el empleado a la API de ZKBioAccess (/person/add). La posición se envía como texto libre en `lastName` y se guarda en el campo de apellidos (last_name). Si se envía foto, se incluye como personPhoto y se guarda en el almacenamiento de fotos como <pin>.jpg; un archivo que no sea imagen se ignora.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'Datos del empleado e imagen opcional (jpg, jpeg, png o gif)',
    schema: {
      type: 'object',
      required: ['name', 'lastName', 'pin', 'deptCode', 'accLevelIds'],
      properties: {
        name: { type: 'string', minLength: 10, example: 'Juan Carlos' },
        lastName: { type: 'string', minLength: 5, example: 'POS-001', description: 'Posición del empleado (se guarda en last_name)' },
        pin: { type: 'string', minLength: 5, example: '10045' },
        deptCode: { type: 'string', example: 'PROD01' },
        accLevelIds: { type: 'string', minLength: 10, example: '4028898594b7f9660194b7fb5d7a0430' },
        accStartTime: { type: 'string', example: '2026-10-15 08:00:00' },
        accEndTime: { type: 'string', example: '2027-10-15 18:00:00' },
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiCreatedResponse({
    description: 'Empleado creado correctamente',
    schema: { type: 'string', example: 'Empleado Creado Correctamente' },
  })
  @ApiBadRequestResponse({
    description: 'Datos inválidos (validación del body o propiedades no permitidas), el empleado con código <pin> ya existe, ZKBioAccess rechazó el empleado (mensaje de ZKBioAccess) o rechazó la foto porque no se detectó el rostro',
  })
  @ApiInternalServerErrorResponse({
    description: 'Error inesperado al crear el empleado ("Hubo un error")',
  })
  create(@UploadedFile() file: any, @Body() createEmployeeDto: CreateEmployeeDto, @GetUser() user: User) {
    return this.employeesService.create(createEmployeeDto, file, user);
  }

  @Patch(':id')
  @Auth(ValidRoles.admin, ValidRoles.rrhh)
  @UseInterceptors(FileInterceptor('file', { fileFilter: imageFilter }))
  @ApiOperation({
    summary: 'Actualizar empleado',
    description: 'Envía el empleado (con el PIN existente) a ZKBioAccess (/person/add). La posición se envía como texto libre en `lastName` y se guarda en el campo de apellidos (last_name). Si se envía foto, se incluye como personPhoto y se guarda como <pin>.jpg; un archivo que no sea imagen se ignora.',
  })
  @ApiParam({
    name: 'id',
    type: String,
    description: 'ID del empleado (32 caracteres)',
    example: '4028898594b7f9660194b7fb5d7a0500',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'Datos del empleado e imagen opcional (jpg, jpeg, png o gif)',
    schema: {
      type: 'object',
      required: ['name', 'lastName', 'deptCode', 'accLevelIds'],
      properties: {
        name: { type: 'string', minLength: 10, example: 'Juan Carlos' },
        lastName: { type: 'string', minLength: 5, example: 'POS-001', description: 'Posición del empleado (se guarda en last_name)' },
        deptCode: { type: 'string', example: 'PROD01' },
        accLevelIds: { type: 'string', minLength: 10, example: '4028898594b7f9660194b7fb5d7a0430' },
        accStartTime: { type: 'string', example: '2026-10-15 08:00:00' },
        accEndTime: { type: 'string', example: '2027-10-15 18:00:00' },
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiOkResponse({
    description: 'Empleado actualizado correctamente',
    schema: { type: 'string', example: 'Empleado Actualizado Correctamente' },
  })
  @ApiBadRequestResponse({
    description: 'Datos inválidos (validación del body o propiedades no permitidas; el PIN no se acepta), ZKBioAccess rechazó el empleado (mensaje de ZKBioAccess) o rechazó la foto porque no se detectó el rostro',
  })
  @ApiNotFoundResponse({ description: 'El usuario con ID <id> no existe' })
  @ApiInternalServerErrorResponse({
    description: 'Error inesperado al actualizar el empleado ("Hubo un error")',
  })
  update(@Param('id') id: string, @UploadedFile() file: any, @Body() updateEmployeeDto: UpdateEmployeeDto, @GetUser() user: User) {
    return this.employeesService.update(id, updateEmployeeDto, file, user);
  }

  @Get()
  @Auth(ValidRoles.admin, ValidRoles.rrhh, ValidRoles.merlot)
  @ApiOperation({
    summary: 'Listar empleados',
    description: 'Devuelve los empleados paginados (con su departamento y el código e ID de su posición), con filtros opcionales por nombre, PIN, posición (`last_name`) e ID de departamento (búsqueda parcial), y por código de departamento (`auth_dept_code`, coincidencia exacta). La respuesta incluye `data`, `total`, `totalPages` y `currentPage`.',
  })
  @ApiPaginatedResponse(EmployeeListResponse, 'Listado paginado de empleados')
  @ApiBadRequestResponse({ description: 'Parámetros de consulta inválidos o no permitidos' })
  findAll(@Query() employeesQueryDto: EmployeesQueryDto) {
    return this.employeesService.findAll(employeesQueryDto);
  }

  @Get('/getEmployeesByLineCode/:code')
  @ApiOperation({
    summary: 'Listar empleados por código de línea',
    description: 'Devuelve los empleados cuya posición (`last_name`) contiene el código de línea, ordenados por posición. `hasTransaction` indica si el empleado tiene transacciones en la fecha enviada en `date`; si no se envía, es false en todos. No requiere autenticación.',
  })
  @ApiParam({
    name: 'code',
    type: String,
    description: 'Código de la línea (búsqueda parcial sobre la posición del empleado)',
    example: '1LDCF',
  })
  @ApiOkResponse({ description: 'Empleados de la línea', type: [EmployeeListResponse] })
  @ApiBadRequestResponse({ description: 'Fecha inválida ("date debe tener el formato YYYY-MM-DD") o parámetros de consulta no permitidos' })
  @ApiInternalServerErrorResponse({ description: 'Error al consultar los empleados o las transacciones en la base de datos' })
  findEmployeesByLineCode(@Param('code') pos: string, @Query() { date }: EmployeesByLineQueryDto) {
    return this.employeesService.findEmployeesByLineCode(pos, date);
  }

  @Get('/getEmployeesByDepartmentCode/:code')
  @Auth(ValidRoles.admin, ValidRoles.rrhh)
  findEmployeesByDepartmentCode(@Param('code') pos: string) {
    return this.employeesService.findEmployeesByDepartmentCode(pos);
  }

  @Get(':code')
  @Auth(ValidRoles.admin, ValidRoles.rrhh, ValidRoles.merlot)
  @ApiOperation({
    summary: 'Obtener empleado',
    description: 'Devuelve los datos de un empleado por su PIN (código), incluyendo su departamento y el código e ID de su posición.',
  })
  @ApiParam({
    name: 'code',
    type: String,
    description: 'PIN (código) del empleado en ZKBioAccess',
    example: 'LEG0001',
  })
  @ApiOkResponse({ description: 'Empleado encontrado', type: EmployeeListResponse })
  @ApiNotFoundResponse({ description: 'El usuario con CÓDIGO <code> no existe' })
  findOne(@Param('code') code: string) {
    return this.employeesService.findOne(code);
  }

  @Get('/levels/getEmployeeLevels/:id')
  @Auth(ValidRoles.admin, ValidRoles.rrhh)
  @ApiOperation({
    summary: 'Listar niveles de acceso del empleado',
    description: 'Devuelve los niveles de acceso asignados a un empleado. Si el empleado no existe o no tiene niveles, devuelve un arreglo vacío.',
  })
  @ApiParam({
    name: 'id',
    type: String,
    description: 'ID del empleado (32 caracteres)',
    example: '4028898594b7f9660194b7fb5d7a0500',
  })
  @ApiOkResponse({ description: 'Niveles de acceso del empleado', type: [AccLevelEmployeeResponse] })
  getEmployeeLevels(@Param('id') id: string) {
    return this.employeesService.getEmployeeLevels(id);
  }

  @Post('/status/inactiveEmployee/:id')
  @Auth(ValidRoles.admin, ValidRoles.rrhh)
  @ApiOperation({
    summary: 'Dar de baja empleado',
    description: 'Busca el empleado por ID, lo da de baja en ZKBioAccess (/person/leave) con tipo de baja 1 y la fecha actual, y envía un correo de notificación ("Baja de Empleado") con los datos del empleado y del usuario que realizó la baja.',
  })
  @ApiParam({
    name: 'id',
    type: String,
    description: 'ID del empleado (32 caracteres)',
    example: '4028898594b7f9660194b7fb5d7a0500',
  })
  @ApiCreatedResponse({
    description: 'Empleado dado de baja correctamente',
    schema: { type: 'string', example: 'Empleado dado de baja correctamente.' },
  })
  @ApiInternalServerErrorResponse({
    description: 'El empleado no existe o hubo un error al comunicarse con ZKBioAccess ("Please check server logs")',
  })
  inactiveEmployeeById(@Param('id') id: string, @GetUser() user: User) {
    return this.employeesService.inactiveEmployeeById(id, user);
  }

  @Post('/updateEmployeePhoto/:pin')
  @Auth(ValidRoles.admin, ValidRoles.rrhh)
  @UseInterceptors(FileInterceptor('file', { fileFilter: imageFilter }))
  @ApiOperation({
    summary: 'Actualizar foto de empleado',
    description: 'Valida que el empleado exista, envía la foto a ZKBioAccess (/person/updatePersonnelPhoto) y la guarda en el almacenamiento de fotos como <pin>.jpg.',
  })
  @ApiParam({
    name: 'pin',
    type: String,
    description: 'PIN (código) del empleado en ZKBioAccess',
    example: '10045',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'Imagen del empleado (jpg, jpeg, png o gif)',
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiCreatedResponse({
    description: 'Foto actualizada correctamente',
    schema: { type: 'string', example: 'Foto actualizada correctamente' },
  })
  @ApiBadRequestResponse({
    description: 'No se envió archivo o no es una imagen válida ("Make sure that the file exists and is an image"), o ZKBioAccess rechazó la foto (mensaje de ZKBioAccess, p. ej. no se detectó el rostro)',
  })
  @ApiNotFoundResponse({ description: 'El usuario con código <pin> no existe' })
  updateEmployeePhoto(@UploadedFile() file: any, @Param('pin') id: string, @GetUser() user: User) {
    if (!file) throw new BadRequestException("Make sure that the file exists and is an image");
    return this.employeesService.updateEmployeePhoto(id, file, user);
  }

  @Delete(':pin')
  @Auth(ValidRoles.admin, ValidRoles.rrhh)
  @ApiOperation({
    summary: 'Eliminar empleado permanentemente',
    description: 'Busca el empleado por PIN, lo da de baja en ZKBioAccess (/person/leave) con tipo de baja 1 y la fecha actual, envía el correo de notificación ("Baja de Empleado") y luego elimina su registro de empleados inactivos.',
  })
  @ApiParam({
    name: 'pin',
    type: String,
    description: 'PIN (código) del empleado en ZKBioAccess',
    example: '10045',
  })
  @ApiOkResponse({
    description: 'Empleado dado de baja permanentemente',
    schema: { type: 'string', example: 'Empleado Dado de baja permanentemente' },
  })
  @ApiNotFoundResponse({
    description: 'El usuario con código <pin> no existe, o el empleado con código <pin> no existe en empleados inactivos',
  })
  @ApiInternalServerErrorResponse({
    description: 'Error al dar de baja el empleado en ZKBioAccess ("Please check server logs")',
  })
  remove(@Param('pin') pin: string, @GetUser() user: User) {
    return this.employeesService.remove(pin, user);
  }

  @Post('/exportEmployees')
  @Auth(ValidRoles.admin, ValidRoles.rrhh)
  @ApiOperation({
    summary: 'Exportar empleados',
    description: 'Genera un archivo Excel (hoja "Empleados" con código y nombre) con todos los empleados registrados en ZKBioAccess (pers_person). El archivo se devuelve como un Buffer serializado en JSON.',
  })
  @ApiCreatedResponse({
    description: 'Archivo Excel (.xlsx) generado, serializado como Buffer',
    schema: {
      type: 'object',
      properties: {
        type: { type: 'string', example: 'Buffer' },
        data: { type: 'array', items: { type: 'integer' }, example: [80, 75, 3, 4] },
      },
    },
  })
  @ApiInternalServerErrorResponse({ description: 'Error al consultar los empleados o al generar el archivo Excel' })
  exportEmployees() {
    return this.employeesService.exportEmployees();
  }
}
