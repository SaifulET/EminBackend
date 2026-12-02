import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class ReplySupportMessageDto {
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  message: string;

  /** Ignored server-side; kept optional for older clients. */
  @IsOptional()
  @IsString()
  senderRole?: string;

  @IsOptional()
  @IsString()
  senderId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  senderName?: string;
}
