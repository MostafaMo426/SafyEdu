import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  IsBoolean,
  IsInt,
  IsNumber,
  IsArray,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateCategoryDto {
  @ApiProperty() @IsString() @IsNotEmpty() nameAr: string;
  @ApiProperty() @IsString() @IsNotEmpty() nameEn: string;
  @ApiPropertyOptional() @IsOptional() @IsString() icon?: string;
}

export class UpdateCategoryDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @IsNotEmpty() nameAr?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @IsNotEmpty() nameEn?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() icon?: string;
}

export class CreateItemDto {
  @ApiProperty() @IsUUID() categoryId: string;
  @ApiProperty() @IsString() @IsNotEmpty() nameAr: string;
  @ApiProperty() @IsString() @IsNotEmpty() nameEn: string;
  @ApiProperty({ description: 'Price in EGP' })
  @Type(() => Number) @IsNumber() @Min(0.01) price: number;
  @ApiPropertyOptional() @IsOptional() @IsString() imageUrl?: string;
  @ApiPropertyOptional({ default: true })
  @IsOptional() @IsBoolean() isAvailable?: boolean;
  @ApiPropertyOptional({
    description: 'Remaining units; omit for untracked stock',
    nullable: true,
  })
  @IsOptional() @IsInt() @Min(0) stockCount?: number | null;
  @ApiPropertyOptional({ type: [String], description: 'Allergen keywords' })
  @IsOptional() @IsArray() @IsString({ each: true }) allergens?: string[];
}

export class UpdateItemDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() categoryId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @IsNotEmpty() nameAr?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @IsNotEmpty() nameEn?: string;
  @ApiPropertyOptional()
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0.01) price?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() imageUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isAvailable?: boolean;
  @ApiPropertyOptional({ nullable: true })
  @IsOptional() @IsInt() @Min(0) stockCount?: number | null;
  @ApiPropertyOptional({ type: [String] })
  @IsOptional() @IsArray() @IsString({ each: true }) allergens?: string[];
}

export class CatalogueQueryDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @ApiPropertyOptional({ default: 50 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) pageSize?: number;
  @ApiPropertyOptional() @IsOptional() @IsUUID() categoryId?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() @Type(() => Boolean) includeUnavailable?: boolean;
}
