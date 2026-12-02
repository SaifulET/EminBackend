import { Injectable, OnModuleInit } from '@nestjs/common';
import { Types } from 'mongoose';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { RawPayloadDto } from '../../../common/dto/raw-payload.dto';
import { SubscriptionPlanRepository } from '../repositories/subscription-plan.repository';

const money = (amount: number) => Types.Decimal128.fromString(amount.toFixed(2));

const DISPLAYED_PLANS = [
  {
    name: 'Standard',
    slug: 'starter',
    monthlyPrice: money(0),
    yearlyPrice: money(0),
    currency: 'CHF',
    description: '1 Fachgebiet wählbar — ideal zum Starten.',
    features: [
      '1 Fachgebiet wählbar',
      'Standardsichtbarkeit bei der Suche',
      'Nur 1 Inserat gleichzeitig möglich',
      'Jederzeit kündbar',
    ],
    notIncluded: ['Erhöhte Sichtbarkeit bei der Suche', 'Mehrere Inserate gleichzeitig'],
    popular: false,
    active: true,
  },
  {
    name: 'Pro',
    slug: 'professional-pro',
    monthlyPrice: money(2.5),
    yearlyPrice: money(25.0),
    currency: 'CHF',
    description: 'Mehr Fachgebiete & erhöhte Sichtbarkeit — 2 Monate geschenkt im Jahresabo.',
    features: [
      'Bis zu 5 Fachgebiete wählbar',
      'Erhöhte Sichtbarkeit bei der Suche',
      '3 Inserate gleichzeitig möglich',
      'Jederzeit kündbar',
    ],
    notIncluded: ['Höchste Platzierung bei der Suche'],
    popular: true,
    active: true,
  },
  {
    name: 'Premium',
    slug: 'enterprise-agency',
    monthlyPrice: money(4.95),
    yearlyPrice: money(49.5),
    currency: 'CHF',
    description: 'Unbegrenzte Fachgebiete & höchste Platzierung — 2 Monate geschenkt im Jahresabo.',
    features: [
      'Unbegrenzte Fachgebiete wählbar',
      'Höchste Platzierung bei der Suche',
      '5 Inserate gleichzeitig möglich',
      'Jederzeit kündbar',
    ],
    notIncluded: [],
    popular: false,
    active: true,
  },
];

@Injectable()
export class SubscriptionPlanService implements OnModuleInit {
  constructor(private readonly repository: SubscriptionPlanRepository) {}

  async onModuleInit() {
    for (const plan of DISPLAYED_PLANS) {
      const existing = await this.repository.findOne({ slug: plan.slug });
      if (!existing) {
        await this.repository.createOne(plan);
      }
    }
  }

  create(dto: RawPayloadDto) {
    return this.repository.createOne(dto.payload ?? {});
  }

  findAll(query: PaginationQueryDto) {
    return this.repository.paginate({}, query);
  }

  findOne(id: string) {
    return this.repository.findOne({ _id: id });
  }

  update(id: string, dto: RawPayloadDto) {
    return this.repository.updateOne({ _id: id }, { $set: dto.payload ?? {} });
  }

  remove(id: string) {
    return this.repository.deleteOne({ _id: id });
  }
}
