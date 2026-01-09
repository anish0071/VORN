import mongoose from 'mongoose';

/**
 * RowOutput Schema - Processed compliance data
 * Contains ONLY tokenized/masked data - NO raw PAN/CVV/PII
 */
const RowOutputSchema = new mongoose.Schema({
  id: String,
  merchant_id: String,
  channel: String,
  customer_location: String,
  pan_token: String, // V41XX-ABCDEFGH-1111
  pan_last4: String, // Last 4 digits
  pan_masked: String, // XXXX-XXXX-XXXX-1111
  log_message_masked: String, // PANs redacted to [REDACTED]
  cardholder_name_masked: String, // "J. Doe"
  retention_days: Number,
  gdpr_consent: Boolean,
  privacy_notice_url: String,
  fired_rules: [String], // Rule IDs that violated
  fixes_applied: [String], // Actions taken
  row_compliant: Boolean,
  compliance_status: {
    type: String,
    enum: ['compliant', 'warning', 'non_compliant'],
    default: 'compliant',
  },
  processing_timestamp: String,
  compliance_warnings: [String],
  // Pass-through fields (original field names preserved)
  [Symbol.for('mongoose.passthrough')]: true,
});

/**
 * RuleSummary Schema - Per-rule compliance metrics
 */
const RuleSummarySchema = new mongoose.Schema({
  rule_id: String,
  name: String,
  description: String,
  status: {
    type: String,
    enum: ['passed', 'warning', 'failed'],
    default: 'passed',
  },
  affected_rows: Number,
});

/**
 * ChatExplanation Schema - Persisted explanations
 */
const ChatExplanationSchema = new mongoose.Schema({
  rowIndex: Number,
  rulesReferenced: [String],
  explanation: String,
  createdAt: { type: Date, default: Date.now },
});

/**
 * Run Schema - Single document per processed CSV file
 * Contains FileResult (processed rows) + chat history
 */
const RunSchema = new mongoose.Schema(
  {
    // File metadata
    filename: {
      type: String,
      required: true,
      index: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
    },

    // Compliance metrics
    totalRows: {
      type: Number,
      required: true,
    },
    complianceScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },

    // Rule summary (per-rule stats)
    rulesSummary: [RuleSummarySchema],

    // Full FileResult (processed rows + metadata)
    fileResult: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
      // Contains:
      // - filename: string
      // - total_rows: number
      // - compliance_score: number
      // - rules_summary: RuleSummary[]
      // - rows: RowOutput[] (TOKENIZED/MASKED ONLY)
      // - processing_duration_ms: number
    },

    // Chat explanations (user interactions)
    chatExplanations: [ChatExplanationSchema],

    // Processing metadata
    processingDurationMs: Number,
    processedBy: {
      type: String,
      default: 'v1',
    },
  },
  {
    collection: 'runs',
    // Ensure timestamps are set
    timestamps: {
      createdAt: 'createdAt',
      updatedAt: 'updatedAt',
    },
  }
);

// Indexes for performance
RunSchema.index({ filename: 1, createdAt: -1 });
RunSchema.index({ complianceScore: -1 });
RunSchema.index({ createdAt: -1 });

/**
 * Middleware: Validate no raw PAN/CVV before save
 * Security check to prevent accidental data leakage
 */
RunSchema.pre('save', function (next) {
  // This is a safety check - should never trigger if agents work correctly
  const jsonStr = JSON.stringify(this.fileResult);

  // Look for obvious PAN patterns (13-19 digits)
  if (/\b\d{13,19}\b/.test(jsonStr)) {
    // Log for audit (but don't include actual PAN)
    console.warn(
      `[SECURITY] Potential raw card number detected in Run before save`
    );
    // Don't block save, but this indicates agent error
  }

  next();
});

/**
 * Export model with proper type handling
 */
let Run: mongoose.Model<any>;

try {
  Run = mongoose.model('Run');
} catch {
  Run = mongoose.model(
    'Run',
    RunSchema,
    'runs'
  );
}

export { Run, RunSchema };
export default Run;
