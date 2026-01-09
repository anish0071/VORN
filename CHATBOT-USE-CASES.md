# V.O.R.N Compliance Chatbot - Use Cases & Examples

## 🤖 Chatbot Access

**Location**: Floating blue button (bottom-right corner) on all pages
- Home Page (`#/`)
- Analytics Page (`#/analytics`)
- Results Page (`#/results/:id`)

## 📋 Example Use Cases

### 1. **Rule Explanations**

**Ask:**
- "What is RULE_PCI_001?"
- "Explain RULE_PCI_002"
- "What does RULE_PCI_007 do?"
- "Tell me about RULE_ORG_001"

**Expected Response:**
- Detailed explanation of the specific rule
- PCI DSS requirement reference
- What the rule enforces

---

### 2. **Row-Specific Remediation**

**Steps:**
1. Go to Results page (`#/results/:id`)
2. Click any row in the DataTable
3. Open chatbot (blue button)
4. Ask: "What changed in this row?" or "Why was this row flagged?"

**Expected Response:**
- Lists specific changes (PAN tokenized, CVV removed, name masked)
- References rule IDs that triggered
- States compliance status

**Example:**
```
User: "What changed in this row?"
Bot: "PAN was tokenized per RULE_PCI_001_NO_FULL_PAN_STORAGE. 
      CVV removed per RULE_PCI_002_NO_CVV_STORAGE. 
      Name masked per RULE_PCI_007_NO_CARDHOLDER_FULL_NAME. 
      This row is now compliant."
```

---

### 3. **Compliance Status Checks**

**Ask:**
- "Is this row compliant?"
- "What's the compliance status?"
- "Are there violations?"

**Expected Response:**
- Current compliance status (compliant/warning/non_compliant)
- Action required (if any)
- Next steps

---

### 4. **PAN Masking Questions**

**Ask:**
- "Why was PAN masked?"
- "What is PAN masking?"
- "How does tokenization work?"

**Expected Response:**
- Explanation of PAN masking process
- Tokenization vs masking difference
- Rule reference (RULE_PCI_001)

---

### 5. **General Compliance Questions**

**Ask:**
- "What rules apply to this row?"
- "Explain compliance"
- "Help me understand PCI DSS"

**Expected Response:**
- Overview of applicable rules
- General compliance guidance
- Reference to specific rule IDs

---

### 6. **GDPR & Consent**

**Ask:**
- "What is GDPR consent?"
- "Explain RULE_ORG_002"
- "Why is consent required?"

**Expected Response:**
- GDPR consent requirements
- When consent is needed
- What happens if consent is missing

---

### 7. **Data Retention**

**Ask:**
- "What is the retention policy?"
- "Explain RULE_ORG_001"
- "How long is data kept?"

**Expected Response:**
- Retention policy explanation
- Default retention period
- Deletion process

---

## 🎯 Demo Scenarios for Technical Juror

### Scenario 1: **Row Remediation Explanation**
1. Upload a CSV file
2. Go to Results page
3. Click a row with violations
4. Open chatbot
5. Ask: **"What changed in this row?"**
6. Bot explains: PAN tokenized, CVV removed, name masked with rule references

### Scenario 2: **Rule Understanding**
1. Open chatbot from Analytics page
2. Ask: **"What is RULE_PCI_001?"**
3. Bot explains: PAN masking requirement, PCI DSS 3.2.1 reference

### Scenario 3: **Compliance Status Check**
1. Go to Results page
2. Click any row
3. Open chatbot
4. Ask: **"Is this row compliant?"**
5. Bot responds with status and action required

### Scenario 4: **Multi-Rule Explanation**
1. Select a row with multiple violations
2. Open chatbot
3. Ask: **"What rules were applied?"**
4. Bot lists all fired rules with explanations

---

## 💡 Quick Test Prompts

Copy-paste these into the chatbot:

1. **"What is RULE_PCI_001?"**
2. **"Why was PAN masked?"**
3. **"Explain compliance status"**
4. **"What rules apply to this row?"** (after selecting a row)
5. **"What changed in this row?"** (after selecting a row)
6. **"Is this row compliant?"** (after selecting a row)
7. **"What is GDPR consent?"**
8. **"Explain RULE_PCI_002"**

---

## 🎨 Chatbot Features

- **Auto-explanation**: If you select a row first, chatbot auto-generates explanation
- **Rule references**: Always references specific rule IDs
- **Compliance-focused**: Only explains PCI DSS and organizational rules
- **Auditor-friendly**: Simple, direct language
- **No guarantees**: Never promises compliance or legal guarantees

---

## 🔄 Card Transition

The card swipe transition now works between **all pages**:
- Home ↔ Analytics
- Home ↔ Results
- Analytics ↔ Results
- Any page ↔ SignIn

The transition triggers automatically when navigating via:
- Header navigation buttons
- File list clicks
- Direct URL changes
- Back/forward browser buttons


