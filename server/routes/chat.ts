import express from 'express';
import { getMongoConnection } from '../../lib/mongo.js';
import { Run } from '../../lib/models/Run.js';
import { ChatRequestSchema, ErrorResponse } from '../../lib/utils/validation.js';

const router = express.Router();

/**
 * Build fallback explanation when OpenAI is unavailable
 */
function buildFallbackExplanation(
  firedRules: string[],
  after?: Record<string, any>
): string {
  if (!firedRules.length) {
    return 'This record passed all compliance checks.';
  }

  const ruleExplanations: Record<string, string> = {
    RULE_PCI_001_NO_FULL_PAN_STORAGE:
      'Your Primary Account Number (PAN) has been tokenized to meet PCI DSS Requirement 3.2.1. The PAN is now represented as a secure token instead of being stored in cleartext.',
    RULE_PCI_001:
      'Your Primary Account Number (PAN) has been tokenized to meet PCI DSS Requirement 3.2.1. The PAN is now represented as a secure token instead of being stored in cleartext.',
    RULE_PCI_002_NO_CVV_STORAGE:
      'Card Verification Values (CVV) are not permitted to be stored per PCI DSS Requirement 2.2.3. This field has been removed.',
    RULE_PCI_003_NO_PAN_IN_LOGS:
      'A PAN was detected in log messages and has been redacted to [REDACTED] per PCI DSS Requirement 3.4. This prevents inadvertent exposure through audit trails.',
    RULE_PCI_004_SECURE_CHANNEL_REQUIRED:
      'Transactions over non-secure channels require additional scrutiny. Ensure Card Not Present (CNP) transactions are processed over HTTPS.',
    RULE_PCI_005_PAN_LUHN_VALID:
      'The PAN failed Luhn validation. Please verify the card number format.',
    RULE_PCI_006_PAN_MASKING_FORMAT:
      'The PAN has been masked to the format XXXX-XXXX-XXXX-[LAST4] to reduce the scope of the Cardholder Data Environment (CDE).',
    RULE_PCI_007_NO_CARDHOLDER_FULL_NAME:
      'The cardholder name has been pseudonymized from full name to surname only (e.g., "John Doe" → "J. Doe") to minimize PII exposure.',
    RULE_PCI_008_AUDIT_TRAIL_REQUIRED:
      'Missing audit trail fields have been populated with processing metadata for compliance tracking.',
    RULE_ORG_001_RETENTION_POLICY:
      'Data retention policy has been enforced. Records are retained per your organization policy and flagged for deletion after the retention period.',
    RULE_ORG_002_CONSENT_FOR_PII:
      'EU data subject consent is required. GDPR compliance verified for this record.',
    RULE_ORG_003_PRIVACY_NOTICE_REQUIRED:
      'A privacy notice URL has been added to meet transparency requirements.',
  };

  const explanations = firedRules
    .map((rule) => ruleExplanations[rule] || `Rule ${rule} was applied.`)
    .join(' ');

  return `This record was remediated by the V.O.R.N compliance engine. ${explanations}`;
}

/**
 * POST /api/chat
 * Generates AI-powered explanations for why rules fired on a specific row
 */
router.post('/', async (req, res) => {
  try {
    const validated = ChatRequestSchema.parse(req.body);

    // Generate explanation (fallback implementation)
    const explanation = buildFallbackExplanation(
      validated.fired_rules,
      validated.after
    );

    // Save to MongoDB if file_id and row_index provided
    if (validated.file_id && validated.row_index !== undefined) {
      await getMongoConnection();

      await Run.findByIdAndUpdate(
        validated.file_id,
        {
          $push: {
            chatExplanations: {
              rowIndex: validated.row_index,
              rulesReferenced: validated.fired_rules,
              explanation: explanation,
              createdAt: new Date(),
            },
          },
        },
        { new: true }
      );
    }

    res.json({
      explanation: explanation,
      rules_referenced: validated.fired_rules,
    });
  } catch (error: any) {
    console.error('[API] /api/chat error:', error.message);
    const response: ErrorResponse = {
      error: 'Failed to generate explanation',
      message: error.message || 'Could not process your request',
      status: 500,
    };
    res.status(500).json(response);
  }
});

export default router;



