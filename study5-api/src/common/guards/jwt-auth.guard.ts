import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import { UsersService } from "../../modules/user/services/users.service";
import { AUTH_OPTIONAL_KEY } from "../decorators/auth-optional.decorator";
import { IS_PUBLIC_KEY } from "../decorators/public.decorator";
import { extractBearerTokenFromAuthorizationHeader } from "../utils/bearer-token.util";

@Injectable()
export class JwtAuthGuard {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly users: UsersService,
  ) {}
  async canActivate(context: ExecutionContext) {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets))
      return true;
    const request = context.switchToHttp().getRequest();
    const token = extractBearerTokenFromAuthorizationHeader(
      request.headers.authorization,
    );
    if (
      !token &&
      this.reflector.getAllAndOverride<boolean>(AUTH_OPTIONAL_KEY, targets)
    )
      return true;
    let payload;
    try {
      payload = this.jwt.verify(token, { algorithms: ["HS256"] });
    } catch {
      throw new UnauthorizedException();
    }
    if (payload.kind !== "access" || !payload.sub)
      throw new UnauthorizedException();
    request.user = await this.users.getAuthUser(payload.sub);
    if (!request.user) throw new UnauthorizedException();
    return true;
  }
}
