import { CreateDiscountDto } from './dto/create-discount.dto.js';
import { Discount } from './entities/discount.entity.js';
import { DiscountQueryDto } from './dto/discount-query.dto.js';
import { EmployeesService } from '../employees/employees.service.js';
import { Filters } from '../common/providers/filters.js';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { paginate } from '../common/helpers/paginate.js';
import { Between, Repository } from 'typeorm';
import { UpdateDiscountDto } from './dto/update-discount.dto.js';
import { GenerateTransactionsReportDto } from '../common/dto/generate-transactions-report.dto.js';
import { DiscountsReport } from './reports/discounts.report.js';
import { DateHandlerService } from '../common/services/date-handler.service.js';
import { User } from '../auth/entities/user.entity.js';
import { DiscountResource } from './resources/discount.resource.js';
import { DiscountReportRow } from './interfaces/index.js';

@Injectable()
export class DiscountsService {
  constructor(
    @InjectRepository(Discount)
    private readonly discountRepository: Repository<Discount>,
    private readonly dateService: DateHandlerService,

    private readonly employeeService: EmployeesService,
    private readonly filters: Filters,
  ) { }

  async create(createDiscountDto: CreateDiscountDto, user: User) {
    if (!createDiscountDto.date) createDiscountDto.date = this.dateService.getCurrentDate('yyyy-MM-dd');

    await this.employeeService.findOneByPin(createDiscountDto.code);

    const discount = this.discountRepository.create({ ...createDiscountDto, createdBy: user });
    await this.discountRepository.save(discount);
    return DiscountResource.toJson(discount)
  }

  async findAll(discountQueryDto: DiscountQueryDto, user: User) {
    const { limit = 10, offset = 0 } = discountQueryDto;
    const where = this.filters.buildWhere<Discount, DiscountQueryDto>(discountQueryDto, { like: ['code', 'place'], date: ['date'] });

    const canSeeAll = !(user.roles[0] === 'merlot') ? true : false;
    
    const [discounts, total] = await this.discountRepository.findAndCount({
      take: limit,
      skip: offset,
      where:  canSeeAll ? where : { ...where, createdBy: { id: user.id } }
    });

    return paginate(DiscountResource.collection(discounts), total, limit, offset);
  }

  async findOne(id: string) {
    const discount = await this.discountRepository.findOneBy({ id });

    if (!discount) throw new NotFoundException(`El descuento con ID ${id} no existe`);

    return DiscountResource.toJson(discount);
  }

  async update(id: string, updateDiscountDto: UpdateDiscountDto) {
    const discount = await this.discountRepository.preload({ id, ...updateDiscountDto });
    if (!discount) throw new NotFoundException(`El descuento con ID ${id} no existe`);

    await this.discountRepository.save(discount);
    return 'Descuento actualizado correctamente';
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.discountRepository.delete({ id });

    return 'Descuento Eliminado Correctamente';
  }

  async getDiscountReport(generateTransactionsDto: GenerateTransactionsReportDto) {
    const { place } = generateTransactionsDto;
    const where = place ? { date: Between(generateTransactionsDto.start_date, generateTransactionsDto.end_date), place } : { date: Between(generateTransactionsDto.start_date, generateTransactionsDto.end_date) }
    const discounts = await this.discountRepository.find({ select: { code: true, amount: true, date: true }, where, loadEagerRelations: false });
    const employees = await this.employeeService.findManyByPins(discounts.map(d => d.code));
    const employeesByPin = new Map(employees.map(e => [e.pin, e]));

    const grouped = new Map<string, DiscountReportRow>();
    for (const discount of discounts) {
      const date = this.toDateKey(discount.date);
      const key = `${discount.code}|${date}`;
      const row = grouped.get(key);
      if (row) {
        row.amount += Number(discount.amount);
        continue;
      }
      const employee = employeesByPin.get(discount.code);
      grouped.set(key, {
        code: discount.code,
        name: employee?.name ?? '',
        position: employee?.last_name ?? '',
        date,
        amount: Number(discount.amount),
      });
    }

    const rows = [...grouped.values()].sort((a, b) => a.date.localeCompare(b.date) || a.code.localeCompare(b.code, undefined, { numeric: true }));
    return new DiscountsReport(rows).toBuffer();
  }

  private toDateKey(value: Date | string) {
    return typeof value === 'string' ? value.slice(0, 10) : value.toISOString().slice(0, 10);
  }
}
