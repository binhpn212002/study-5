import {
  Module,
  Controller,
  Get,
  Post,
  Body,
  Param,
  ParseUUIDPipe,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import { InjectRepository, TypeOrmModule } from "@nestjs/typeorm";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Repository } from "typeorm";
import {
  IsUUID,
  IsInt,
  Min,
  Max,
  IsArray,
  IsString,
  MaxLength,
  ArrayMaxSize,
} from "class-validator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { ExamAttempt } from "../../database/entities/exam-attempt.entity";
import { keys } from "./keys";

class Submission {
  @IsUUID() submission: string;
  @IsUUID() owner: string;
  @IsInt() @Min(0) @Max(3) paper: number;
  @IsInt() @Min(0) @Max(keys.length - 1) version: number;
  @IsInt() @Min(1) started: number;
  @IsInt() @Min(1) finished: number;
  @IsArray()
  @ArrayMaxSize(70)
  @IsString({ each: true })
  @MaxLength(500, { each: true })
  answers: string[];
}

@ApiBearerAuth()
@ApiTags("exam-attempts")
@Controller("exam-attempts")
export class ExamController {
  constructor(
    @InjectRepository(ExamAttempt)
    private readonly repo: Repository<ExamAttempt>,
  ) {}
  @Post()
  async save(@CurrentUser("userId") userId: string, @Body() dto: Submission) {
    if (userId !== dto.owner) throw new ForbiddenException();
    const { submission, paper, version, answers, started, finished } = dto;
    const answerKey = keys[version]?.[paper];
    if (
      !answerKey ||
      answers.length !== answerKey.length ||
      finished < started ||
      finished - started > [35, 55, 78, 15][paper] * 60000 ||
      finished > Date.now() + 300000
    )
      throw new BadRequestException("Invalid exam submission");
    // The final five HSK 3 sentences and the oral exam are self-assessed.
    const n = [20, 25, 30, 0][paper];
    const lengths = [[n, n], [n, n, 10], [n, n, 5], []][paper];
    const scores = lengths.map((total, i) => {
      const offset = i * n;
      return {
        label: ["Nghe", "Đọc", "Viết"][i],
        total,
        correct: answerKey
          .slice(offset, offset + total)
          .filter((s, j) => s === answers[offset + j].trim()).length,
      };
    });
    await this.repo
      .createQueryBuilder()
      .insert()
      .values({
        userId,
        submission,
        paper,
        version,
        answers,
        answerKey,
        scores,
        started: new Date(started),
        finished: new Date(finished),
      })
      .orIgnore()
      .execute();
    return this.repo.findOneByOrFail({ userId, submission });
  }
  @Get()
  list(@CurrentUser("userId") userId: string) {
    return this.repo.find({
      where: { userId },
      order: { finished: "DESC", id: "DESC" },
    });
  }
  @Get(":id")
  async detail(
    @CurrentUser("userId") userId: string,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    const attempt = await this.repo
      .createQueryBuilder("a")
      .addSelect(["a.answers", "a.answerKey"])
      .where({ id, userId })
      .getOne();
    if (!attempt) throw new NotFoundException();
    return attempt;
  }
}
@Module({
  imports: [TypeOrmModule.forFeature([ExamAttempt])],
  controllers: [ExamController],
})
export class ExamModule {}
