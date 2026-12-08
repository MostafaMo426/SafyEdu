import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { currentTenantStore } from '../../tenant/tenant-context';
import {
  CreateCategoryDto,
  UpdateCategoryDto,
  CreateItemDto,
  UpdateItemDto,
  CatalogueQueryDto,
} from '../dto/catalogue.dto';

const ITEM_SELECT = {
  id: true, categoryId: true, nameAr: true, nameEn: true,
  price: true, imageUrl: true, isAvailable: true, stockCount: true,
  allergens: true, createdAt: true,
  category: { select: { id: true, nameEn: true, nameAr: true } },
} as const;

@Injectable()
export class CatalogueService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Categories ──────────────────────────────────────────────────

  async listCategories() {
    return this.prisma.canteenCategory.findMany({
      orderBy: { nameEn: 'asc' },
      include: { _count: { select: { items: true } } },
    });
  }

  private requireTenantId(): string {
    const store = currentTenantStore();
    if (!store || store.bypass || !store.tenantId) {
      throw new BadRequestException('Tenant context required');
    }
    return store.tenantId;
  }

  async createCategory(dto: CreateCategoryDto) {
    return this.prisma.canteenCategory.create({
      data: { ...dto, tenantId: this.requireTenantId() },
    });
  }

  async updateCategory(id: string, dto: UpdateCategoryDto) {
    const existing = await this.prisma.canteenCategory.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Category not found');
    return this.prisma.canteenCategory.update({ where: { id }, data: dto });
  }

  // ── Items ───────────────────────────────────────────────────────

  async listItems(query: CatalogueQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 50;
    const where: Prisma.CanteenItemWhereInput = {};
    if (query.categoryId) where.categoryId = query.categoryId;
    if (!query.includeUnavailable) where.isAvailable = true;

    const [data, total] = await Promise.all([
      this.prisma.canteenItem.findMany({
        where,
        select: ITEM_SELECT,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.canteenItem.count({ where }),
    ]);
    return { data, total, page, pageSize };
  }

  async createItem(dto: CreateItemDto) {
    const category = await this.prisma.canteenCategory.findUnique({
      where: { id: dto.categoryId },
      select: { id: true },
    });
    if (!category) throw new NotFoundException('Category not found');
    if (dto.stockCount != null && dto.isAvailable === false) {
      throw new BadRequestException('Cannot stock an unavailable item');
    }
    return this.prisma.canteenItem.create({
      data: {
        categoryId: dto.categoryId,
        nameAr: dto.nameAr,
        nameEn: dto.nameEn,
        price: new Prisma.Decimal(dto.price),
        imageUrl: dto.imageUrl,
        isAvailable: dto.isAvailable ?? true,
        stockCount: dto.stockCount ?? null,
        allergens: dto.allergens ?? [],
        tenantId: this.requireTenantId(),
      },
      select: ITEM_SELECT,
    });
  }

  async updateItem(id: string, dto: UpdateItemDto) {
    const existing = await this.prisma.canteenItem.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Item not found');
    if (dto.categoryId) {
      const category = await this.prisma.canteenCategory.findUnique({
        where: { id: dto.categoryId },
        select: { id: true },
      });
      if (!category) throw new NotFoundException('Category not found');
    }
    const data: Prisma.CanteenItemUpdateInput = {};
    if (dto.categoryId !== undefined) {
      data.category = { connect: { id: dto.categoryId } };
    }
    for (const key of ['nameAr', 'nameEn', 'imageUrl', 'isAvailable', 'stockCount', 'allergens'] as const) {
      if (dto[key] !== undefined) (data as any)[key] = dto[key];
    }
    if (dto.price !== undefined) data.price = new Prisma.Decimal(dto.price);
    return this.prisma.canteenItem.update({ where: { id }, data, select: ITEM_SELECT });
  }
}
