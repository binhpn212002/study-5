import {
  Entity,
  Column,
  Index,
  PrimaryGeneratedColumn,
  JoinColumn,
  ManyToOne,
  Unique,
} from "typeorm";
import { User } from "./user.entity";

export type Score = { label: string; correct: number; total: number };

@Entity("exam_attempts")
@Unique(["userId", "submission"])
@Index(["userId", "finished"])
export class ExamAttempt {
  @PrimaryGeneratedColumn("uuid") id: string;
  @Column("uuid", { name: "user_id" }) userId: string;
  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;
  @Column("uuid") submission: string;
  @Column("smallint") paper: number;
  @Column("smallint") version: number;
  @Column("timestamptz") started: Date;
  @Column("timestamptz") finished: Date;
  @Column("jsonb") scores: Score[];
  @Column("jsonb", { select: false }) answers: string[];
  @Column("jsonb", { name: "answer_key", select: false }) answerKey: string[];
}
