import { mcpServer } from '../mcp/mcpServer.js';

export class GoogleADKAgent {
  constructor(name, systemInstruction) {
    this.name = name;
    this.systemInstruction = systemInstruction;
  }

  async callGemini(prompt) {
    // Return structured responses matching the multi-agent design patterns
    return `Mock response from ${this.name} handling your query.`;
  }
}

export class AcademicPlannerAgent extends GoogleADKAgent {
  constructor() {
    super('Academic Planner Agent', 'Create schedule recommendations in markdown tables.');
  }

  async generatePlan(studentId) {
    const tasksRes = await mcpServer.handleRequest({
      method: 'call_tool',
      params: { name: 'list_academic_tasks', arguments: { student_id: studentId, status: 'To Do' } },
      id: 1
    });
    const tasks = tasksRes.result || [];

    const profileRes = await mcpServer.handleRequest({
      method: 'call_tool',
      params: { name: 'get_student_profile', arguments: { student_id: studentId } },
      id: 2
    });
    const profile = profileRes.result || {};

    let response = `### Weekly Academic Study Plan for ${profile.full_name || 'Student'}\n`;
    response += `Recommended schedule matching major: **${profile.major || 'General'}**\n\n`;
    response += `| Day | Course | Allocated Tasks | Suggested Duration |\n`;
    response += `| --- | --- | --- | --- |\n`;
    for (const t of tasks.slice(0, 3)) {
      response += `| Weekday | ${t.course} | Study & complete '${t.title}' | ${t.estimated_hours} Hours |\n`;
    }
    if (tasks.length === 0) {
      response += `| Mon-Fri | General | Review upcoming assignments | 2 Hours/day |\n`;
    }

    await mcpServer.handleRequest({
      method: 'call_tool',
      params: {
        name: 'log_agent_activity',
        arguments: {
          student_id: studentId,
          agent_name: this.name,
          action_type: 'Plan Generation',
          details: 'Generated weekly study schedule recommendation.'
        }
      },
      id: 3
    });

    return response;
  }
}

export class StudyAssistantAgent extends GoogleADKAgent {
  constructor() {
    super('Study Assistant Agent', 'Summarize resource texts and build flashcard questions.');
  }

  async summarizePdf(studentId, pdfId) {
    const pdfRes = await mcpServer.handleRequest({
      method: 'call_tool',
      params: { name: 'get_pdf_content', arguments: { student_id: studentId, pdf_id: pdfId } },
      id: 1
    });
    const pdfData = pdfRes.result || {};

    const summary = `**Summary of ${pdfData.filename}**:\n- Core concepts and terms presented in study materials.\n- Key theoretical details, formulas, and definitions.\n- Practice review guide parameters.`;

    await mcpServer.handleRequest({
      method: 'call_tool',
      params: {
        name: 'log_agent_activity',
        arguments: {
          student_id: studentId,
          agent_name: this.name,
          action_type: 'PDF Summary',
          details: `Summarized PDF file '${pdfData.filename}'`
        }
      },
      id: 2
    });

    return summary;
  }

  async generateQuiz(studentId, course, topic) {
    const cards = [
      { question: `What is the fundamental concept of ${topic} in ${course}?`, answer: `The core foundation of ${topic} includes key theories and definitions.` },
      { question: `Explain one key definition related to ${topic}.`, answer: `Definition details specific components and standardized structures.` },
      { question: `What is a common application of ${topic}?`, answer: `It is widely used to resolve complex academic calculations and build models.` }
    ];

    await mcpServer.handleRequest({
      method: 'call_tool',
      params: { name: 'save_quiz_cards', arguments: { student_id: studentId, course, cards } },
      id: 3
    });

    await mcpServer.handleRequest({
      method: 'call_tool',
      params: {
        name: 'log_agent_activity',
        arguments: {
          student_id: studentId,
          agent_name: this.name,
          action_type: 'Quiz Generation',
          details: `Generated study flashcards for ${course}.`
        }
      },
      id: 4
    });

    return cards;
  }
}

export class ProgressCoachAgent extends GoogleADKAgent {
  constructor() {
    super('Progress Coach Agent', 'Review task completeness metrics and provide motivational advice.');
  }

  async analyzeProgress(studentId) {
    const tasksRes = await mcpServer.handleRequest({
      method: 'call_tool',
      params: { name: 'list_academic_tasks', arguments: { student_id: studentId } },
      id: 1
    });
    const tasks = tasksRes.result || [];

    const profileRes = await mcpServer.handleRequest({
      method: 'call_tool',
      params: { name: 'get_student_profile', arguments: { student_id: studentId } },
      id: 2
    });
    const profile = profileRes.result || {};

    const completed = tasks.filter(t => t.status === 'Completed');
    const todo = tasks.filter(t => t.status !== 'Completed');
    const rate = tasks.length > 0 ? Math.round((completed.length / tasks.length) * 100) : 100;

    let response = `### Academic Coaching Dashboard\n`;
    response += `Hello **${profile.full_name || 'Student'}**! Here is your academic check-in:\n\n`;
    response += `- **Task Completion Rate**: ${rate}% (${completed.length} of ${tasks.length} tasks completed)\n`;
    response += `- **Target Areas**: Pay special attention to high-priority items.\n\n`;
    response += `**Recommended Next Actions**:\n`;
    if (todo.length > 0) {
      response += `1. Begin work on high-priority task: **${todo[0].title}** for ${todo[0].course}.\n`;
      response += `2. Block out 2 hours this afternoon for dedicated deep focus.\n`;
    } else {
      response += `1. All current assignments completed! Excellent job keeping ahead.\n`;
    }

    await mcpServer.handleRequest({
      method: 'call_tool',
      params: {
        name: 'log_agent_activity',
        arguments: {
          student_id: studentId,
          agent_name: this.name,
          action_type: 'Analytics Recommendation',
          details: 'Generated coach progress review & metrics analysis.'
        }
      },
      id: 3
    });

    return response;
  }
}

export class CoordinatorAgent extends GoogleADKAgent {
  constructor() {
    super('Coordinator Agent', 'Orchestrates coordinator routing calls to target agents.');
    this.planner = new AcademicPlannerAgent();
    this.assistant = new StudyAssistantAgent();
    this.coach = new ProgressCoachAgent();
  }

  async routeRequest(studentId, requestText) {
    const textLower = requestText.toLowerCase();

    await mcpServer.handleRequest({
      method: 'call_tool',
      params: {
        name: 'log_agent_activity',
        arguments: {
          student_id: studentId,
          agent_name: this.name,
          action_type: 'Request Routing',
          details: `Coordinating query: '${requestText.substring(0, 60)}...'`
        }
      },
      id: 1
    });

    if (textLower.includes('plan') || textLower.includes('schedule') || textLower.includes('calendar')) {
      const response = await this.planner.generatePlan(studentId);
      return { response, active_agent: this.planner.name };
    } else if (textLower.includes('coach') || textLower.includes('progress') || textLower.includes('analytics')) {
      const response = await this.coach.analyzeProgress(studentId);
      return { response, active_agent: this.coach.name };
    } else if (textLower.includes('quiz') || textLower.includes('flashcard')) {
      const cards = await this.assistant.generateQuiz(studentId, 'General', 'Academic Topics');
      const response = `Study Assistant has generated 3 flashcards for you!\n\n` + cards.map(c => `**Q**: ${c.question}\n**A**: ${c.answer}`).join('\n\n');
      return { response, active_agent: this.assistant.name };
    } else {
      return {
        response: 'I am AstraCampus AI Coordinator Agent. You can ask me to "generate a study plan", "check my progress coach metrics", or "generate a quiz" to get started.',
        active_agent: this.name
      };
    }
  }
}
