import { BadRequestException, Injectable } from '@nestjs/common';
import { AuthDepartmentService } from '../auth-department/auth-department.service.js';
import { chunk } from '../common/helpers/chunk.js';
import { EmployeeTransaction } from './entities/employee-transaction.entity.js';
import { EmployeeTransactionQueryDto } from './dto/employee-transaction-query.dto.js';
import { Filters } from '../common/providers/filters.js';
import { GenerateTransactionsReportDto } from '../common/dto/generate-transactions-report.dto.js';
import { InjectRepository } from '@nestjs/typeorm';
import { MSSQL_CONNECTION } from '../common/constants/connections.js';
import { paginate } from '../common/helpers/paginate.js';
import { Repository } from 'typeorm';
import { TransactionReportRow } from './interfaces/index.js';
import { TransactionsExport } from './reports/transaction.report.js';
import { EmployeeTransactionsResource } from './resources/employee-transactions.resource.js';

@Injectable()
export class EmployeeTransactionsService {
  constructor(
    @InjectRepository(EmployeeTransaction, MSSQL_CONNECTION)
    private readonly employeeTransactionRepository: Repository<EmployeeTransaction>,

    private readonly filters: Filters,

    private readonly authDepartmentService: AuthDepartmentService,
  ) { }

  async findAll(employeeTransactionQueryDto: EmployeeTransactionQueryDto) {
    const { limit = 10, offset = 0 } = employeeTransactionQueryDto;

    const where = this.filters.buildWhere<EmployeeTransaction, EmployeeTransactionQueryDto>(employeeTransactionQueryDto,
      { like: ['pin', 'name', 'last_name', 'dept_code', 'dept_name'], date: ['event_time'] });

    const [transactions, total] = await this.employeeTransactionRepository.findAndCount({
      take: limit,
      skip: offset,
      where
    });

    return paginate(EmployeeTransactionsResource.collection(transactions), total, limit, offset);
  }

  async getTransactionsReport(generateTransactionsDto: GenerateTransactionsReportDto) {
    const { start_date, end_date, department_id } = generateTransactionsDto;

    const department = department_id
      ? await this.authDepartmentService.findOne(department_id)
      : null;

    end_date.setUTCDate(end_date.getUTCDate() + 1);

    const query = this.employeeTransactionRepository
      .createQueryBuilder('transaction')
      .select('transaction.pin', 'pin')
      .addSelect('CAST(transaction.event_time AS date)', 'work_date')
      .addSelect('MAX(transaction.name)', 'name')
      .addSelect('MAX(transaction.last_name)', 'last_name')
      .addSelect('MAX(transaction.dept_name)', 'dept_name')
      .addSelect('MIN(transaction.event_time)', 'first_event_time')
      .addSelect('MAX(transaction.event_time)', 'last_event_time')
      .where('transaction.event_time >= :start_date', { start_date })
      .andWhere('transaction.event_time < :end_date', { end_date });

    if (department) {
      query.andWhere('transaction.dept_code = :dept_code', { dept_code: department.code });
    }

    const rows = await query
      .groupBy('transaction.pin')
      .addGroupBy('CAST(transaction.event_time AS date)')
      .orderBy('work_date', 'ASC')
      .addOrderBy('name', 'ASC')
      .getRawMany<TransactionReportRow>();

    const buffer = await new TransactionsExport(rows).toBuffer();
    return buffer;
  }

  async findPinsWithTransactionsOnDate(pins: string[], date: string): Promise<Set<string>> {
    const unique = [...new Set(pins)];
    const results = await Promise.all(
      chunk(unique, 1000).map(group =>
        this.employeeTransactionRepository
          .createQueryBuilder('transaction')
          .select('transaction.pin', 'pin')
          .distinct(true)
          .where('transaction.pin IN (:...pins)', { pins: group })
          .andWhere('transaction.event_time >= CAST(:date AS date)', { date })
          .andWhere('transaction.event_time < DATEADD(day, 1, CAST(:date AS date))', { date })
          .getRawMany<{ pin: string }>(),
      ),
    );
    return new Set(results.flat().map(({ pin }) => pin));
  }

  // private validateDates(startDate: Date, endDate: Date) {

  //   const differenceInMilliseconds =
  //     endDate.getTime() - startDate.getTime();

  //   const oneWeekInMilliseconds = 7 * 24 * 60 * 60 * 1000;

  //   if (differenceInMilliseconds > oneWeekInMilliseconds) {
  //     throw new BadRequestException(
  //       'El rango de fechas no puede ser mayor a una semana',
  //     );
  //   }
  // }
}
