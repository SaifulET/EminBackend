import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Booking, BookingSchema } from './schemas/booking.schema';
import { BookingRepository } from './repositories/booking.repository';
import { BookingService } from './services/booking.service';
import { BookingController } from './controllers/booking.controller';
import { AuthModule } from '../auth/auth.module';
import { ServiceListing, ServiceListingSchema } from '../services/schemas/service-listing.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Booking.name, schema: BookingSchema },
      { name: ServiceListing.name, schema: ServiceListingSchema },
    ]),
    AuthModule,
  ],
  controllers: [BookingController],
  providers: [BookingRepository, BookingService],
  exports: [MongooseModule, BookingRepository, BookingService],
})
export class BookingsModule {}
