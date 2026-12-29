import { VocabStatus } from '../../../../common/constants/vocab-status.constant';
import { HskLevel, PartOfSpeech } from '../../../../common/constants/vocabulary.constant';

export class UserVocabResponseDto {
  id: string;
  vocabId: string;
  chinese: string;
  pinyin: string;
  meaning: string;
  partOfSpeech: PartOfSpeech | null;
  level: string;
  isSaved: boolean;
  status: VocabStatus;
  savedAt: Date;
}

export class UserVocabListResponseDto {
  items: UserVocabResponseDto[];
  total: number;
  page: number;
  pageSize: number;
}
