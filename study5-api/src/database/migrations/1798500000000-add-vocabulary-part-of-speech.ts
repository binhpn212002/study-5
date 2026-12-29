import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddVocabularyPartOfSpeech1798500000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "vocabularies" ADD COLUMN IF NOT EXISTS "part_of_speech" varchar(32)',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "vocabularies" DROP COLUMN IF EXISTS "part_of_speech"',
    );
  }
}
