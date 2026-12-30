import { AccLevelEmployee } from '../acc-level/entities/acc_level_employee.js';
import { AccLevelEmployeeResource } from '../acc-level/resources/acc_level_employee.resource.js';
import { BadRequestException, HttpException, Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { CreateEmployeeDto } from './dto/create-employee.dto.js';
import { DatabaseHelpers } from '../common/providers/database-helpers.js';
import { DateHandlerService } from '../common/services/date-handler.service.js';
import { EmailService } from '../common/services/email.service.js';
import { Employee } from './entities/employee.entity.js';
import { EmployeeResource } from './resources/employee.resource.js';
import { EmployeesQueryDto } from './dto/employees-query.dto.js';
import { Filters } from '../common/providers/filters.js';
import { paginate } from '../common/helpers/paginate.js';
import { imageToBase64 } from '../common/helpers/base-64-enconder.js';
import { inactivateEmployeeEmail } from '../common/emails/inactivate-employee.email.js';
import { InjectDisk, StorageDisk } from '@nestjs/storage';
import { InjectRepository } from '@nestjs/typeorm';
import { MSSQL_CONNECTION } from '../common/constants/connections.js';
import { In, Like, Repository } from 'typeorm';
import { chunk } from '../common/helpers/chunk.js';
import { User } from '../auth/entities/user.entity.js';
import { ZkBioaccessService } from './services/zkbioaccess.service.js';
import { UpdateEmployeeDto } from './dto/update-employee.dto.js';
import { InactiveEmployeesService } from '../inactive-employees/inactive-employees.service.js';
import { PhotosService } from '../photos/photos.service.js';
import { EmployeeTransactionsService } from '../employee-transactions/employee-transactions.service.js';
import { EmployeesReport } from './reports/employees.report.js';

@Injectable()
export class EmployeesService {

  private readonly logger = new Logger(EmployeesService.name);

  constructor(
    @InjectRepository(Employee, MSSQL_CONNECTION)
    private readonly employeeRepository: Repository<Employee>,

    @InjectRepository(AccLevelEmployee, MSSQL_CONNECTION)
    private readonly accLevelEmployeeRepository: Repository<AccLevelEmployee>,

    private readonly filters: Filters,
    private readonly databaseHelpers: DatabaseHelpers,
    private readonly dateHandler: DateHandlerService,
    private readonly zkBioaccessService: ZkBioaccessService,
    private readonly emailService: EmailService,
    private readonly inactiveEmployeeService: InactiveEmployeesService,
    private readonly photosService: PhotosService,
    private readonly employeeTransactionsService: EmployeeTransactionsService,
  ) { }

  async create(createEmployeeDto: CreateEmployeeDto, file: any, user: User) {
    try {
      const exists = await this.employeeRepository.findOneBy({ pin: createEmployeeDto.pin });
      if (exists) throw new BadRequestException(`El empleado con código ${createEmployeeDto.pin} ya existe`);

      await this.saveInZkBioaccess(createEmployeeDto, file, user);

      return 'Empleado Creado Correctamente';
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.log('Error al crear o actualizar empleado');
      throw new InternalServerErrorException('Hubo un error');
    }
  }

  async update(id: string, updateEmployeeDto: UpdateEmployeeDto, file: any, user: User) {
    try {
      const employee = await this.employeeRepository.findOneBy({ id });
      if (!employee) throw new NotFoundException(`El usuario con ID ${id} no existe`);

      await this.saveInZkBioaccess({ ...updateEmployeeDto, pin: employee.pin }, file, user);

      return 'Empleado Actualizado Correctamente';
    } catch (error) {
      if (error instanceof HttpException) throw error;
      console.log(error);
      throw new InternalServerErrorException('Hubo un error');
    }
  }

  async createOrUpdate(createEmployeeDto: CreateEmployeeDto, image?: string) {
    return this.zkBioaccessService.createOrUpdateEmployee(createEmployeeDto, image);
  }

  async findAll(employeesQueryDto: EmployeesQueryDto) {
    const { limit = 10, offset = 0, auth_dept_code, ...filters } = employeesQueryDto;

    const where = this.filters.buildWhere<Employee, Omit<EmployeesQueryDto, 'auth_dept_code'>>(filters, { like: ['name', 'auth_dept_id', 'pin', 'last_name'] });

    if (auth_dept_code) where.authDepartment = { code: auth_dept_code };

    const [employees, total] = await this.employeeRepository.findAndCount({
      take: limit,
      skip: offset,
      where,
    });

    return paginate(EmployeeResource.collection(employees), total, limit, offset);
  }

  async findEmployeesByLineCode(code: string, date?: string) {
    const employees = await this.employeeRepository.find({
      where: { last_name: Like(`%${code}%`) },
      order: { last_name: 'ASC' }
    });

    const pinsWithTransactions = date
      ? await this.employeeTransactionsService.findPinsWithTransactionsOnDate(employees.map(({ pin }) => pin), date)
      : new Set<string>();

    return EmployeeResource.collection(employees, pinsWithTransactions);
  }

  async findEmployeesByDepartmentCode(code: string) {
    const employees = await this.employeeRepository.find({
      where: { authDepartment: { code: Like(`%${code}%`) } },
      order: { last_name: 'ASC' }
    });

    return EmployeeResource.collection(employees);
  }

  async getAll() {
    const employees = await this.employeeRepository.find();
    return employees;
  }

  async findOne(pin: string) {
    const employee = await this.employeeRepository.findOne({ where: { pin } });

    if (!employee) throw new NotFoundException(`El usuario con CÓDIGO ${pin} no existe`);

    return EmployeeResource.employeeList(employee);
  }

  async findOneRaw(id: string) {
    const employee = await this.employeeRepository.findOneBy({ id });
    if (!employee) throw new NotFoundException(`El usuario con ID ${id} no existe`);
    return employee;
  }

  async existsByPin(pin: string) {
    return this.employeeRepository.existsBy({ pin });
  }

  async findOneByPin(pin: string) {
    const employee = await this.employeeRepository.findOneBy({ pin });
    if (!employee) throw new NotFoundException(`El usuario con código ${pin} no existe`);
    return employee;
  }

  async findManyByPins(pins: string[]) {
    const unique = [...new Set(pins)];
    const results = await Promise.all(
      chunk(unique, 1000).map(group =>
        this.employeeRepository.find({ select: { pin: true, name: true, last_name: true }, where: { pin: In(group) }, loadEagerRelations: false }),
      ),
    );
    return results.flat();
  }

  async findOneByPinWithRelations(pin: string) {
    const employee = await this.employeeRepository.findOne({ where: { pin }, relations: { authDepartment: true } });
    if (!employee) throw new NotFoundException(`El usuario con código ${pin} no existe`);
    return employee;
  }

  async remove(pin: string, user: User) {
    const employee = await this.findOneByPin(pin);
    const photo = await this.photosService.getPhotoByCode(pin);
    await this.inactiveEmployeeById(employee.id, user);
    await this.inactiveEmployeeService.remove(pin);
    if (photo) await this.photosService.remove(photo.id);
    return 'Empleado Dado de baja permanentemente';
  }

  async updateEmployeePhoto(pin: string, file: any, user: User) {
    await this.findOneByPin(pin);

    const base64 = imageToBase64(file);
    const flag = await this.zkBioaccessService.updateEmployeePhoto(pin, base64);

    if (!flag) throw new BadRequestException("Hubo un error al actualizar la foto del empleado, asegurese que el rostro aparezca dentro de la misma");
    await this.photosService.updatePhotoByPin(pin, file, user);

    return 'Foto actualizada correctamente';
  }

  async getEmployeeLevels(id: string) {
    const employeeLevels = await this.accLevelEmployeeRepository.find({ where: { pers_person_id: id } });
    return AccLevelEmployeeResource.accLevelEmployeeCollection(employeeLevels);
  }

  async inactiveEmployeeById(id: string, user: User) {
    try {
      const employee = await this.findOneRaw(id);
      await this.zkBioaccessService.inactivateEmployee({ pin: employee.pin, leaveType: 1, leaveDate: this.dateHandler.getCurrentDate() });

      void this.emailService.sendMail('Baja de Empleado', inactivateEmployeeEmail({
        pin: employee.pin,
        last_name: employee.last_name,
        name: employee.name,
        leave_date: this.dateHandler.getCurrentDate(),
        created_at: this.dateHandler.getCurrentDate(),
        department: employee.authDepartment.name,
        updater_name: user.name,
        updater_username: user.email
      })).catch(error => this.logger.error(`No se pudo enviar el correo de baja del empleado ${employee.pin}`, error));
      return 'Empleado dado de baja correctamente.'
    } catch (error) {
      this.databaseHelpers.handleExeptions(error);
    }
  }

  private async saveInZkBioaccess(createEmployeeDto: CreateEmployeeDto, file: any, user: User) {
    const base64 = file ? imageToBase64(file) : undefined;
    const flag = await this.zkBioaccessService.createOrUpdateEmployee(createEmployeeDto, base64);
    if (!flag && file) throw new BadRequestException("Hubo un error al guardar la foto del empleado, asegurese que el rostro aparezca dentro de la misma");
    if (file) {
      await this.photosService.create({ code: createEmployeeDto.pin }, user, file);
    }
  }

  public async exportEmployees() {
    const employees = await this.employeeRepository.find({ select: { pin: true, name: true, last_name: true, authDepartment: { name: true, code: true } } })
    const buffer = await new EmployeesReport(employees).toBuffer();
    return buffer;
  }
}
