import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsEmail,
  IsUUID,
  IsInt,
  IsDateString,
  MinLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { SystemRole, UserStatus, Gender } from '@prisma/client';

export class ListUsersQueryDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @ApiPropertyOptional({ default: 20 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) pageSize?: number;
  @ApiPropertyOptional({ enum: SystemRole })
  @IsOptional() @IsEnum(SystemRole) systemRole?: SystemRole;
  @ApiPropertyOptional({ enum: UserStatus })
  @IsOptional() @IsEnum(UserStatus) status?: UserStatus;
  @ApiPropertyOptional({ description: 'Match email or name (substring)' })
  @IsOptional() @IsString() search?: string;
}

export class CreateUserDto {
  @ApiProperty() @IsEmail() email: string;
  @ApiProperty({ minLength: 8 }) @IsString() @MinLength(8) password: string;
  @ApiProperty() @IsString() @IsNotEmpty() firstNameAr: string;
  @ApiProperty() @IsString() @IsNotEmpty() lastNameAr: string;
  @ApiPropertyOptional() @IsOptional() @IsString() firstNameEn?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() lastNameEn?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() phone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() nationalId?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() dateOfBirth?: string;
  @ApiPropertyOptional({ enum: Gender })
  @IsOptional() @IsEnum(Gender) gender?: Gender;
  @ApiProperty({ enum: SystemRole }) @IsEnum(SystemRole) systemRole: SystemRole;

  // Profile fields — required for the matching systemRole.
  @ApiPropertyOptional({ description: 'Required when systemRole=STUDENT' })
  @IsOptional() @IsString() studentCode?: string;
  @ApiPropertyOptional({ description: 'Required when systemRole=TEACHER' })
  @IsOptional() @IsString() teacherCode?: string;
  @ApiPropertyOptional({ description: 'Required when systemRole=BUS_MATRON' })
  @IsOptional() @IsString() badgeNumber?: string;
  @ApiPropertyOptional({
    description: 'PARENT only: studentCode of a child to link',
  })
  @IsOptional() @IsString() linkStudentCode?: string;
  @ApiPropertyOptional({ description: 'PARENT link relationship', example: 'Father' })
  @IsOptional() @IsString() relationship?: string;
}

export class UpdateUserDto {
  @ApiPropertyOptional() @IsOptional() @IsString() firstNameAr?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() lastNameAr?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() firstNameEn?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() lastNameEn?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() phone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() nationalId?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() dateOfBirth?: string;
  @ApiPropertyOptional({ enum: Gender })
  @IsOptional() @IsEnum(Gender) gender?: Gender;
  @ApiPropertyOptional({ enum: UserStatus })
  @IsOptional() @IsEnum(UserStatus) status?: UserStatus;
}
