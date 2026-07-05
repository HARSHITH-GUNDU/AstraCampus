import { getDb } from '../db.js';

class MCPServer {
  constructor() {
    this.tools = {};
  }

  registerTool(name, func) {
    this.tools[name] = func;
  }

  async handleRequest(request) {
    try {
      const { method, params, id } = request;
      
      if (method === 'list_tools') {
        const toolsList = Object.entries(this.tools).map(([name, func]) => ({
          name,
          description: func.description || ''
        }));
        return { jsonrpc: '2.0', result: toolsList, id };
      }
      
      if (method === 'call_tool') {
        const { name, arguments: toolArgs } = params || {};
        if (!this.tools[name]) {
          return { jsonrpc: '2.0', error: { code: -32601, message: `Tool '${name}' not found` }, id };
        }
        
        const result = await this.tools[name](toolArgs);
        return { jsonrpc: '2.0', result, id };
      }

      return { jsonrpc: '2.0', error: { code: -32600, message: 'Invalid Request' }, id };
    } catch (e) {
      return { jsonrpc: '2.0', error: { code: -32603, message: e.message }, id: null };
    }
  }
}

export const mcpServer = new MCPServer();

// Register tools
mcpServer.registerTool('get_student_profile', async ({ student_id }) => {
  const db = await getDb();
  return db.get('SELECT full_name, email, major, gpa FROM students WHERE id = ?', [student_id]);
});

mcpServer.registerTool('list_academic_tasks', async ({ student_id, status }) => {
  const db = await getDb();
  if (status) {
    return db.all('SELECT * FROM academic_tasks WHERE student_id = ? AND status = ?', [student_id, status]);
  }
  return db.all('SELECT * FROM academic_tasks WHERE student_id = ?', [student_id]);
});

mcpServer.registerTool('get_pdf_content', async ({ student_id, pdf_id }) => {
  const db = await getDb();
  const pdf = await db.get('SELECT filename, summary, parsed_text FROM pdf_resources WHERE student_id = ? AND id = ?', [student_id, pdf_id]);
  if (!pdf) return { error: 'PDF resource not found' };
  return {
    filename: pdf.filename,
    summary: pdf.summary,
    parsed_text: pdf.parsed_text ? pdf.parsed_text.substring(0, 10000) : 'No text parsed.'
  };
});

mcpServer.registerTool('save_quiz_cards', async ({ student_id, course, cards }) => {
  const db = await getDb();
  for (const card of cards) {
    await db.run('INSERT INTO quiz_cards (student_id, course, question, answer) VALUES (?, ?, ?, ?)', 
      [student_id, course, card.question, card.answer]);
  }
  return { success: true, count: cards.length };
});

mcpServer.registerTool('log_agent_activity', async ({ student_id, agent_name, action_type, details }) => {
  const db = await getDb();
  await db.run('INSERT INTO agent_activities (student_id, agent_name, action_type, details) VALUES (?, ?, ?, ?)',
    [student_id, agent_name, action_type, details]);
  return { success: true };
});
