// dto/save-image.dto.ts
import { IsNotEmpty, IsString, IsUrl } from 'class-validator';

export class SaveImageDto {
  @IsString()
  @IsNotEmpty()
  fileId: string;

  @IsUrl()
  @IsNotEmpty()
  url: string;
}