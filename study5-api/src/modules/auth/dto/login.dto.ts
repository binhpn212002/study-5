import { ApiProperty } from "@nestjs/swagger";
import {
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";

export class LoginDto {
  @ApiProperty({
    description: "Email hoặc admin",
    example: "admin@gmail.com",
  })
  @IsString()
  @MaxLength(255)
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    description: "Mật khẩu đăng nhập",
    example: "123456",
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(256)
  password: string;
}
