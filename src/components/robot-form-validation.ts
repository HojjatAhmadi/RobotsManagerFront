import type {
  RobotExecutionSubmission,
  RobotFormField,
} from '../api/robot-types';

export interface RobotFormValidationResult {
  errors: string[];
  unsupportedFields: string[];
  submission: RobotExecutionSubmission | null;
}

function parseSchemaBound(value: number | string | null): number | null {
  if (value === null) return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function validateRobotForm(
  fields: RobotFormField[],
  values: Record<string, string>,
  files: Record<string, File>,
): RobotFormValidationResult {
  const errors: string[] = [];
  const unsupportedFields: string[] = [];
  const inputs: Record<string, string | number> = {};

  for (const field of fields) {
    if (field.type !== 'text' && field.type !== 'number' && field.type !== 'file') {
      unsupportedFields.push(field.name);
      continue;
    }

    if (field.type === 'file') {
      const file = files[field.name];
      if (!file) {
        if (field.required) {
          errors.push(`فایل «${field.label}» الزامی است.`);
        }
        continue;
      }

      if (field.allowed_extensions && field.allowed_extensions.length > 0) {
        const extension = file.name.includes('.')
          ? file.name.split('.').pop()?.toLowerCase() ?? ''
          : '';
        const allowed = field.allowed_extensions.map((item) => item.toLowerCase().replace(/^\./, ''));
        if (!allowed.includes(extension)) {
          errors.push(`پسوند فایل «${field.label}» مجاز نیست.`);
        }
      }

      if (field.max_file_size !== null && file.size > field.max_file_size) {
        errors.push(`حجم فایل «${field.label}» بیش از حد مجاز است.`);
      }
      continue;
    }

    const rawValue = values[field.name] ?? '';
    const trimmed = rawValue.trim();
    if (!trimmed) {
      if (field.required) {
        errors.push(`مقدار «${field.label}» الزامی است.`);
      }
      continue;
    }

    if (field.type === 'text') {
      if (field.max_length !== null && Array.from(trimmed).length > field.max_length) {
        errors.push(`حداکثر طول «${field.label}» ${field.max_length} کاراکتر است.`);
      } else {
        inputs[field.name] = trimmed;
      }
      continue;
    }

    const number = Number(trimmed);
    if (!Number.isFinite(number)) {
      errors.push(`مقدار «${field.label}» باید عدد معتبر باشد.`);
      continue;
    }

    const min = parseSchemaBound(field.min_value);
    const max = parseSchemaBound(field.max_value);
    if ((min !== null && number < min) || (max !== null && number > max)) {
      const range = [
        min !== null ? `حداقل ${min}` : null,
        max !== null ? `حداکثر ${max}` : null,
      ].filter(Boolean).join(' و ');
      errors.push(`مقدار «${field.label}» ${range} باشد.`);
    } else {
      inputs[field.name] = number;
    }
  }

  if (errors.length > 0 || unsupportedFields.length > 0) {
    return { errors, unsupportedFields, submission: null };
  }

  return {
    errors,
    unsupportedFields,
    submission: {
      inputs,
      files,
    },
  };
}
