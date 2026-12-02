import { Injectable, NotFoundException } from '@nestjs/common';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { PageStatus } from '../../../common/enums/domain.enums';
import { AuthService } from '../../auth/auth.service';
import { PageDocument } from '../schemas/page.schema';
import { CreatePageDto } from '../dto/create-page.dto';
import { UpdatePageDto } from '../dto/update-page.dto';
import { PageRepository } from '../repositories/page.repository';

@Injectable()
export class PageService {
  constructor(
    private readonly repository: PageRepository,
    private readonly auth: AuthService,
  ) {}

  async create(dto: CreatePageDto, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.createOne(dto.payload ?? (dto as unknown as Partial<PageDocument>));
  }

  async findAll(query: PaginationQueryDto, authorization?: string) {
    const actor = authorization ? await this.auth.requireUser(authorization).catch(() => null) : null;
    if (actor && this.auth.isAdminUser(actor)) {
      return this.repository.paginate({}, query);
    }
    return this.repository.paginate({ status: PageStatus.PUBLISHED }, query);
  }

  async findOne(id: string, authorization?: string) {
    const page = await this.repository.findOne({ _id: id });
    if (!page) throw new NotFoundException('Page not found.');
    const actor = authorization ? await this.auth.requireUser(authorization).catch(() => null) : null;
    if (page.status !== PageStatus.PUBLISHED && !(actor && this.auth.isAdminUser(actor))) {
      throw new NotFoundException('Page not found.');
    }
    return page;
  }

  async findPublishedBySlug(slug: string) {
    const page = await this.repository.findOne({ slug, status: PageStatus.PUBLISHED });
    if (!page) throw new NotFoundException('Page not found.');
    return page;
  }

  async update(id: string, dto: UpdatePageDto, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.updateOne({ _id: id }, { $set: dto.payload ?? dto });
  }

  async remove(id: string, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.deleteOne({ _id: id });
  }
}
