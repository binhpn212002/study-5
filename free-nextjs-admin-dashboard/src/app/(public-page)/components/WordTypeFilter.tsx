import { wordTypes, type PartOfSpeech } from '@/queries/vocabulary.query';

export default function WordTypeFilter({ value, onChange }: {
  value?: PartOfSpeech;
  onChange: (value?: PartOfSpeech) => void;
}) {
  return (
    <label className="flex flex-wrap items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-200">
      Loại từ
      <select
        className="rounded-lg border border-gray-300 bg-white px-3 py-2 focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800"
        value={value ?? ''}
        onChange={(event) => onChange((event.target.value || undefined) as PartOfSpeech | undefined)}
      >
        <option value="">Tất cả loại từ</option>
        {Object.entries(wordTypes).map(([key, label]) => (
          <option key={key} value={key}>{label}</option>
        ))}
      </select>
    </label>
  );
}
