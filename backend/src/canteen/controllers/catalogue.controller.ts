import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  HttpCode,
  HttpStatus,
  Version,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SystemRole } from '@prisma/client';
import { Roles } from '../../auth/decorators/roles.decorator';
import { CatalogueService } from '../services/catalogue.service';
import {
  CreateCategoryDto,
  UpdateCategoryDto,
  CreateItemDto,
  UpdateItemDto,
  CatalogueQueryDto,
} from '../dto/catalogue.dto';

const CATALOGUE_WRITERS = [
  SystemRole.SCHOOL_ADMIN,
  SystemRole.VICE_PRINCIPAL,
] as SystemRole[];

@ApiTags('Canteen - Catalogue')
@ApiBearerAuth('access-token')
@Controller({ path: 'canteen', version: '1' })
export class CatalogueController {
  constructor(private readonly catalogue: CatalogueService) {}

  @Get('categories')
  @Version('1')
  listCategories() {
    return this.catalogue.listCategories();
  }

  @Roles(...CATALOGUE_WRITERS)
  @Post('categories')
  @Version('1')
  @HttpCode(HttpStatus.CREATED)
  createCategory(@Body() dto: CreateCategoryDto) {
    return this.catalogue.createCategory(dto);
  }

  @Roles(...CATALOGUE_WRITERS)
  @Patch('categories/:id')
  @Version('1')
  updateCategory(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.catalogue.updateCategory(id, dto);
  }

  @Get('items')
  @Version('1')
  listItems(@Query() query: CatalogueQueryDto) {
    return this.catalogue.listItems(query);
  }

  @Roles(...CATALOGUE_WRITERS)
  @Post('items')
  @Version('1')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a menu item with price, availability and stock' })
  createItem(@Body() dto: CreateItemDto) {
    return this.catalogue.createItem(dto);
  }

  @Roles(...CATALOGUE_WRITERS)
  @Patch('items/:id')
  @Version('1')
  @ApiOperation({ summary: 'Update price, availability or stock count' })
  updateItem(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateItemDto) {
    return this.catalogue.updateItem(id, dto);
  }
}
