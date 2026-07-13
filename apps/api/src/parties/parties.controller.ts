import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PartiesService } from './parties.service';
import { CreatePartyDto, DiscoverQueryDto, JoinPartyDto, UpdatePartyDto } from './dto';
import { JwtAuthGuard } from '../auth/guards';
import { CurrentUser } from '../auth/decorators';

@ApiTags('parties')
@Controller('parties')
export class PartiesController {
  constructor(private readonly parties: PartiesService) {}

  @Get()
  discover(@Query() query: DiscoverQueryDto) {
    return this.parties.discover(query);
  }

  @Get(':code')
  find(@Param('code') code: string) {
    return this.parties.findByCode(code);
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  create(@CurrentUser() user: { id: string }, @Body() dto: CreatePartyDto) {
    return this.parties.create(user.id, dto);
  }

  @Post(':code/join')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  join(@CurrentUser() user: { id: string }, @Param('code') code: string, @Body() dto: JoinPartyDto) {
    return this.parties.join(user.id, code, dto);
  }

  @Patch(':code')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  update(@CurrentUser() user: { id: string }, @Param('code') code: string, @Body() dto: UpdatePartyDto) {
    return this.parties.update(user.id, code, dto);
  }

  @Post(':code/kick/:userId')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  kick(@CurrentUser() user: { id: string }, @Param('code') code: string, @Param('userId') userId: string) {
    return this.parties.kick(user.id, code, userId);
  }
}
