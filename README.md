# Open SDR

v0.01

An agentic Sales Development Representative that works with you to build enriched lists for outbound prospecting, manage pipeline, or pair with channel partners. Runs entirely locally for data security. Uses CSVs as state and Git as history.

Designed to be operated by a professional — not to produce AI outbound slop. The agent handles the grunt work so you can focus on the go-to-market experience.

## Philosophy

**This is designed to be operated by an AI agent.**

The CLI exposes tools that an agent can call to build and manage your outbound operation. You can use any agentic coding tool:

- **GitHub Copilot CLI** 
- **Claude Code CLI** 
- **Codex CLI** 
- **Gemini CLI** 
- **OpenCode CLI**
- **Aider CLI**
- **Cursor CLI**
- **OpenClaw CLI** (Particularly good)

The agent reads `AGENT.md` for instructions, discovers available tools via the skill registry, and uses the CLI to persist data. You have a conversation, the agent does the work.

You can also run CLI commands directly as a human — useful for checking status, resetting data, or viewing the portal.

## The Workflow

1. **Product** — Define what you're selling
2. **Personas** — Define who you're targeting
3. **Regions** — Segment your market into territories
4. **Targets** — Identify specific companies in each region
5. **Contacts** — Find decision makers at target companies

## Quick Start

```bash
npm install
npm run dev -- start
```

### Using with an Agent

1. Open this folder in your agentic tool of choice
2. The agent will read `AGENT.md` for instructions
3. Start chatting — the agent drives the process interactively
4. Run `npm run dev -- portal` to visualize progress

### CLI Commands

These commands can be run by you or by the agent:

```bash
npm run dev -- start    # Interactive start menu
npm run dev -- status   # Show summary
npm run dev -- portal   # Open web dashboard
npm run dev -- skills   # List available tools
npm run dev -- reset    # Clear all data
npm run dev -- mock     # Demo with sample data
```

## Architecture

```
├── AGENT.md              # Agent instructions
├── src/
│   ├── cli.ts            # CLI interface
│   ├── core/
│   │   ├── agent_state.ts    # State tracking
│   │   └── skill_registry.ts # Tool discovery
│   ├── skills/
│   │   └── sdr_skills.ts     # SDR tools
│   └── tools/
│       └── csv_manager.ts    # CSV operations
├── data/                 # All data (CSV files)
│   ├── product.csv
│   ├── personas.csv
│   ├── regions.csv
│   └── regions/{region_id}/
│       ├── targets.csv
│       └── targets/{target_id}/
│           └── contacts.csv
└── index.html            # Web portal
```

## Data Model

All data is stored in CSVs for transparency:

```
Product (1) → Personas (N) → Regions (M) → Targets (K) → Contacts (2-5 per target)
```

Contacts are stored per-target to keep files small and focused.

## Future Tools

Everything is a tool the agent can use via CLI. Planned additions:

- **Outreach drafting** — Generate personalized email sequences
- **Email integration** — Send directly from the agent
- **Research tools** — Web scraping, LinkedIn enrichment
- **CRM sync** — Push data to Salesforce, HubSpot, etc.
- **Data export** — CSV/JSON export for other systems
- **Scheduling** — Book meetings directly

