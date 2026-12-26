// Shapes returned by the CipherLayer backend.

export interface Cipher {
  id: number;
  name: string;
  display_name: string;
  description: string;
  key_help: string;
  /** true if the cipher can be used in the file-encryption sequence */
  file_mode: boolean;
}

export interface Limits {
  max_file_bytes: number;
  min_password_chars: number;
  max_password_chars: number;
  max_sequence: number;
  max_trace_chars: number;
}

export interface CiphersResponse {
  ciphers: Cipher[];
  limits: Limits;
}

export interface HealthResponse {
  status: string;
  service: string;
  version: string;
}

export interface DbHealthResponse {
  enabled: boolean;
  connected: boolean;
}
