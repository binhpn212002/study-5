/** Vocabulary HSK levels */
export enum HskLevel {
  HSK1 = 'HSK1',
  HSK2 = 'HSK2',
  HSK3 = 'HSK3',
  HSK4 = 'HSK4',
  HSK5 = 'HSK5',
  HSK6 = 'HSK6',
}

export enum PartOfSpeech {
  NOUN = 'noun',
  VERB = 'verb',
  ADJECTIVE = 'adjective',
  ADVERB = 'adverb',
  PRONOUN = 'pronoun',
  NUMERAL = 'numeral',
  CLASSIFIER = 'classifier',
  PREPOSITION = 'preposition',
  CONJUNCTION = 'conjunction',
  PARTICLE = 'particle',
  INTERJECTION = 'interjection',
  ONOMATOPOEIA = 'onomatopoeia',
  OTHER = 'other',
}

export const VOCABULARY_TABLE_NAME = 'vocabularies';


export enum LearnedStatus {
  ALL = "ALL",
  LEARNED = "LEARNED",
  NOT_LEARNED = "NOT_LEARNED",
}
