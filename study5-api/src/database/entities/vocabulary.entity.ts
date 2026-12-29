import { Column, Entity, Unique } from 'typeorm';
import { PartOfSpeech, HskLevel, VOCABULARY_TABLE_NAME } from '../../common/constants/vocabulary.constant';
import { BaseEntity } from '../../shared/base.entity';

@Entity(VOCABULARY_TABLE_NAME)
@Unique(['chinese', 'sense'])
export class Vocabulary extends BaseEntity {
  @Column({ type: 'varchar', length: 100 })
  chinese: string;

  // Distinguish syllabus entries with identical spelling, even when pinyin matches.
  @Column({ type: 'smallint', default: 1 })
  sense: number;

  @Column({ type: 'varchar', length: 255 })
  pinyin: string;

  @Column({ name: 'vietnamese_meaning', type: 'varchar', length: 500 })
  vietnameseMeaning: string;

  @Column({ name: 'part_of_speech', type: 'varchar', length: 32, nullable: true })
  partOfSpeech: PartOfSpeech | null;

  @Column({ name: 'example_sentence', type: 'text', nullable: true })
  exampleSentence: string | null;

  @Column({ name: 'example_meaning', type: 'text', nullable: true })
  exampleMeaning: string | null;

  @Column({
    type: 'varchar',
    length: 10,
  })
  level: HskLevel;
}
