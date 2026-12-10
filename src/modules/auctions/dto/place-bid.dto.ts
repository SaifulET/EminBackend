import { IsMongoId, IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';

export class PlaceBidDto {
  @IsOptional()
  @IsMongoId()
  auctionId?: string;

  /** Ignored server-side; bidder is derived from the authenticated user. */
  @IsOptional()
  @IsMongoId()
  bidderId?: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^\d+(\.\d+)?$/)
  amount: string;
}
