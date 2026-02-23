/**
 * Agent Relay Server
 * 
 * A simple Express + WebSocket server that:
 * 1. Serves static files (the portal)
 * 2. Manages coding agent sessions via PTY
 * 3. Relays messages between browser and agents
 * 4. Persists session logs to data/sessions/
 */

import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import * as pty from 'node-pty';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const SESSIONS_DIR = path.join(ROOT_DIR, 'data', 'sessions');

// Ensure sessions directory exists
if (!fs.existsSync(SESSIONS_DIR)) {
  fs.mkdirSync(SESSIONS_DIR, { recursive: true });
}

// Simple timestamped logger
function log(category: string, ...args: any[]) {
  const ts = new Date().toISOString().slice(11, 23);
  console.log(`[${ts}] [${category}]`, ...args);
}

function logError(category: string, ...args: any[]) {
  const ts = new Date().toISOString().slice(11, 23);
  console.error(`[${ts}] [${category}] ERROR:`, ...args);
}

// ============================================================================
// Types
// ============================================================================

interface AgentSession {
  id: string;
  agent: string;
  args: string[];
  pty: pty.IPty;
  startedAt: Date;
  context?: SessionContext;
  logFile: string;
  logStream: fs.WriteStream;
}

interface SessionContext {
  url?: string;
  regionId?: string;
  businessId?: string;
  contactId?: string;
}

interface ClientMessage {
  type: 'start_session' | 'send_message' | 'close_session' | 'list_sessions' | 'get_session_log';
  sessionId?: string;
  message?: string;
  config?: {
    agent: string;
    args: string[];
    context?: SessionContext;
  };
}

interface ServerMessage {
  type: 'session_created' | 'output' | 'session_closed' | 'sessions_list' | 'session_log' | 'error';
  sessionId?: string;
  data?: string;
  reason?: string;
  message?: string;
  sessions?: Array<{ id: string; agent: string; startedAt: string }>;
  config?: { agent: string; args: string[] };
}

// ============================================================================
// Session Manager
// ============================================================================

class SessionManager {
  private sessions: Map<string, AgentSession> = new Map();
  private sessionCounter = 0;

  generateId(): string {
    return `session_${Date.now()}_${++this.sessionCounter}`;
  }

  create(config: { agent: string; args: string[]; context?: SessionContext }, onData: (data: string) => void, onExit: (code: number) => void): AgentSession {
    const id = this.generateId();
    const { agent, args, context } = config;

    log('Session', `Creating session ${id}: ${agent} ${args.join(' ')}`);

    // Create log file for this session
    const logFile = path.join(SESSIONS_DIR, `${id}.log`);
    const logStream = fs.createWriteStream(logFile, { flags: 'a' });
    
    // Write session metadata
    const metadata = {
      id,
      agent,
      args,
      context,
      startedAt: new Date().toISOString(),
      cwd: ROOT_DIR
    };
    logStream.write(`=== SESSION START ===\n${JSON.stringify(metadata, null, 2)}\n=== OUTPUT ===\n`);

    // Try spawning the agent directly (preferred for TUIs). Fall back to a login shell
    // if direct spawn fails. Direct spawn avoids extra layer of shell escaping and
    // often fixes issues with interactive UIs emitting escape sequences.
    log('Session', `Spawning PTY: ${agent} with args:`, args);

    // Build the full command for logging and for shell fallback
    const fullCommand = [agent, ...args].map(a => {
      if (a.includes(' ')) return `"${a}"`;
      return a;
    }).join(' ');
    log('Session', `Full command: ${fullCommand}`);

    let shell: pty.IPty;
    try {
      // First attempt: spawn the agent binary directly
      shell = pty.spawn(agent, args, {
        name: 'xterm-256color',
        cols: 120,
        rows: 40,
        cwd: ROOT_DIR,
        env: { ...process.env, FORCE_COLOR: '1', TERM: 'xterm-256color' }
      });
      log('Session', `PTY spawned (direct) with PID: ${shell.pid}`);
    } catch (errDirect: any) {
      log('Session', `Direct spawn failed, falling back to login shell:`, errDirect && errDirect.message);
      try {
        shell = pty.spawn('/bin/zsh', ['-l', '-c', fullCommand], {
          name: 'xterm-256color',
          cols: 120,
          rows: 40,
          cwd: ROOT_DIR,
          env: { ...process.env, FORCE_COLOR: '1', TERM: 'xterm-256color' }
        });
        log('Session', `PTY spawned (shell) with PID: ${shell.pid}`);
      } catch (errShell: any) {
        logError('Session', `Failed to spawn PTY (shell fallback):`, errShell.message);
        logStream.write(`\n=== ERROR ===\nFailed to spawn: ${errShell.message}\n`);
        logStream.end();
        throw errShell;
      }
    }

    const session: AgentSession = {
      id,
      agent,
      args,
      pty: shell,
      startedAt: new Date(),
      context,
      logFile,
      logStream
    };

    // Handle output
    shell.onData((data) => {
      log('PTY', `[${id}] Output: ${data.length} bytes`);
      logStream.write(data);
      onData(data);
    });

    // Handle exit
    shell.onExit(({ exitCode }) => {
      log('Session', `[${id}] Exited with code: ${exitCode}`);
      logStream.write(`\n=== SESSION END ===\nExit code: ${exitCode}\n`);
      logStream.end();
      this.sessions.delete(id);
      onExit(exitCode);
    });

    this.sessions.set(id, session);
    return session;
  }

  send(sessionId: string, message: string): boolean {
    const session = this.sessions.get(sessionId);
    if (!session) {
      log('Session', `Cannot send to ${sessionId}: session not found`);
      return false;
    }
    
    // Normalize message so pressing "Send" behaves like hitting Enter in a terminal.
    // If the message does not already end with a newline/carriage-return, append CR.
    let toSend = message ?? '';
    if (!toSend.endsWith('\n') && !toSend.endsWith('\r')) {
      toSend += '\r';
    } else {
      // Convert LF to CR which is expected by many PTY programs
      toSend = toSend.replace(/\n/g, '\r');
    }

    log('Session', `[${sessionId}] Sending ${toSend.length} bytes to PTY`);
    session.logStream.write(`\n>>> USER INPUT >>>\n${message}\n<<< END INPUT <<<\n`);

    // Write to the PTY stdin
    session.pty.write(toSend);
    return true;
  }

  close(sessionId: string): boolean {
    const session = this.sessions.get(sessionId);
    if (!session) {
      log('Session', `Cannot close ${sessionId}: session not found`);
      return false;
    }

    log('Session', `[${sessionId}] Closing session`);
    session.logStream.write(`\n=== SESSION CLOSED BY USER ===\n`);
    session.logStream.end();
    session.pty.kill();
    this.sessions.delete(sessionId);
    return true;
  }

  get(sessionId: string): AgentSession | undefined {
    return this.sessions.get(sessionId);
  }

  list(): Array<{ id: string; agent: string; startedAt: string }> {
    return Array.from(this.sessions.values()).map(s => ({
      id: s.id,
      agent: s.agent,
      startedAt: s.startedAt.toISOString()
    }));
  }

  // Get log content for a session (active or from file)
  getLog(sessionId: string): string | null {
    // Try to read from file
    const logFile = path.join(SESSIONS_DIR, `${sessionId}.log`);
    if (fs.existsSync(logFile)) {
      return fs.readFileSync(logFile, 'utf-8');
    }
    return null;
  }

  // List all session logs (including completed ones)
  listAllLogs(): Array<{ id: string; file: string; size: number; mtime: Date }> {
    const files = fs.readdirSync(SESSIONS_DIR).filter(f => f.endsWith('.log'));
    return files.map(f => {
      const filePath = path.join(SESSIONS_DIR, f);
      const stat = fs.statSync(filePath);
      return {
        id: f.replace('.log', ''),
        file: f,
        size: stat.size,
        mtime: stat.mtime
      };
    });
  }

  closeAll(): void {
    for (const session of this.sessions.values()) {
      session.logStream.write(`\n=== SESSION CLOSED BY SERVER SHUTDOWN ===\n`);
      session.logStream.end();
      session.pty.kill();
    }
    this.sessions.clear();
  }
}

// ============================================================================
// Server Setup
// ============================================================================

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server });
const sessionManager = new SessionManager();

log('Server', `Root directory: ${ROOT_DIR}`);
log('Server', `Sessions directory: ${SESSIONS_DIR}`);

// Serve static files
app.use(express.static(ROOT_DIR));

// API endpoint to list session logs
app.get('/api/sessions', (req, res) => {
  res.json(sessionManager.listAllLogs());
});

// API endpoint to get a specific session log
app.get('/api/sessions/:id', (req, res) => {
  const logContent = sessionManager.getLog(req.params.id);
  if (logContent) {
    res.type('text/plain').send(logContent);
  } else {
    res.status(404).json({ error: 'Session not found' });
  }
});

// WebSocket connection handler
wss.on('connection', (ws: WebSocket, req) => {
  log('WS', `Client connected from ${req.socket.remoteAddress}`);

  // Track which sessions this client is subscribed to
  const clientSessions = new Set<string>();

  ws.on('message', (raw: Buffer) => {
    let msg: ClientMessage;
    try {
      msg = JSON.parse(raw.toString());
    } catch (e) {
      logError('WS', 'Invalid JSON message:', raw.toString().slice(0, 100));
      sendError(ws, 'Invalid JSON message');
      return;
    }

    log('WS', `Received: ${msg.type}`, msg.sessionId || '', msg.config ? JSON.stringify(msg.config) : '');

    switch (msg.type) {
      case 'start_session': {
        if (!msg.config) {
          logError('WS', 'Missing config for start_session');
          sendError(ws, 'Missing config for start_session');
          return;
        }

        const { agent, args, context } = msg.config;
        log('WS', `Starting session: agent=${agent}, args=${args.join(' ')}`);

        try {
          const session = sessionManager.create(
            { agent, args, context },
            // On data from agent
            (data) => {
              send(ws, {
                type: 'output',
                sessionId: session.id,
                data
              });
            },
            // On agent exit
            (code) => {
              clientSessions.delete(session.id);
              send(ws, {
                type: 'session_closed',
                sessionId: session.id,
                reason: code === 0 ? 'agent_exited' : 'error'
              });
            }
          );

          clientSessions.add(session.id);

          send(ws, {
            type: 'session_created',
            sessionId: session.id,
            config: { agent, args }
          });

          log('WS', `Session created: ${session.id}`);

        } catch (err: any) {
          logError('WS', `Failed to start session:`, err.message, err.stack);
          sendError(ws, `Failed to start session: ${err.message}`);
        }
        break;
      }

      case 'send_message': {
        if (!msg.sessionId || !msg.message) {
          logError('WS', 'Missing sessionId or message');
          sendError(ws, 'Missing sessionId or message');
          return;
        }

        log('WS', `Sending message to ${msg.sessionId}: "${msg.message.slice(0, 50)}..."`);
        const success = sessionManager.send(msg.sessionId, msg.message);
        if (!success) {
          logError('WS', `Session ${msg.sessionId} not found`);
          sendError(ws, `Session ${msg.sessionId} not found`, msg.sessionId);
        }
        break;
      }

      case 'close_session': {
        if (!msg.sessionId) {
          sendError(ws, 'Missing sessionId');
          return;
        }

        log('WS', `Closing session: ${msg.sessionId}`);
        const closed = sessionManager.close(msg.sessionId);
        clientSessions.delete(msg.sessionId);
        
        if (closed) {
          send(ws, {
            type: 'session_closed',
            sessionId: msg.sessionId,
            reason: 'user_closed'
          });
        } else {
          sendError(ws, `Session ${msg.sessionId} not found`, msg.sessionId);
        }
        break;
      }

      case 'list_sessions': {
        const sessions = sessionManager.list();
        log('WS', `Listing sessions: ${sessions.length} active`);
        send(ws, {
          type: 'sessions_list',
          sessions
        });
        break;
      }

      case 'get_session_log': {
        if (!msg.sessionId) {
          sendError(ws, 'Missing sessionId');
          return;
        }
        const logContent = sessionManager.getLog(msg.sessionId);
        send(ws, {
          type: 'session_log',
          sessionId: msg.sessionId,
          data: logContent || ''
        });
        break;
      }

      default:
        logError('WS', `Unknown message type: ${(msg as any).type}`);
        sendError(ws, `Unknown message type: ${(msg as any).type}`);
    }
  });

  ws.on('close', () => {
    log('WS', 'Client disconnected');
  });

  ws.on('error', (err) => {
    logError('WS', 'WebSocket error:', err);
  });
});

function send(ws: WebSocket, msg: ServerMessage) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function sendError(ws: WebSocket, message: string, sessionId?: string) {
  send(ws, { type: 'error', message, sessionId });
}

// ============================================================================
// Start Server
// ============================================================================

const PORT = parseInt(process.env.PORT || '3000', 10);

server.listen(PORT, '127.0.0.1', () => {
  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║                    OPEN SDR SERVER                            ║
╚═══════════════════════════════════════════════════════════════╝

  Portal:     http://localhost:${PORT}
  WebSocket:  ws://localhost:${PORT}

  Press Ctrl+C to stop.
`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down...');
  sessionManager.closeAll();
  server.close(() => {
    console.log('Server closed.');
    process.exit(0);
  });
});

process.on('SIGTERM', () => {
  sessionManager.closeAll();
  server.close(() => process.exit(0));
});
