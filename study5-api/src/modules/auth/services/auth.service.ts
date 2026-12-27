import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { UsersService } from "../../user/services/users.service";
import { CreateUserDto } from "../../user/dto/create-user.dto";
import { LoginDto } from "../dto/login.dto";
import { RefreshTokenDto } from "../dto/refresh-token.dto";

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}

  private tokens(sub: string) {
    return {
      accessToken: this.jwt.sign({ sub, kind: "access" }),
      refreshToken: this.jwt.sign(
        { sub, kind: "refresh" },
        { expiresIn: "7d" },
      ),
    };
  }

  async login(dto: LoginDto) {
    return this.tokens(await this.users.authenticate(dto.email, dto.password));
  }

  register(dto: CreateUserDto) {
    return this.users.create(dto);
  }

  async refreshToken(dto: RefreshTokenDto) {
    let payload;
    try {
      payload = this.jwt.verify(dto.refreshToken, { algorithms: ["HS256"] });
    } catch {
      throw new UnauthorizedException();
    }
    if (
      payload.kind !== "refresh" ||
      !payload.sub ||
      !(await this.users.getAuthUser(payload.sub))
    )
      throw new UnauthorizedException();
    return this.tokens(payload.sub);
  }
}
