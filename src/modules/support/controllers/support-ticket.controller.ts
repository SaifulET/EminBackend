import { Body, Controller, Delete, Get, Headers, Param, Patch, Post, Query } from '@nestjs/common';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { ParseObjectIdPipe } from '../../../common/pipes/parse-object-id.pipe';
import { CreateSupportTicketDto } from '../dto/create-support-ticket.dto';
import { OpenHelpTicketDto } from '../dto/open-help-ticket.dto';
import { ReplySupportMessageDto } from '../dto/reply-support-message.dto';
import { UpdateSupportTicketDto } from '../dto/update-support-ticket.dto';
import { SupportTicketService } from '../services/support-ticket.service';

@Controller('support-tickets')
export class SupportTicketController {
  constructor(private readonly service: SupportTicketService) {}

  @Post('help')
  openHelp(@Body() dto: OpenHelpTicketDto, @Headers('authorization') authorization?: string) {
    return this.service.openHelp(dto, authorization);
  }

  @Get('mine')
  findMine(@Headers('authorization') authorization?: string) {
    return this.service.findMine(authorization);
  }

  @Post(':id/messages')
  reply(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: ReplySupportMessageDto,
    @Headers('authorization') authorization?: string,
  ) {
    return this.service.reply(id, dto, authorization);
  }

  @Post()
  create(@Body() dto: CreateSupportTicketDto, @Headers('authorization') authorization?: string) {
    return this.service.create(dto, authorization);
  }

  @Get()
  findAll(@Query() query: PaginationQueryDto, @Headers('authorization') authorization?: string) {
    return this.service.findAll(query, authorization);
  }

  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string, @Headers('authorization') authorization?: string) {
    return this.service.findOne(id, authorization);
  }

  @Patch(':id')
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateSupportTicketDto,
    @Headers('authorization') authorization?: string,
  ) {
    return this.service.update(id, dto, authorization);
  }

  @Delete(':id')
  remove(@Param('id', ParseObjectIdPipe) id: string, @Headers('authorization') authorization?: string) {
    return this.service.remove(id, authorization);
  }
}
