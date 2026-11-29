export interface RobotFormField {
  name: string;
  label: string;
  type: string;
  description: string;
  required: boolean;
  max_length: number | null;
  min_value: number | string | null;
  max_value: number | string | null;
  allowed_extensions: string[] | null;
  max_file_size: number | null;
}

export interface RobotApiItem {
  rid: number;
  name: string;
  description: string;
  forms: RobotFormField[];
  can_use: 0 | 1;
}

export interface RobotExecution {
  id: number;
  robot: number;
  inputs: unknown;
  status: string;
  queued_at: string | null;
  started_at: string | null;
  finished_at: string | null;
  console_log: string;
}

export interface RobotExecutionSubmission {
  inputs: Record<string, string | number>;
  files: Record<string, File>;
}
