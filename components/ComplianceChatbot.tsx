import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, ShieldCheck, Bot } from 'lucide-react';
import { RowInput, RowOutput } from '../types';

interface ComplianceChatbotProps {
  isOpen: boolean;
  onClose: () => void;
  before?: RowInput;
  after?: RowOutput;
  firedRules?: string[];
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export const ComplianceChatbot: React.FC<ComplianceChatbotProps> = ({
  isOpen,
  onClose,
  before,
  after,
  firedRules = [],
}) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && before && after && firedRules.length > 0) {
      // Auto-generate initial explanation
      const explanation = generateComplianceExplanation(before, after, firedRules);
      setMessages([{
        role: 'assistant',
        content: explanation,
        timestamp: new Date(),
      }]);
    }
  }, [isOpen, before, after, firedRules]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const generateComplianceExplanation = (
    before: RowInput,
    after: RowOutput,
    rules: string[]
  ): string => {
    if (rules.length === 0) {
      return 'This record passed all compliance checks. No remediation was required.';
    }

    const changes: string[] = [];
    const ruleNames: Record<string, string> = {
      'RULE_PCI_001': 'RULE_PCI_001_NO_FULL_PAN_STORAGE',
      'RULE_PCI_001_NO_FULL_PAN_STORAGE': 'RULE_PCI_001_NO_FULL_PAN_STORAGE',
      'RULE_PCI_002_NO_CVV_STORAGE': 'RULE_PCI_002_NO_CVV_STORAGE',
      'RULE_PCI_007_NO_CARDHOLDER_FULL_NAME': 'RULE_PCI_007_NO_CARDHOLDER_FULL_NAME',
      'RULE_ORG_001_RETENTION_POLICY': 'RULE_ORG_001_RETENTION_POLICY',
      'RULE_ORG_002_CONSENT_FOR_PII': 'RULE_ORG_002_CONSENT_FOR_PII',
    };

    // Detect changes
    if (before.pan || before.primary_account_number || before.cc_num) {
      if (after.processed_data?.pan_masked || after.processed_data?.pan_token) {
        changes.push(`PAN was tokenized per ${rules.find(r => r.includes('PCI_001')) || 'RULE_PCI_001_NO_FULL_PAN_STORAGE'}`);
      }
    }

    if (before.cvv) {
      if (!after.processed_data?.cvv) {
        changes.push(`CVV removed per ${rules.find(r => r.includes('CVV')) || 'RULE_PCI_002_NO_CVV_STORAGE'}`);
      }
    }

    if (before.cardholder_name || before.customer_name || before.name) {
      if (after.processed_data?.cardholder_name_masked) {
        changes.push(`Name masked per ${rules.find(r => r.includes('CARDHOLDER') || r.includes('007')) || 'RULE_PCI_007_NO_CARDHOLDER_FULL_NAME'}`);
      }
    }

    if (rules.some(r => r.includes('RETENTION'))) {
      changes.push(`Retention policy applied per ${rules.find(r => r.includes('RETENTION')) || 'RULE_ORG_001_RETENTION_POLICY'}`);
    }

    if (rules.some(r => r.includes('CONSENT'))) {
      const hasConsent = after.processed_data?.gdpr_consent || after.gdpr_consent;
      if (!hasConsent) {
        changes.push(`EU consent flag missing per ${rules.find(r => r.includes('CONSENT')) || 'RULE_ORG_002_CONSENT_FOR_PII'}, flagged for manual review`);
      }
    }

    const status = after.compliance_status === 'compliant' 
      ? 'This row is now compliant.'
      : after.compliance_status === 'warning'
      ? 'This row requires manual review.'
      : 'This row has critical violations and requires immediate attention.';

    if (changes.length === 0) {
      return `Rules ${rules.join(', ')} were applied. ${status}`;
    }

    return `${changes.join('. ')}. ${status}`;
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      role: 'user',
      content: input,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    // Simulate AI response (in production, call API)
    setTimeout(() => {
      let response = '';
      const lowerInput = input.toLowerCase();
      
      // Rule explanations
      if (lowerInput.includes('rule_pci_001') || (lowerInput.includes('pci_001') && lowerInput.includes('rule'))) {
        response = 'RULE_PCI_001_NO_FULL_PAN_STORAGE: Primary Account Numbers must not be stored in cleartext. PANs are tokenized (e.g., "V41XX-ABC123-1111") and masked (e.g., "XXXX-XXXX-XXXX-1111") to meet PCI DSS Requirement 3.2.1.';
      } else if (lowerInput.includes('rule_pci_002') || (lowerInput.includes('cvv') && lowerInput.includes('rule'))) {
        response = 'RULE_PCI_002_NO_CVV_STORAGE: Card Verification Values (CVV) must never be stored per PCI DSS Requirement 2.2.3. CVV fields are stripped during processing.';
      } else if (lowerInput.includes('rule_pci_007') || (lowerInput.includes('cardholder') && lowerInput.includes('name'))) {
        response = 'RULE_PCI_007_NO_CARDHOLDER_FULL_NAME: Full cardholder names are pseudonymized (e.g., "John Doe" → "J. Doe") to minimize PII exposure and reduce Cardholder Data Environment (CDE) scope.';
      } else if (lowerInput.includes('rule_org_001') || (lowerInput.includes('retention'))) {
        response = 'RULE_ORG_001_RETENTION_POLICY: Data retention policy enforced. Records are retained per organizational policy (default 90 days) and flagged for deletion after the retention period expires.';
      } else if (lowerInput.includes('rule_org_002') || (lowerInput.includes('consent') || lowerInput.includes('gdpr'))) {
        response = 'RULE_ORG_002_CONSENT_FOR_PII: EU data subject consent is required for processing PII under GDPR. Missing consent flags result in manual review status.';
      } else if (lowerInput.includes('rule') || lowerInput.includes('why')) {
        if (before && after && firedRules.length > 0) {
          response = generateComplianceExplanation(before, after, firedRules);
        } else {
          response = 'I can explain compliance rules. Available rules: RULE_PCI_001 (PAN masking), RULE_PCI_002 (CVV removal), RULE_PCI_007 (name masking), RULE_ORG_001 (retention), RULE_ORG_002 (GDPR consent). Select a row from the table to see specific remediation details.';
        }
      } 
      // PAN-related questions
      else if (lowerInput.includes('pan') || lowerInput.includes('card number') || lowerInput.includes('masked')) {
        if (before && after) {
          response = generateComplianceExplanation(before, after, firedRules.filter(r => r.includes('PCI_001')));
        } else {
          response = 'PAN (Primary Account Number) masking tokenizes full card numbers. Example: "4111111111111111" becomes token "V41XX-ABC123-1111" and masked "XXXX-XXXX-XXXX-1111" per RULE_PCI_001_NO_FULL_PAN_STORAGE.';
        }
      }
      // Compliance status
      else if (lowerInput.includes('compliant') || lowerInput.includes('status') || lowerInput.includes('violation')) {
        if (after) {
          response = `This row has compliance status: ${after.compliance_status}. ${after.compliance_status === 'compliant' ? 'No further action required.' : after.compliance_status === 'warning' ? 'Manual review recommended.' : 'Critical violations detected - immediate attention required.'}`;
        } else {
          response = 'Compliance status indicates: compliant (passed all checks), warning (needs review), or non_compliant (critical violations). Select a row to check its specific status.';
        }
      }
      // What changed questions
      else if (lowerInput.includes('what changed') || lowerInput.includes('what was changed') || lowerInput.includes('remediation')) {
        if (before && after) {
          response = generateComplianceExplanation(before, after, firedRules);
        } else {
          response = 'I can explain what changed in a transaction row. Select a row from the Results table, then ask "What changed?" to see specific remediation actions.';
        }
      }
      // General help
      else if (lowerInput.includes('help') || lowerInput.includes('what can') || lowerInput.includes('how')) {
        response = 'I\'m the V.O.R.N Compliance Assistant. I can:\n• Explain PCI DSS rules (RULE_PCI_001, RULE_PCI_002, etc.)\n• Describe what changed in transaction rows\n• Check compliance status\n• Reference specific rule IDs\n\nTry: "What is RULE_PCI_001?" or "Why was PAN masked?"';
      }
      // Default response
      else {
        response = 'I\'m the V.O.R.N Compliance Assistant. I explain PCI DSS rule applications and remediation actions. Ask me about specific rules (e.g., "What is RULE_PCI_001?"), compliance status, or what changed in a transaction row. Select a row first for row-specific explanations.';
      }

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: response,
        timestamp: new Date(),
      }]);
      setLoading(false);
    }, 500);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 w-96 h-[600px] bg-white border-2 border-visa-border rounded-[40px] shadow-2xl flex flex-col overflow-hidden">
      {/* Header */}
      <div className="bg-visa-blue p-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-visa-gold rounded-xl">
            <Bot className="w-5 h-5 text-visa-blue" />
          </div>
          <div>
            <h3 className="text-white font-black italic text-lg">V.O.R.N Assistant</h3>
            <p className="text-[9px] text-visa-gold/80 uppercase tracking-widest">PCI DSS Compliance</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-2 hover:bg-white/10 rounded-xl transition-colors"
        >
          <X className="w-5 h-5 text-white" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-visa-gray/30">
        {messages.length === 0 && (
          <div className="space-y-6">
            <div className="text-center py-4">
              <ShieldCheck className="w-12 h-12 text-visa-blue mx-auto mb-4 opacity-50" />
              <p className="text-sm font-black text-visa-blue italic mb-2">V.O.R.N Compliance Assistant</p>
              <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-4">
                Ask about rule applications, compliance status, or remediation actions
              </p>
            </div>
            
            {/* Example Use Cases */}
            <div className="space-y-2">
              <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest px-2">Try asking:</p>
              {[
                { q: 'What is RULE_PCI_001?', icon: '🔒' },
                { q: 'Why was PAN masked?', icon: '🛡️' },
                { q: 'Explain compliance status', icon: '📊' },
                { q: 'What rules apply to this row?', icon: '✅' },
              ].map((example, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setInput(example.q);
                    setTimeout(() => handleSend(), 100);
                  }}
                  className="w-full text-left px-4 py-2 bg-white border border-visa-border rounded-xl hover:border-visa-blue hover:bg-visa-blue/5 transition-all text-[10px] font-bold text-visa-blue"
                >
                  <span className="mr-2">{example.icon}</span>
                  {example.q}
                </button>
              ))}
            </div>
          </div>
        )}
        
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] rounded-2xl p-4 ${
                msg.role === 'user'
                  ? 'bg-visa-blue text-white'
                  : 'bg-white border border-visa-border text-visa-blue'
              }`}
            >
              <p className="text-sm leading-relaxed">{msg.content}</p>
              <p className={`text-[8px] mt-2 uppercase tracking-wider ${
                msg.role === 'user' ? 'text-white/60' : 'text-gray-400'
              }`}>
                {msg.timestamp.toLocaleTimeString()}
              </p>
            </div>
          </div>
        ))}
        
        {loading && (
          <div className="flex justify-start">
            <div className="bg-white border border-visa-border rounded-2xl p-4">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-visa-blue rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 bg-visa-blue rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 bg-visa-blue rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 bg-white border-t border-visa-border">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask about compliance rules..."
            className="flex-1 px-4 py-3 rounded-xl border border-visa-border focus:outline-none focus:border-visa-blue text-sm font-bold text-visa-blue placeholder-gray-400"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || loading}
            className="p-3 bg-visa-blue text-white rounded-xl hover:bg-visa-blueDark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
        <p className="text-[8px] text-gray-400 uppercase tracking-wider mt-2 text-center">
          Press Enter to send
        </p>
      </div>
    </div>
  );
};
