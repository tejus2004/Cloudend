# CloudEnd

An AI-driven cloud infrastructure manager that uses conversational AI to help you design, plan, and deploy AWS infrastructure through natural language.

## ✨ Features

- 🤖 **Conversational Infrastructure Management** - Create AWS resources using natural language
- 💬 **Interactive Configuration** - AI guides you through infrastructure options and best practices
- 📝 **Infrastructure as Code** - Generates Pulumi TypeScript code automatically
- 💰 **Cost Estimation** - Preview estimated costs before deployment
- 🔍 **Preview Before Deploy** - See what will be created with `pulumi preview`
- 🚀 **One-Click Deployment** - Deploy infrastructure to AWS with confirmation
- 📊 **Real-time Progress Tracking** - Monitor deployment status with live updates
- 🔐 **Secure Credential Management** - Encrypted storage of AWS credentials
- 👤 **Multi-user Support** - Isolated workspaces and state management per user

## 🏗️ Supported AWS Resources

| Resource | Features |
|----------|----------|
| **S3 Buckets** | Versioning, encryption (AES256/KMS), lifecycle rules, CORS, static website hosting, public access controls |
| **EC2 Instances** | Instance types, AMI selection, storage configuration, security groups, IAM roles, detailed monitoring |
| **RDS Databases** | PostgreSQL/MySQL/MariaDB, Multi-AZ, automated backups, Performance Insights, enhanced monitoring |
| **VPC** | Custom CIDR blocks, public/private subnets, NAT gateways, DNS settings |

## 🛠️ Tech Stack

### Backend
- **Runtime:** Bun
- **Framework:** Hono (lightweight web framework)
- **API:** tRPC (type-safe APIs)
- **Database:** PostgreSQL with Drizzle ORM
- **Job Queue:** BullMQ + Redis
- **AI:** Vercel AI SDK with custom agent tools
- **Infrastructure:** Pulumi Automation API

### Frontend
- **Framework:** Next.js 15 (App Router)
- **UI:** React 19, Radix UI, Tailwind CSS, Framer Motion
- **State Management:** TanStack Query (React Query)
- **API Client:** tRPC with React hooks
- **Styling:** Biome for code formatting

## 📋 Prerequisites

- [Bun](https://bun.sh/) >= 1.2.20
- [Node.js](https://nodejs.org/) >= 18
- [PostgreSQL](https://www.postgresql.org/) database
- [Redis](https://redis.io/) server (for job queue)
- [Pulumi CLI](https://www.pulumi.com/docs/install/)
- AWS Account with access credentials

### Install Pulumi CLI

```bash
# macOS
brew install pulumi

# Windows
choco install pulumi

# Linux
curl -fsSL https://get.pulumi.com | sh
```

## 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone <repository-url>
cd cloudend
```

### 2. Install Dependencies

```bash
bun install
```

### 3. Set Up Environment Variables

Create `.env` files in both `apps/server` and `apps/web`:

**apps/server/.env:**
```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/cloudend

# Redis
REDIS_URL=redis://localhost:6379

# Better Auth
BETTER_AUTH_SECRET=your-secret-key-here
BETTER_AUTH_URL=http://localhost:3000

# CORS
CORS_ORIGIN=http://localhost:3001

# Pulumi (optional)
PULUMI_ACCESS_TOKEN=your-pulumi-token

# Encryption Key (for AWS credentials)
ENCRYPTION_KEY=your-32-character-encryption-key
```

**apps/web/.env:**
```env
NEXT_PUBLIC_API_URL=http://localhost:3000
```

### 4. Start Required Services

```bash
# Start Redis with Docker Compose
docker-compose up -d

# Or run Redis locally
redis-server
```

### 5. Set Up Database

```bash
# Push database schema
bun db:push

# Or run migrations
bun db:migrate
```

### 6. Start Development Servers

```bash
# Start all services (web + server)
bun dev

# Or start individually:
bun dev:web      # Web app on http://localhost:3001
bun dev:server   # API server on http://localhost:3000
bun worker       # Background job worker
```

## 📖 Usage

### 1. Sign Up / Login
Navigate to `http://localhost:3001` and create an account.

### 2. Configure AWS Credentials
Go to onboarding and enter your AWS credentials:
- AWS Access Key ID
- AWS Secret Access Key
- Default Region

### 3. Start a Chat
Click "New Chat" and start describing your infrastructure needs:

**Example conversations:**
```
You: Create an S3 bucket called my-app-storage

AI: I'll help you create an S3 bucket. Let me ask about some configuration options:
    - Do you want versioning enabled? (Recommended for data protection)
    - Encryption type: AES256 or AWS KMS?
    - Should this bucket be private or need public access?
    ...

You: Enable versioning and use AES256 encryption, keep it private

AI: [Generates Pulumi code with cost estimate]
    Would you like to preview these changes?

You: yes

AI: [Shows preview of resources to be created]
    Ready to deploy?

You: deploy

AI: ✅ Deployment completed successfully!
```

### 4. Monitor Progress
Real-time progress indicators show the status of preview and deployment operations.

## 🏃 Development Commands

```bash
# Development
bun dev                 # Start all apps in development mode
bun dev:web            # Start web app only (port 3001)
bun dev:server         # Start server only (port 3000)
bun worker             # Start background worker

# Database
bun db:push            # Push schema changes to database
bun db:studio          # Open Drizzle Studio (database GUI)
bun db:generate        # Generate migrations
bun db:migrate         # Run migrations

# Build & Quality
bun build              # Build all apps for production
bun check              # Format code with Biome
bun check-types        # Type check all packages
```

## 📁 Project Structure

```
cloudend/
├── apps/
│   ├── server/              # Backend API
│   │   ├── src/
│   │   │   ├── index.ts     # Main Hono app
│   │   │   ├── worker.ts    # BullMQ worker
│   │   │   ├── db/          # Database schema & migrations
│   │   │   ├── lib/
│   │   │   │   ├── agent.ts           # AI agent with tools
│   │   │   │   ├── infrastructure/    # Code generation & planning
│   │   │   │   └── pulumi/           # Pulumi execution
│   │   │   └── routers/     # tRPC routers
│   │   └── package.json
│   │
│   └── web/                 # Frontend Next.js app
│       ├── src/
│       │   ├── app/         # Next.js app router
│       │   ├── components/  # React components
│       │   ├── hooks/       # Custom React hooks
│       │   └── lib/         # Utilities
│       └── package.json
│
├── data/
│   └── pulumi-state/        # Pulumi state files (per user)
│
├── docker-compose.yml       # Redis service
├── turbo.json              # Turborepo configuration
├── biome.json              # Code formatter config
└── package.json            # Root package.json
```

## 🔄 How It Works

### 1. Code Generation
When you request infrastructure, the AI agent:
- Asks clarifying questions about configuration
- Uses template generators to create Pulumi TypeScript code
- Provides cost estimates
- Returns a request ID for tracking

### 2. Preview Phase
When you confirm preview:
- Creates a persistent workspace in `data/pulumi-state/{userId}/{projectName}/`
- Writes Pulumi code to `index.ts`
- Creates `Pulumi.yaml` and `package.json`
- Installs dependencies (workspace.install → bun → npm fallback)
- Runs `pulumi preview` to show planned changes
- Returns preview results with resource details

### 3. Deploy Phase
When you confirm deployment:
- Uses the same workspace directory
- Installs dependencies if needed
- Runs `pulumi up` to create actual AWS resources
- Returns deployment results with resource ARNs/IDs

### 4. Background Jobs
- Infrastructure operations run asynchronously via BullMQ
- Real-time progress updates stored in Redis
- UI displays progress indicators during execution
- Worker process handles preview, deploy, and destroy operations

## 🗄️ Database Schema

- **users** - User accounts (Better Auth)
- **chats** - Chat conversation sessions
- **messages** - Chat message history
- **aws_credentials** - Encrypted AWS credentials per user
- **infrastructure_requests** - Infrastructure deployment tracking

## 🔐 Security

- AWS credentials are encrypted using AES-256 before storage
- User-isolated Pulumi state directories
- Session-based authentication with Better Auth
- CORS protection
- Secure environment variable management

## 🐛 Troubleshooting

### Pulumi CLI Not Found
```bash
# Install Pulumi CLI
curl -fsSL https://get.pulumi.com | sh

# Verify installation
pulumi version
```

### Redis Connection Error
```bash
# Start Redis with Docker
docker-compose up -d

# Check Redis is running
redis-cli ping
```

### Database Connection Error
```bash
# Verify PostgreSQL is running
psql -U postgres -c "SELECT version();"

# Push schema
bun db:push
```

### Worker Not Processing Jobs
```bash
# Start the worker separately
bun worker

# Check Redis queue
redis-cli
> KEYS *
```

## 📝 License

[Add your license here]

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📧 Support

For issues and questions, please open an issue on GitHub.

---

Built with ❤️ using Bun, Next.js, Pulumi, and AI
