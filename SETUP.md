# V.O.R.N - Setup & Integration Guide

## Project Overview

**V.O.R.N (Visa Omni RAG Nexus)** is a PCI DSS 4.0 compliance monitoring system that:
- Uploads CSV files containing transaction/cardholder data
- Processes them through a compliance pipeline (masking PANs, pseudonymizing PII)
- Stores results in MongoDB
- Provides interactive explanations via chat
- Exports remediated CSV files

## Architecture

- **Frontend**: React + TypeScript + Vite
- **Backend**: Express.js + TypeScript
- **Database**: MongoDB (local or Atlas)
- **Validation**: Zod schemas
- **CSV Processing**: PapaParse

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Environment Variables

Create `.env` file (copy from `env.example`):

```bash
# MongoDB Connection
# Local: mongodb://localhost:27017/vorn
# Atlas: mongodb+srv://username:password@cluster.mongodb.net/vorn
MONGODB_URI=mongodb://localhost:27017/vorn

# OpenAI (optional, for enhanced explanations)
OPENAI_API_KEY=sk-your-key-here
OPENAI_MODEL=gpt-4-mini

# Server Configuration
PORT=3001
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

### 3. Start MongoDB (if using local)

**macOS:**
```bash
brew install mongodb-community
brew services start mongodb-community
```

**Linux:**
```bash
sudo apt-get install mongodb
sudo systemctl start mongodb
```

**Windows:** Download from mongodb.com

**Or use MongoDB Atlas** (cloud, recommended):
1. Go to mongodb.com/cloud/atlas
2. Create free cluster
3. Get connection string
4. Add to `.env` as `MONGODB_URI`

### 4. Run the Application

**Development (both server + client):**
```bash
npm run dev
```

This starts:
- Express server on http://localhost:3001
- Vite dev server on http://localhost:3000

**Run separately:**
```bash
# Terminal 1: Backend
npm run dev:server

# Terminal 2: Frontend
npm run dev:client
```

### 5. Access the Application

- Frontend: http://localhost:3000
- API: http://localhost:3001/api
- Health check: http://localhost:3001/health

## Project Structure

```
VORN VORN/
├── server/                 # Express backend
│   ├── index.ts           # Server entry point
│   └── routes/            # API routes
│       ├── process.ts     # POST /api/process
│       ├── chat.ts        # POST /api/chat
│       ├── files.ts       # GET /api/files
│       └── filesId.ts     # GET/DELETE /api/files/:id
├── lib/                   # Shared libraries
│   ├── mongo.ts           # MongoDB connection
│   ├── models/
│   │   └── Run.ts         # MongoDB Run schema
│   └── utils/
│       └── validation.ts  # Zod schemas
├── components/            # React components
├── pages/                 # React pages (Home, Results, SignIn)
├── App.tsx               # Main app component
└── types.ts              # TypeScript types
```

## API Endpoints

### POST /api/process
Process a CSV file through compliance pipeline.

**Request:**
```json
{
  "csv_content": "merchant_id,pan,cardholder_name\n123,4111111111111111,John Doe",
  "filename": "transactions.csv"
}
```

**Response:**
```json
{
  "file_id": "64a1b2c3d4e5f6g7h8i9j0k1",
  "filename": "transactions.csv",
  "total_rows": 1,
  "compliance_score": 100,
  "rows": [...],
  "rules_summary": [...],
  "processed_at": "2024-01-01T00:00:00.000Z"
}
```

### GET /api/files?limit=20
List recent processed files.

### GET /api/files/:id
Get full file result by ID.

### POST /api/chat
Get AI explanation for a row.

**Request:**
```json
{
  "before": {...},
  "after": {...},
  "fired_rules": ["RULE_PCI_001"],
  "file_id": "64a1b2c3d4e5f6g7h8i9j0k1",
  "row_index": 0
}
```

## Sample CSV Format

```csv
merchant_id,pan,cardholder_name,channel,retention_days,gdpr_consent
123,4111111111111111,John Doe,CNP,90,true
456,4222222222222222,Jane Smith,POS,90,true
```

## Workflow

1. **Upload CSV** → User uploads file via Home page
2. **Process** → POST /api/process parses CSV, applies compliance rules
3. **Store** → Results saved to MongoDB (Run document)
4. **View** → Results page shows compliance score, rules, data table
5. **Explain** → Click row → Chat modal shows AI explanation
6. **Export** → Download remediated CSV

## Key Features

✅ **PAN Masking**: Full card numbers → XXXX-XXXX-XXXX-1111  
✅ **PII Pseudonymization**: Full names → J. Doe  
✅ **MongoDB Persistence**: All runs stored securely  
✅ **Interactive Explanations**: Click any row for AI explanation  
✅ **Compliance Scoring**: 0-100% score per file  
✅ **Rule Tracking**: 11 PCI/ORG rules tracked  
✅ **CSV Export**: Download remediated data  

## Troubleshooting

**MongoDB connection error:**
- Check `.env` MONGODB_URI is correct
- Ensure MongoDB is running (`mongosh` to test)
- For Atlas: Check IP whitelist includes your IP

**API errors:**
- Check server logs in terminal
- Verify both server (3001) and client (3000) are running
- Check browser console for CORS errors

**Frontend not loading:**
- Ensure `npm run dev:client` is running
- Check Vite is proxying `/api` to `http://localhost:3001`
- Clear browser cache

## Next Steps

1. ✅ Backend integrated (Express + MongoDB)
2. ✅ Frontend integrated (React + Vite)
3. ⏳ Replace mock processing with actual agent pipeline
4. ⏳ Add OpenAI integration for enhanced explanations
5. ⏳ Add authentication
6. ⏳ Deploy to production (Vercel + MongoDB Atlas)

---

**Built for Visa PCI DSS 4.0 Compliance** 🚀



