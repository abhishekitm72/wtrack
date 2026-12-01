export interface AppSelectOption<T extends string = string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export interface AppSelectProps<T extends string = string> {
  id: string;
  label: string;
  value: T;
  options: readonly AppSelectOption<T>[];
  onChange: (value: T) => void;
  helperText?: string;
  error?: string | null;
  disabled?: boolean;
  fullWidth?: boolean;
  className?: string;
}

export function getSelectLabelId(id: string): string {
  return `${id}-label`;
}
