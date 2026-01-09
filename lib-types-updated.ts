/**
 * Core V.O.R.N Type Definitions
 * Updated for Next.js backend + MongoDB persistence
 */

/**
 * RowInput - Raw CSV row before processing
 * Input to ParserAgent, passed through agents
 */
export interface RowInput {
  // Card data (raw, may be problematic)
  pan?: string;
  primary_account_number?: string;
  cc_num?: string;
  card_number?: string;
  cvv?: string;
  expiry?: string;

  // Cardholder info (PII)
  cardholder_name?: string;
  customer_name?: string;
  name?: string;
  email?: string;
  customer_email?: string;
  phone?: string;
  customer_phone?: string;

  // Transaction metadata
  merchant_id?: string;
  transaction_id?: string;
  channel?: string; // e.g., 'CNP', 'POS'
  amount?: number | string;
  currency?: string;
  transaction_date?: string;

  // Compliance metadata
  customer_location?: string;
  customer_country?: string;
  billing_country?: string;
  retention_days?: number | string;
  consent_flag?: string | boolean;
  privacy_notice_url?: string;
  log_message?: string;

  // Allow extra fields from CSV
  [key: string]: any;
}

/**
 * RowOutput - Processed row with compliance fixes
 * Output from RuleEngineAgent, safe to store in DB
 */
export interface RowOutput {
  // IDs and identifiers
  id: string;
  merchant_id?: string;
  transaction_id?: string;

  // Processed card data (SAFE - tokenized/masked)
  pan_token?: string; // e.g., "V41XX-ABCDEFGH-1111"
  pan_last4?: string; // Last 4 digits preserved
  pan_masked?: string; // e.g., "XXXX-XXXX-XXXX-1111"

  // Processed personal data (SAFE - pseudonymized)
  cardholder_name_masked?: string; // e.g., "J. Doe"

  // Processed logs (SAFE - PANs redacted)
  log_message_masked?: string;

  // Transaction metadata
  channel?: string;
  amount?: number;
  currency?: string;
  transaction_date?: string;
  customer_location?: string;

  // Compliance fields
  retention_days?: number;
  gdpr_consent?: boolean;
  privacy_notice_url?: string;

  // Compliance status
  row_compliant: boolean;
  compliance_status: 'compliant' | 'warning' | 'non_compliant';
  compliance_warnings: string[];

  // Rule tracking
  fired_rules: string[]; // Rule IDs that triggered on this row
  fixes_applied: string[]; // Fixes that were applied
  fixes_count?: number;

  // Audit trail
  processing_timestamp: string;

  // Original data (optional, for reference)
  original_data?: RowInput;
  processed_data?: Record<string, any>;

  // Pass-through fields
  [key: string]: any;
}

/**
 * RuleSummary - Per-rule compliance metrics
 */
export interface RuleSummary {
  rule_id: string;
  name: string;
  description: string;
  status: 'passed' | 'warning' | 'failed';
  affected_rows: number;
}

/**
 * FileResult - Complete processing result for a CSV file
 * Returned by PipelineManager, saved to MongoDB
 */
export interface FileResult {
  filename: string;
  total_rows: number;
  rows: RowOutput[]; // Processed, safe data only
  compliance_score: number; // 0-100, % of compliant rows
  compliant_count?: number;
  rules_summary: RuleSummary[];
  processing_duration_ms: number;
  processing_timestamp?: string;
}

/**
 * FileListItem - Metadata for recent files dropdown
 */
export interface FileListItem {
  id: string; // MongoDB _id
  filename: string;
  compliance_score: number;
  row_count: number;
  processed_at: string; // ISO string
}

/**
 * ChatExplanation - Persisted explanation for a row
 */
export interface ChatExplanation {
  rowIndex: number;
  rulesReferenced: string[];
  explanation: string;
  createdAt: Date;
}

/**
 * API Response Types
 */

export interface ProcessFileResponse extends FileResult {
  file_id: string; // MongoDB _id
}

export interface ChatResponse {
  explanation: string;
  rules_referenced: string[];
  sources?: string[];
}

export interface GetFileResponse extends FileResult {
  file_id: string;
  chatHistory?: ChatExplanation[];
}

export interface ListFilesResponse extends Array<FileListItem> {}

/**
 * Rule Definition
 */
export interface Rule {
  id: string;
  category: 'PCI' | 'ORG';
  name: string;
  description: string;
  checkFn: (input: RowInput, output: RowOutput) => boolean;
  fixFn?: (input: RowInput, output: RowOutput) => void;
  default_value?: any;
  default_url?: string;
  severity: 'critical' | 'warning' | 'info';
}
