import { getDb } from '../db.js';

// Model Context Protocol (MCP) tool server.
//
// This implements the JSON-RPC 2.0 surface of MCP: `initialize`, `tools/list`,
// and `tools/call`, including tool input schemas and structured error codes.
// It is the ONLY component that touches the database on behalf of agents — the
// agents themselves never run SQL directly. This enforces a clean, auditable
// tool boundary between reasoning (agents) and data access (this server), and
// lets the same tool layer be exposed over the network via the /mcp/proxy route.

const PROTOCOL_VERSION = '2024-11-05';

// JSON-RPC 2.0 standard error codes.
const ERR_INVALID_REQUEST = -32600;
const ERR_METHOD_NOT_FOUND = -32601;
const ERR_INVALID_PARAMS = -32602;
const ERR_INTERNAL = -32603;

class MCPServer {
  constructor() {
    // name -> { description, inputSchema, required, handler }
    this.tools = {};
  }

  /**
   * Register an MCP tool.
   * @param {string} name
   * @param {{description: string, inputSchema: object, required?: string[]}} spec
   * @param {(args: object) => Promise<any>} handler
   */
  registerTool(name, spec, handler) {
    this.tools[name] = { ...spec, handler };
  }

  /** Build a JSON-RPC error envelope. */
  #error(id, code, message) {
    return { jsonrpc: '2.0', error: { code, message }, id: id ?? null };
  }

  /** Build a JSON-RPC success envelope. */
  #ok(id, result) {
    return { jsonrpc: '2.0', result, id: id ?? null };
  }

  /**
   * Handle a single JSON-RPC request. Supports the MCP method names
   * (`initialize`, `tools/list`, `tools/call`) plus legacy aliases
   * (`list_tools`, `call_tool`) for backward compatibility.
   */
  async handleRequest(request) {
    const { method, params, id } = request || {};

    try {
      switch (method) {
        case 'initialize':
          // MCP handshake: advertise protocol version and capabilities.
          return this.#ok(id, {
            protocolVersion: PROTOCOL_VERSION,
            capabilities: { tools: { listChanged: false } },
            serverInfo: { name: 'astracampus-mcp', version: '1.0.0' }
          });

        case 'tools/list':
        case 'list_tools': {
          const tools = Object.entries(this.tools).map(([name, t]) => ({
            name,
            description: t.description || '',
            inputSchema: t.inputSchema || { type: 'object' }
          }));
          return this.#ok(id, { tools });
        }

        case 'tools/call':
        case 'call_tool': {
          const { name, arguments: toolArgs } = params || {};
          const tool = this.tools[name];
          if (!tool) return this.#error(id, ERR_METHOD_NOT_FOUND, `Tool '${name}' not found`);

          // Validate required arguments before touching the database.
          const args = toolArgs || {};
          for (const key of tool.required || []) {
            if (args[key] === undefined || args[key] === null) {
              return this.#error(id, ERR_INVALID_PARAMS, `Missing required argument '${key}' for tool '${name}'`);
            }
          }

          const result = await tool.handler(args);
          return this.#ok(id, result);
        }

        default:
          return this.#error(id, method ? ERR_METHOD_NOT_FOUND : ERR_INVALID_REQUEST, `Unknown method '${method}'`);
      }
    } catch (e) {
      return this.#error(id, ERR_INTERNAL, e.message);
    }
  }
}

export const mcpServer = new MCPServer();

/**
 * In-process convenience wrapper used by agents. Issues a spec-compliant
 * `tools/call` request and returns the unwrapped result, throwing on error.
 * @param {string} name - Tool name.
 * @param {object} args - Tool arguments.
 */
export async function callTool(name, args) {
  const res = await mcpServer.handleRequest({
    jsonrpc: '2.0',
    method: 'tools/call',
    params: { name, arguments: args },
    id: Date.now()
  });
  if (res.error) throw new Error(`MCP tool '${name}' failed: ${res.error.message}`);
  return res.result;
}

// --- Tool registrations ---------------------------------------------------

mcpServer.registerTool(
  'get_student_profile',
  {
    description: "Fetch a student's profile (name, email, major, GPA).",
    inputSchema: { type: 'object', properties: { student_id: { type: 'integer' } } },
    required: ['student_id']
  },
  async ({ student_id }) => {
    const db = await getDb();
    return db.get('SELECT full_name, email, major, gpa FROM students WHERE id = ?', [student_id]);
  }
);

mcpServer.registerTool(
  'list_academic_tasks',
  {
    description: 'List a student\'s academic tasks, optionally filtered by status.',
    inputSchema: {
      type: 'object',
      properties: { student_id: { type: 'integer' }, status: { type: 'string' } }
    },
    required: ['student_id']
  },
  async ({ student_id, status }) => {
    const db = await getDb();
    if (status) {
      return db.all('SELECT * FROM academic_tasks WHERE student_id = ? AND status = ?', [student_id, status]);
    }
    return db.all('SELECT * FROM academic_tasks WHERE student_id = ?', [student_id]);
  }
);

mcpServer.registerTool(
  'get_pdf_content',
  {
    description: 'Retrieve parsed text and summary for an uploaded PDF resource.',
    inputSchema: {
      type: 'object',
      properties: { student_id: { type: 'integer' }, pdf_id: { type: 'integer' } }
    },
    required: ['student_id', 'pdf_id']
  },
  async ({ student_id, pdf_id }) => {
    const db = await getDb();
    const pdf = await db.get('SELECT filename, summary, parsed_text FROM pdf_resources WHERE student_id = ? AND id = ?', [student_id, pdf_id]);
    if (!pdf) return { error: 'PDF resource not found' };
    return {
      filename: pdf.filename,
      summary: pdf.summary,
      parsed_text: pdf.parsed_text ? pdf.parsed_text.substring(0, 10000) : 'No text parsed.'
    };
  }
);

mcpServer.registerTool(
  'save_quiz_cards',
  {
    description: 'Persist a set of generated quiz flashcards for a student.',
    inputSchema: {
      type: 'object',
      properties: {
        student_id: { type: 'integer' },
        course: { type: 'string' },
        cards: { type: 'array', items: { type: 'object' } }
      }
    },
    required: ['student_id', 'course', 'cards']
  },
  async ({ student_id, course, cards }) => {
    const db = await getDb();
    for (const card of cards) {
      await db.run('INSERT INTO quiz_cards (student_id, course, question, answer) VALUES (?, ?, ?, ?)',
        [student_id, course, card.question, card.answer]);
    }
    return { success: true, count: cards.length };
  }
);

mcpServer.registerTool(
  'log_agent_activity',
  {
    description: 'Record an agent action in the audit log for observability.',
    inputSchema: {
      type: 'object',
      properties: {
        student_id: { type: 'integer' },
        agent_name: { type: 'string' },
        action_type: { type: 'string' },
        details: { type: 'string' }
      }
    },
    required: ['student_id', 'agent_name', 'action_type', 'details']
  },
  async ({ student_id, agent_name, action_type, details }) => {
    const db = await getDb();
    await db.run('INSERT INTO agent_activities (student_id, agent_name, action_type, details) VALUES (?, ?, ?, ?)',
      [student_id, agent_name, action_type, details]);
    return { success: true };
  }
);
