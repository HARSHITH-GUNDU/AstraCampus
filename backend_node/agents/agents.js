import { callTool } from '../mcp/mcpServer.js';
import { generate, generateJson, isLlmEnabled } from '../llm.js';

// AstraCampus multi-agent system.
//
// Each agent follows the same pattern:
//   1. Gather grounding context from the database via MCP tools (never direct DB access).
//   2. Reason over that context with Gemini (real LLM call).
//   3. Fall back to a deterministic, still-useful response if the LLM is offline.
//   4. Log its action through the MCP `log_agent_activity` tool for observability.
//
// This keeps the agents decoupled from persistence (all I/O goes through the MCP
// tool boundary) and keeps every response grounded in the student's real data.

/** Base class carrying a name, a system persona, and a grounded-generation helper. */
export class GoogleADKAgent {
  constructor(name, systemInstruction) {
    this.name = name;
    this.systemInstruction = systemInstruction;
  }

  /**
   * Reason over grounding context with Gemini, falling back to a deterministic
   * response when the LLM is unavailable.
   * @param {string} task - Natural-language instruction for this turn.
   * @param {object} context - Structured grounding data serialized into the prompt.
   * @param {string} fallback - Deterministic text used when the LLM is offline/fails.
   */
  async reason(task, context, fallback) {
    const prompt = `${task}\n\nGrounding data (JSON):\n${JSON.stringify(context, null, 2)}`;
    const text = await generate(this.systemInstruction, prompt);
    return text || fallback;
  }

  /** Persist an audit entry for this agent's action via the MCP tool layer. */
  async logActivity(studentId, actionType, details) {
    await callTool('log_agent_activity', {
      student_id: studentId,
      agent_name: this.name,
      action_type: actionType,
      details
    });
  }
}

export class AcademicPlannerAgent extends GoogleADKAgent {
  constructor() {
    super(
      'Academic Planner Agent',
      'You are an academic planning specialist. Produce a concise, realistic weekly study schedule as a GitHub-flavored markdown table. Balance workload across days, prioritize urgent/high-priority tasks, and respect the estimated hours. Keep it under 200 words.'
    );
  }

  async generatePlan(studentId) {
    // 1. Ground on the student's open tasks and profile via MCP tools.
    const tasks = (await callTool('list_academic_tasks', { student_id: studentId, status: 'To Do' })) || [];
    const profile = (await callTool('get_student_profile', { student_id: studentId })) || {};

    // 3. Deterministic fallback used when Gemini is offline.
    let fallback = `### Weekly Academic Study Plan for ${profile.full_name || 'Student'}\n`;
    fallback += `Recommended schedule matching major: **${profile.major || 'General'}**\n\n`;
    fallback += `| Day | Course | Allocated Tasks | Suggested Duration |\n`;
    fallback += `| --- | --- | --- | --- |\n`;
    for (const t of tasks.slice(0, 3)) {
      fallback += `| Weekday | ${t.course} | Study & complete '${t.title}' | ${t.estimated_hours} Hours |\n`;
    }
    if (tasks.length === 0) {
      fallback += `| Mon-Fri | General | Review upcoming assignments | 2 Hours/day |\n`;
    }

    // 2. Real LLM reasoning grounded on the fetched data.
    const response = await this.reason(
      `Create a personalized weekly study plan for ${profile.full_name || 'the student'} (major: ${profile.major || 'General'}, GPA: ${profile.gpa || 'N/A'}).`,
      { profile, open_tasks: tasks },
      fallback
    );

    await this.logActivity(studentId, 'Plan Generation', 'Generated weekly study schedule recommendation.');
    return response;
  }
}

export class StudyAssistantAgent extends GoogleADKAgent {
  constructor() {
    super(
      'Study Assistant Agent',
      'You are a study assistant that turns course materials into clear, concise learning aids. When summarizing, extract key concepts, definitions, and exam-relevant points as tight bullet lists.'
    );
  }

  async summarizePdf(studentId, pdfId) {
    // Fetch the parsed text through the MCP tool boundary.
    const pdfData = (await callTool('get_pdf_content', { student_id: studentId, pdf_id: pdfId })) || {};

    const fallback = `**Summary of ${pdfData.filename || 'document'}**:\n- Core concepts and terms presented in study materials.\n- Key theoretical details, formulas, and definitions.\n- Practice review guide parameters.`;

    const response = await this.reason(
      `Summarize the following study material titled "${pdfData.filename || 'document'}" into a study-ready briefing with a bold title and bullet points highlighting key concepts and likely exam topics.`,
      { filename: pdfData.filename, text: (pdfData.parsed_text || '').slice(0, 8000) },
      fallback
    );

    await this.logActivity(studentId, 'PDF Summary', `Summarized PDF file '${pdfData.filename || 'document'}'`);
    return response;
  }

  async generateQuiz(studentId, course, topic) {
    // Deterministic fallback deck (used when the LLM is offline).
    let cards = [
      { question: `What is the fundamental concept of ${topic} in ${course}?`, answer: `The core foundation of ${topic} includes key theories and definitions.` },
      { question: `Explain one key definition related to ${topic}.`, answer: `Definition details specific components and standardized structures.` },
      { question: `What is a common application of ${topic}?`, answer: `It is widely used to resolve complex academic calculations and build models.` }
    ];

    // Ask Gemini for a real, structured flashcard deck as strict JSON.
    const llmCards = await generateJson(
      this.systemInstruction,
      `Generate exactly 5 study flashcards for the course "${course}" on the topic "${topic}". ` +
      `Return a JSON array of objects, each with a "question" and an "answer" field. ` +
      `Questions should test understanding, not just recall. Answers should be 1-2 sentences.`
    );
    if (Array.isArray(llmCards) && llmCards.length > 0) {
      cards = llmCards
        .filter(c => c && c.question && c.answer)
        .map(c => ({ question: String(c.question), answer: String(c.answer) }));
    }

    await callTool('save_quiz_cards', { student_id: studentId, course, cards });
    await this.logActivity(studentId, 'Quiz Generation', `Generated study flashcards for ${course}.`);
    return cards;
  }
}

export class ProgressCoachAgent extends GoogleADKAgent {
  constructor() {
    super(
      'Progress Coach Agent',
      'You are a supportive but honest academic progress coach. Review completion metrics and give a short, motivating check-in with 2-3 concrete, prioritized next actions. Use markdown with a heading and bullet lists.'
    );
  }

  async analyzeProgress(studentId) {
    const tasks = (await callTool('list_academic_tasks', { student_id: studentId })) || [];
    const profile = (await callTool('get_student_profile', { student_id: studentId })) || {};

    const completed = tasks.filter(t => t.status === 'Completed');
    const todo = tasks.filter(t => t.status !== 'Completed');
    const rate = tasks.length > 0 ? Math.round((completed.length / tasks.length) * 100) : 100;

    let fallback = `### Academic Coaching Dashboard\n`;
    fallback += `Hello **${profile.full_name || 'Student'}**! Here is your academic check-in:\n\n`;
    fallback += `- **Task Completion Rate**: ${rate}% (${completed.length} of ${tasks.length} tasks completed)\n`;
    fallback += `- **Target Areas**: Pay special attention to high-priority items.\n\n`;
    fallback += `**Recommended Next Actions**:\n`;
    if (todo.length > 0) {
      fallback += `1. Begin work on high-priority task: **${todo[0].title}** for ${todo[0].course}.\n`;
      fallback += `2. Block out 2 hours this afternoon for dedicated deep focus.\n`;
    } else {
      fallback += `1. All current assignments completed! Excellent job keeping ahead.\n`;
    }

    const response = await this.reason(
      `Give ${profile.full_name || 'the student'} a progress check-in. Their task completion rate is ${rate}% (${completed.length}/${tasks.length}).`,
      { profile, completion_rate: rate, completed_count: completed.length, total_count: tasks.length, pending_tasks: todo },
      fallback
    );

    await this.logActivity(studentId, 'Analytics Recommendation', 'Generated coach progress review & metrics analysis.');
    return response;
  }
}

/**
 * The Coordinator routes an incoming request to the best specialist agent.
 * When the LLM is available it classifies intent semantically; otherwise it
 * falls back to keyword matching so routing still works offline.
 */
export class CoordinatorAgent extends GoogleADKAgent {
  constructor() {
    super('Coordinator Agent', 'You classify a student request into exactly one of: PLAN, PROGRESS, QUIZ, or GENERAL. Reply with only that single word.');
    this.planner = new AcademicPlannerAgent();
    this.assistant = new StudyAssistantAgent();
    this.coach = new ProgressCoachAgent();
  }

  /** Determine intent using the LLM, with a keyword fallback. */
  async classifyIntent(requestText) {
    const llm = await generate(
      this.systemInstruction,
      `Classify this request: "${requestText}". Reply with one word: PLAN, PROGRESS, QUIZ, or GENERAL.`
    );
    if (llm) {
      const label = llm.toUpperCase();
      if (label.includes('PLAN')) return 'PLAN';
      if (label.includes('PROGRESS')) return 'PROGRESS';
      if (label.includes('QUIZ')) return 'QUIZ';
      if (label.includes('GENERAL')) return 'GENERAL';
    }
    const t = requestText.toLowerCase();
    if (t.includes('plan') || t.includes('schedule') || t.includes('calendar')) return 'PLAN';
    if (t.includes('coach') || t.includes('progress') || t.includes('analytics')) return 'PROGRESS';
    if (t.includes('quiz') || t.includes('flashcard')) return 'QUIZ';
    return 'GENERAL';
  }

  async routeRequest(studentId, requestText) {
    await this.logActivity(studentId, 'Request Routing', `Coordinating query: '${requestText.substring(0, 60)}...'`);

    const intent = await this.classifyIntent(requestText);

    if (intent === 'PLAN') {
      const response = await this.planner.generatePlan(studentId);
      return { response, active_agent: this.planner.name };
    }
    if (intent === 'PROGRESS') {
      const response = await this.coach.analyzeProgress(studentId);
      return { response, active_agent: this.coach.name };
    }
    if (intent === 'QUIZ') {
      const cards = await this.assistant.generateQuiz(studentId, 'General', 'Academic Topics');
      const response = `Study Assistant has generated ${cards.length} flashcards for you!\n\n` +
        cards.map(c => `**Q**: ${c.question}\n**A**: ${c.answer}`).join('\n\n');
      return { response, active_agent: this.assistant.name };
    }

    return {
      response: `I am AstraCampus AI Coordinator Agent${isLlmEnabled() ? '' : ' (running in offline demo mode)'}. You can ask me to "generate a study plan", "check my progress coach metrics", or "generate a quiz" to get started.`,
      active_agent: this.name
    };
  }
}
