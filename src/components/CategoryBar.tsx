"use client";

interface CategoryBarProps<T extends string> {
  label: string;
  categories: readonly T[];
  selected: T;
  onSelect: (category: T) => void;
  counts?: Record<string, number>;
}

export default function CategoryBar<T extends string>({
  label,
  categories,
  selected,
  onSelect,
  counts,
}: CategoryBarProps<T>) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-gray-400">
        {label}
      </span>
      {categories.map((cat) => {
        const isSelected = selected === cat;
        const count = counts?.[cat];
        return (
          <button
            key={cat}
            onClick={() => onSelect(cat)}
            className={`rounded-full px-3 py-1 text-[13px] font-medium transition-all ${
              isSelected
                ? "bg-gray-900 text-white shadow-sm"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-800"
            }`}
          >
            {cat}
            {count != null && (
              <span
                className={`ml-1 tabular-nums ${isSelected ? "text-gray-400" : "text-gray-400"}`}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
