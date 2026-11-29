import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import type {
  RobotExecutionSubmission,
  RobotFormField,
} from '../api/robot-types';
import FormInput from './form-input';
import { validateRobotForm } from './robot-form-validation';

interface RobotExecutionFormProps {
  fields: RobotFormField[];
  isSubmitting: boolean;
  onSubmit: (submission: RobotExecutionSubmission) => Promise<void>;
}

export default function RobotExecutionForm({
  fields,
  isSubmitting,
  onSubmit,
}: RobotExecutionFormProps) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<Record<string, File>>({});
  const [errors, setErrors] = useState<string[]>([]);

  const unsupportedFields = useMemo(
    () => fields
      .filter((field) => !['text', 'number', 'file'].includes(field.type))
      .map((field) => field.name),
    [fields],
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting || unsupportedFields.length > 0) return;

    const result = validateRobotForm(fields, values, files);
    if (result.submission === null) {
      setErrors([
        ...result.errors,
        ...result.unsupportedFields.map((name) => `نوع فیلد «${name}» پشتیبانی نمی‌شود.`),
      ]);
      return;
    }

    setErrors([]);
    await onSubmit(result.submission);
  };

  return (
    <form className="flex flex-col gap-4" noValidate onSubmit={(event) => void handleSubmit(event)}>
      {fields.length === 0 && (
        <p className="text-sm text-gray-600">این ربات اطلاعات ورودی ندارد.</p>
      )}

      {fields.map((field) => {
        if (field.type === 'file') {
          return (
            <FormInput
              key={field.name}
              name={field.name}
              label={`${field.label}${field.required ? ' *' : ''}`}
              type="file"
              value={files[field.name] ?? null}
              accept={field.allowed_extensions?.map((extension) => `.${extension.replace(/^\./, '')}`).join(',')}
              maxFileSizeBytes={field.max_file_size ?? undefined}
              required={field.required}
              disabled={isSubmitting}
              onChange={(value) => {
                if (value instanceof File) {
                  setFiles((current) => ({ ...current, [field.name]: value }));
                }
              }}
            />
          );
        }
        if (field.type === 'text' || field.type === 'number') {
          return (
            <div key={field.name} className="flex flex-col gap-1">
              <FormInput
                name={field.name}
                label={`${field.label}${field.required ? ' *' : ''}`}
                type={field.type}
                value={values[field.name] ?? ''}
                maxLength={field.type === 'text' ? field.max_length ?? undefined : undefined}
                min={field.type === 'number' ? (typeof field.min_value === 'number' ? field.min_value : field.min_value !== null ? Number(field.min_value) : undefined) : undefined}
                max={field.type === 'number' ? (typeof field.max_value === 'number' ? field.max_value : field.max_value !== null ? Number(field.max_value) : undefined) : undefined}
                required={field.required}
                disabled={isSubmitting}
                onChange={(value) => {
                  if (typeof value === 'string') {
                    setValues((current) => ({ ...current, [field.name]: value }));
                  }
                }}
              />
              {field.description && (
                <p className="text-xs text-gray-500">{field.description}</p>
              )}
            </div>
          );
        }
        return (
          <p key={field.name} className="text-sm text-red-600">
            نوع فیلد «{field.name}» پشتیبانی نمی‌شود.
          </p>
        );
      })}

      {unsupportedFields.length > 0 && (
        <p className="text-sm text-red-600">
          یک یا چند نوع فیلد پشتیبانی نمی‌شود؛ اجرای ربات غیرفعال است.
        </p>
      )}
      {errors.length > 0 && (
        <div className="rounded-lg bg-red-50 p-3 text-right text-sm text-red-700" role="alert">
          {errors.map((error) => <p key={error}>{error}</p>)}
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting || unsupportedFields.length > 0}
        className="rounded-lg bg-green-600 px-4 py-2 text-white disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? 'در حال ارسال...' : 'شروع ربات'}
      </button>
    </form>
  );
}
