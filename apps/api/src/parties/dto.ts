import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { PartyVisibility } from '@partydeck/database';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

export class CreatePartyDto {
  @ApiProperty({ example: 'IEM Cologne Grand Final Watch' })
  @IsString()
  @MinLength(3)
  @MaxLength(80)
  name!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiProperty({ enum: PartyVisibility })
  @IsEnum(PartyVisibility)
  visibility!: PartyVisibility;

  @ApiPropertyOptional({ description: 'Required when visibility=PASSWORD' })
  @IsOptional()
  @IsString()
  @MinLength(4)
  password?: string;

  @ApiPropertyOptional({ example: 'esl_csgo', description: 'Twitch channel login' })
  @IsOptional()
  @IsString()
  channelLogin?: string;

  @ApiPropertyOptional({ example: 'Counter-Strike 2' })
  @IsOptional()
  @IsString()
  game?: string;

  @ApiPropertyOptional({ example: 'en' })
  @IsOptional()
  @IsString()
  language?: string;

  @ApiPropertyOptional({ default: 50 })
  @IsOptional()
  @IsInt()
  @Min(2)
  @Max(1000)
  maxUsers?: number;
}

export class UpdatePartyDto extends PartialType(CreatePartyDto) {}

export class JoinPartyDto {
  @ApiPropertyOptional({ description: 'Required for PASSWORD parties' })
  @IsOptional()
  @IsString()
  password?: string;

  @ApiPropertyOptional({ description: 'Invitation token for INVITE_ONLY parties' })
  @IsOptional()
  @IsString()
  inviteToken?: string;
}

export class DiscoverQueryDto {
  @IsOptional() @IsString() game?: string;
  @IsOptional() @IsString() language?: string;
  @IsOptional() @IsEnum(PartyVisibility) visibility?: PartyVisibility;
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsInt() @Min(1) page?: number = 1;
  @IsOptional() @IsInt() @Min(1) @Max(100) limit?: number = 20;
  @IsOptional() @IsBoolean() trending?: boolean;
}
