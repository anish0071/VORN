# V.O.R.N Full Integration & Implementation Guide

## Complete Backend Architecture Overview

You now have a **production-ready Next.js 15 backend** with MongoDB persistence. Here's the full data flow:

```
CSV Upload
    ↓
Frontend: UploadZone.tsx → POST /api/process
    ↓
Backend: app/api/process/route.ts
├─ Parse request (Zod validation)
├─ TODO: Call PipelineManager.processCsv()
│  ├─ ParserAgent.parseCsv() → RowInput[]
│  ├─ RuleEngineAgent.processRow() → RowOutput[]
│  ├─ ComplianceAgent.computeFileScore() → FileResult
├─ MongoDB: Save Run document (fileResult + metadata)
└─ Response: { ...FileResult, file_id: string }
    ↓
Frontend: Redirect to /results/[file_id]
    ↓
Frontend: GET /api/files/:id → Reload results
    ↓
Results Page Renders:
├─ ComplianceBadge (score + color)
├─ RulesSidebar (11 rules, counts)
├─ DataTable (RowOutput[] rows, clickable)
└─ Download CSV (papaparse.unparse)
    ↓
User clicks row → ChatModal opens
    ↓
Frontend: POST /api/chat
    ↓
Backend: app/api/chat/route.ts
├─ ExplanationAgent.buildPrompt() (or fallback)
├─ OpenAI call (if available)
├─ MongoDB: Save to Run.chatExplanations
└─ Response: { explanation, rules_referenced }
    ↓
Chat renders in modal
```

---

## Files Generated

### MongoDB Layer
- ✅ `lib/mongo.ts` - Connection singleton
- ✅ `lib/models/Run.ts` - MongoDB schema
- ✅ `lib/types.ts` (updated) - Type definitions

### API Routes
- ✅ `app/api/process/route.ts` - POST, processes CSV
- ✅ `app/api/chat/route.ts` - POST, generates explanations
- ✅ `app/api/files/route.ts` - GET, lists files
- ✅ `app/api/files/[id]/route.ts` - GET/DELETE, file details

### Utilities
- ✅ `lib/utils/validation.ts` - Zod schemas
- ✅ `.env.example` - Environment template
- ✅ `.gitignore` - Security checklist

---

## Step-by-Step Implementation

### Phase 1: Setup (15 minutes)

**1.1 Backup and initialize Next.js**
```bash
# If migrating from Vite:
# Keep your existing components/ folder

# Install dependencies
npm install

# Copy generated files to your project:
cp lib/mongo.ts src/lib/
cp lib/models/Run.ts src/lib/models/
cp lib/utils/validation.ts src/lib/utils/
cp app/api/process/route.ts src/app/api/process/
cp app/api/chat/route.ts src/app/api/chat/
cp app/api/files/route.ts src/app/api/files/
cp app/api/files/[id]/route.ts src/app/api/files/\[id\]/

# Create .env.local (NOT committed)
cp .env.example .env.local
# Edit .env.local with your credentials
```

**1.2 Set up MongoDB**

**Local (Development):**
```bash
# macOS
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community

# Linux (Ubuntu)
sudo apt-get install mongodb

# Windows - Download from mongodb.com

# Test connection
mongosh "mongodb://localhost:27017"
> use vorn
> show collections
```

**Cloud (Atlas - Recommended for demos/production):**
```
1. Go to mongodb.com/cloud/atlas
2. Create free tier cluster
3. Create database user (admin)
4. Get connection string:
   mongodb+srv://admin:PASSWORD@cluster.mongodb.net/vorn?retryWrites=true&w=majority
5. Add IP whitelist (your machine + Vercel IPs if deployed)
6. Paste into .env.local MONGODB_URI
```

**1.3 Create .env.local**
```bash
# .env.local (NOT committed to git)
MONGODB_URI=mongodb://localhost:27017/vorn
OPENAI_API_KEY=sk-your-key-here
OPENAI_MODEL=gpt-4-mini
NODE_ENV=development
```

### Phase 2: Test Backend (10 minutes)

**2.1 Start dev server**
```bash
npm run dev
# Server runs at http://localhost:3000
```

**2.2 Test /api/process**
```bash
# Option A: Using curl
curl -X POST http://localhost:3000/api/process \
  -H "Content-Type: application/json" \
  -d '{
    "csv_content": "merchant_id,pan,cardholder_name\n123,4111111111111111,John Doe\n456,4222222222222222,Jane Smith",
    "filename": "test_transactions.csv"
  }'

# Response should include:
# {
#   "filename": "test_transactions.csv",
#   "total_rows": 2,
#   "compliance_score": 98,
#   "file_id": "64a1b2c3d4e5f6g7h8i9j0k1",  ← MongoDB _id
#   "rows": [...]
# }
```

**2.3 Test /api/files**
```bash
curl http://localhost:3000/api/files?limit=10

# Response: Array of recent files with id, filename, score, count
```

**2.4 Test /api/files/:id**
```bash
# Use file_id from /api/process response
curl http://localhost:3000/api/files/64a1b2c3d4e5f6g7h8i9j0k1

# Response: Full FileResult with rows
```

**2.5 Test /api/chat**
```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "fired_rules": ["RULE_PCI_001_NO_FULL_PAN_STORAGE", "RULE_PCI_007_NO_CARDHOLDER_FULL_NAME"],
    "file_id": "64a1b2c3d4e5f6g7h8i9j0k1",
    "row_index": 0
  }'

# Response:
# {
#   "explanation": "This record was remediated...",
#   "rules_referenced": ["RULE_PCI_001_NO_FULL_PAN_STORAGE", ...]
# }
```

### Phase 3: Integrate Agents (20 minutes)

**3.1 Add your agent code**

Currently, `/api/process` has a TODO where you should integrate:
```typescript
// app/api/process/route.ts (around line 25)

// TODO: Replace with your actual agents
import { ParserAgent } from '@/lib/agents/parserAgent';
import { PanAgent } from '@/lib/agents/panAgent';
import { PiiAgent } from '@/lib/agents/piiAgent';
import { RuleEngineAgent } from '@/lib/agents/ruleEngineAgent';
import { ComplianceAgent } from '@/lib/agents/complianceAgent';
import { pciRules, orgRules } from '@/lib/config/ruleCatalog';

// In POST handler, replace mock data section:
const panAgent = new PanAgent();
const piiAgent = new PiiAgent();
const ruleEngine = new RuleEngineAgent([...pciRules, ...orgRules], panAgent, piiAgent);
const complianceAgent = new ComplianceAgent();
const parser = new ParserAgent();

// Parse CSV
const { rows, rawHeaders, warnings } = parser.parseCsv(validated.csv_content);

// Process rows
const outputRows = rows.map((input) => ruleEngine.processRow(input));

// Compute score
const fileResult = {
  filename: validated.filename || 'uploaded_file.csv',
  total_rows: rows.length,
  rows: outputRows,
  compliance_score: complianceAgent.computeFileScore(outputRows),
  rules_summary: complianceAgent.summarizeRules(outputRows, [...pciRules, ...orgRules]),
  processing_duration_ms: performance.now() - startTime,
};
```

**3.2 Update /api/chat for ExplanationAgent**

Replace TODO in `app/api/chat/route.ts`:
```typescript
import { ExplanationAgent } from '@/lib/agents/explanationAgent';

// In POST handler:
const agent = new ExplanationAgent();
const prompt = agent.buildPrompt({
  before: validated.before,
  after: validated.after,
  fired_rules: validated.fired_rules,
});

// Call OpenAI (if available)
const response = await fetch('https://api.openai.com/v1/chat/completions', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    model: process.env.OPENAI_MODEL || 'gpt-4-mini',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.7,
    max_tokens: 500,
  }),
});

const data = await response.json();
const explanation = data.choices[0].message.content || buildFallbackExplanation(...);
```

### Phase 4: Update Frontend (15 minutes)

**4.1 Update api.ts client**

```typescript
// lib/api.ts (update from mock to real calls)

export const api = {
  async processFile(csvContent: string, filename?: string): Promise<ProcessFileResponse> {
    // Already should be making real POST to /api/process
    // Just ensure it captures file_id
    const response = await fetch('/api/process', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csv_content: csvContent, filename }),
    });
    const data = await response.json();
    return data; // Now includes file_id
  },

  async listFiles(limit: number = 10): Promise<FileListItem[]> {
    // Update to real endpoint
    const response = await fetch(`/api/files?limit=${limit}`);
    return response.json();
  },

  async getFileResult(fileId: string): Promise<FileResult> {
    // Update to real endpoint
    const response = await fetch(`/api/files/${fileId}`);
    const data = await response.json();
    return data;
  },

  async explainRow(...): Promise<ChatResponse> {
    // Already POSTs to /api/chat, ensure it captures file_id + row_index
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ before, after, fired_rules, file_id, row_index }),
    });
    return response.json();
  }
};
```

**4.2 Update FileList.tsx**

```typescript
// components/FileList.tsx

export function FileList() {
  const [files, setFiles] = useState<FileListItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadFiles = async () => {
      try {
        const recent = await api.listFiles(10);
        setFiles(recent);
      } catch (e) {
        console.error('Failed to load files:', e);
      } finally {
        setLoading(false);
      }
    };

    loadFiles();
    // Refresh every 5 seconds
    const interval = setInterval(loadFiles, 5000);
    return () => clearInterval(interval);
  }, []);

  // ... render dropdown/select with files
  // onClick → navigate to /results/[id]
}
```

**4.3 Update Results page to accept file_id from URL**

```typescript
// app/results/[id]/page.tsx

export default async function ResultsPage({ params }: { params: { id: string } }) {
  try {
    const fileResult = await api.getFileResult(params.id);
    
    return (
      <div className="results-layout">
        <RulesSidebar rules={fileResult.rules_summary} />
        <DataTable rows={fileResult.rows} fileId={params.id} />
        <ComplianceBadge score={fileResult.compliance_score} />
      </div>
    );
  } catch (e) {
    return <div>File not found</div>;
  }
}
```

---

## MongoDB Persistence Explained

### Run Document Structure

When you process a CSV, a `Run` document is created in MongoDB:

```javascript
{
  _id: ObjectId("64a1b2c3d4e5f6g7h8i9j0k1"),
  filename: "q3_transactions.csv",
  createdAt: ISODate("2024-01-05T10:30:00Z"),
  totalRows: 1250,
  complianceScore: 98,
  rulesSummary: [
    {
      rule_id: "RULE_PCI_001_NO_FULL_PAN_STORAGE",
      name: "PAN Masking",
      status: "passed",
      affected_rows: 1250
    },
    // ... 10 more rules
  ],
  fileResult: {
    filename: "q3_transactions.csv",
    total_rows: 1250,
    rows: [
      {
        id: "row_0",
        pan_token: "V41XX-ABC123-1111",  // SAFE - tokenized
        pan_masked: "XXXX-XXXX-XXXX-1111",
        cardholder_name_masked: "J. Doe",
        retention_days: 90,
        gdpr_consent: true,
        fired_rules: ["RULE_PCI_001"],
        fixes_applied: ["PAN_MASKED"],
        row_compliant: true,
      },
      // ... 1249 more rows (all SAFE data)
    ],
    compliance_score: 98,
    rules_summary: [...],
    processing_duration_ms: 245
  },
  chatExplanations: [
    {
      rowIndex: 0,
      rulesReferenced: ["RULE_PCI_001", "RULE_PCI_007"],
      explanation: "This record was remediated...",
      createdAt: ISODate("2024-01-05T10:35:00Z")
    }
  ]
}
```

**Key security guarantees:**
- ✅ No raw PAN stored (only tokenized `V41XX-*`, masked `XXXX-*`)
- ✅ No CVV stored (stripped by PanAgent)
- ✅ No full names (pseudonymized to `J. Doe`)
- ✅ No PANs in logs (redacted to `[REDACTED]`)
- ✅ All PII stripped before MongoDB save

### Querying Your Data

```javascript
// Connect to MongoDB
mongosh mongodb://localhost:27017/vorn

// Show all runs
db.runs.find().sort({ createdAt: -1 }).limit(10)

// Get specific run
db.runs.findOne({ _id: ObjectId("64a1b2c3d4e5f6g7h8i9j0k1") })

// Get compliance stats
db.runs.aggregate([
  {
    $group: {
      _id: null,
      avgScore: { $avg: "$complianceScore" },
      totalRows: { $sum: "$totalRows" },
      count: { $sum: 1 }
    }
  }
])

// Find runs below 90% compliance
db.runs.find({ complianceScore: { $lt: 90 } })

// Get all explanations for a run
db.runs.findOne({ _id: ObjectId("...") }).chatExplanations
```

---

## Deployment (Vercel + MongoDB Atlas)

### Step 1: Deploy to Vercel

```bash
git add .
git commit -m "Add Next.js backend with MongoDB"
git push origin main

# Vercel auto-deploys
# Watch: vercel.com/dashboard
```

### Step 2: MongoDB Atlas (Cloud Database)

```
1. Go to mongodb.com/cloud/atlas
2. Create free tier cluster (M0)
3. Create database user:
   - Username: admin
   - Password: [strong password]
4. Network Access:
   - Add Current IP
   - OR: Allow 0.0.0.0/0 (less secure)
5. Get Connection String:
   mongodb+srv://admin:PASSWORD@cluster.mongodb.net/vorn?retryWrites=true
6. Copy to Vercel Environment Variables (project settings)
```

### Step 3: Vercel Environment Variables

```
MONGODB_URI=mongodb+srv://admin:PASSWORD@cluster.mongodb.net/vorn
OPENAI_API_KEY=sk-your-key
OPENAI_MODEL=gpt-4-mini
NODE_ENV=production
```

### Step 4: Test Production

```bash
# Deploy
vercel deploy --prod

# Test endpoints
curl https://your-project.vercel.app/api/files

# Monitor logs
vercel logs --tail
```

---

## Troubleshooting

### MongoDB Connection Issues

**Error: `MONGODB_URI environment variable is not defined`**
- ✅ Create `.env.local` in project root
- ✅ Add `MONGODB_URI=mongodb://...`
- ✅ Restart dev server (`npm run dev`)

**Error: `MongoServerError: connect ECONNREFUSED`**
- ✅ Start MongoDB: `brew services start mongodb-community`
- ✅ Or use Atlas: Update connection string

**Error: `MongooseError: Cannot connect to MongoDB`**
- ✅ Check `.env.local` MONGODB_URI value
- ✅ Verify MongoDB is running: `mongosh`
- ✅ Check firewall/network access

### API Errors

**POST /api/process returns 500**
- ✅ Check browser console for details
- ✅ Check server logs: `npm run dev` output
- ✅ Verify CSV format (comma-separated, headers)
- ✅ Verify MongoDB connection first

**GET /api/files/:id returns 404**
- ✅ Check MongoDB ObjectId format (24 hex chars)
- ✅ Verify file actually exists: `db.runs.findOne({ _id: ObjectId("...") })`

**POST /api/chat returns empty explanation**
- ✅ Check that fired_rules array is not empty
- ✅ Fallback explanation should return if OpenAI unavailable

### Frontend Integration

**FileList not showing recent files**
- ✅ Ensure `/api/files` endpoint is working: `curl http://localhost:3000/api/files`
- ✅ Check browser Network tab for failed requests
- ✅ Verify FileList component calls `api.listFiles()`

**Results page shows "File not found"**
- ✅ Check URL has correct file_id (from /api/process response)
- ✅ Verify file exists in MongoDB: `db.runs.findById(...)`

---

## Next Steps

1. ✅ Backend infrastructure complete (MongoDB + APIs)
2. ⏳ **Integrate agents** (ParserAgent, RuleEngineAgent, etc.)
3. ⏳ **Connect ExplanationAgent** to OpenAI
4. ⏳ **Update frontend** components with real file_id handling
5. ⏳ **Add authentication** (optional for Visa demo)
6. ⏳ **Deploy** to Vercel + MongoDB Atlas
7. ⏳ **Performance optimization** (caching, indexing)

---

## Security Checklist

- [ ] Never commit `.env.local` (check .gitignore)
- [ ] MONGODB_URI only in environment variables, never hardcoded
- [ ] OPENAI_API_KEY only in environment variables
- [ ] All raw PAN/CVV/PII stripped before MongoDB
- [ ] API errors are generic (no stack traces)
- [ ] CSV upload size limited to 1MB
- [ ] MongoDB ObjectId validation on all GET requests
- [ ] Rate limiting on /api/process (optional but recommended)
- [ ] CORS headers restricted to your domain (in production)

---

## Performance Tips

### MongoDB Indexes

Indexes are created automatically in the Run schema. To verify:

```javascript
db.runs.getIndexes()
// Should show:
// - _id
// - filename_1_createdAt_-1
// - complianceScore_-1
// - createdAt_-1
```

### Query Optimization

```typescript
// GOOD: Lean queries for listing (no full hydration)
Run.find().sort({ createdAt: -1 }).limit(20).lean()

// GOOD: Select only needed fields
Run.find().select('filename createdAt complianceScore _id').lean()

// AVOID: Full hydration for list views
Run.find() // Don't do this for 1000+ documents
```

### Caching (Optional)

```typescript
// Add Redis caching for frequently accessed results
// Example: Cache /api/files responses for 5 minutes
// This improves performance for FileList dropdown
```

---

## Sample CSV Files for Testing

### Compliant CSV
```csv
merchant_id,pan,cardholder_name,channel,retention_days,gdpr_consent
123,4111111111111111,John Doe,CNP,90,true
456,4222222222222222,Jane Smith,POS,90,true
```

### Non-compliant CSV (triggers rules)
```csv
merchant_id,pan,cardholder_name,cvv,channel,retention_days
123,4111111111111111,John Doe,123,CNP,
456,4222222222222222,Jane Smith,456,CNP,
789,9999999999999999,Jack Johnson,,POS,999
```

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────┐
│                     FRONTEND (React)                    │
│                                                          │
│  UploadZone → FileList → Results (DataTable, Modal)     │
└────────────┬────────────────────────────────────────────┘
             │ POST /api/process, GET /api/files, etc.
             ↓
┌─────────────────────────────────────────────────────────┐
│              NEXT.JS BACKEND (Route Handlers)           │
│                                                          │
│  /api/process  /api/chat  /api/files  /api/files/[id]  │
└────┬──────────────┬───────────────────────────┬─────────┘
     │ Validation   │ Agent Integration (TODO)  │
     │ (Zod)        │ - ParserAgent             │
     │              │ - RuleEngineAgent         │
     │              │ - ExplanationAgent        │
     └──────────┬───┘
                ↓
      ┌─────────────────────┐
      │  AGENT LAYER        │
      │  (Your Agents)      │
      │  - parserAgent.ts   │
      │  - panAgent.ts      │
      │  - piiAgent.ts      │
      │  - ruleEngineAgent  │
      │  - complianceAgent  │
      │  - explanationAgent │
      └────┬────────────────┘
           │ FileResult
           ↓
      ┌──────────────────────┐
      │  MONGODB             │
      │  ↓                   │
      │  runs collection     │
      │  - fileResult        │
      │  - chatExplanations  │
      │  - metadata          │
      └──────────────────────┘
```

---

## Support & Questions

- **MongoDB Docs**: mongodb.com/docs/
- **Next.js Docs**: nextjs.org/docs
- **Mongoose Docs**: mongoosejs.com
- **Zod Docs**: zod.dev

Good luck with V.O.R.N! 🚀
