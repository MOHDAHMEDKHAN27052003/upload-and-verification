import {
  IsEmail,
  IsInt,
  Min,
  Max,
  IsNotEmpty,
} from 'class-validator';
import { Transform } from 'class-transformer';

export class VerifyOtpDto {
  @IsEmail({}, { message: 'A valid email address is required' })
  @IsNotEmpty()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  email: string;

  @IsInt({ message: 'OTP must be an integer' })
  @Min(100000, { message: 'OTP must be a 6-digit code' })
  @Max(999999, { message: 'OTP must be a 6-digit code' })
  otp: number;
}