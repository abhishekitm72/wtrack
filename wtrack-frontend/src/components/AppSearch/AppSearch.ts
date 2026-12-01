export interface AppSearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
}

export function hasSearchQuery(value: string): boolean {
  return value.length > 0;
}
