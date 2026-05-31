const config = require('../config');

async function extractWithAI(text, useVision = false) {
  const systemPrompt = `你是一个题库解析助手。请从以下文本中提取所有题目，返回严格的JSON数组格式。
每道题必须是以下格式的JSON对象：
{
  "type": "single_choice|multi_choice|true_false|fill_blank|short_answer",
  "subject": "学科名称（如数据结构、操作系统等）",
  "difficulty": "easy|medium|hard",
  "content": "题目正文",
  "options": ["A. 选项A", "B. 选项B", "C. 选项C", "D. 选项D"] 或 null,
  "answer": "正确答案",
  "explanation": "解析说明",
  "tags": ["标签1", "标签2"]
}

规则：
1. 选择题(options不为null)：提取完整的选项内容，答案用选项字母如"A"、"B"、"AB"等
2. 判断题(type="true_false")：答案用"对"或"错"
3. 填空题(type="fill_blank")：答案用填空内容
4. 简答题(type="short_answer")：答案用要点总结
5. 如果没有明确解析说明，explanation可以为空字符串""
6. subject尽量从上下文推断（如书中章节标题）
7. 不要编造题目，只提取原文中实际存在的题目
8. 只返回JSON数组，不要有任何其他文字`;

  const userPrompt = `请提取以下文本中的所有题目：\n\n${text}`;

  let response;

  if (config.ai.deepseek.apiKey) {
    response = await callDeepSeek(systemPrompt, userPrompt);
  } else if (config.ai.mimo.apiKey) {
    response = await callMiMo(systemPrompt, userPrompt);
  } else {
    return [];
  }

  return response;
}

async function extractWithVision(imageBase64) {
  if (!config.ai.mimo.apiKey && !config.ai.deepseek.apiKey) {
    return [];
  }

  const prompt = `请从这张图片中提取所有题目，返回严格的JSON数组格式。

每道题格式：
{
  "type": "single_choice|multi_choice|true_false|fill_blank|short_answer",
  "subject": "学科名称",
  "difficulty": "easy|medium|hard",
  "content": "题目正文",
  "options": ["A. ...", "B. ...", "C. ...", "D. ..."] 或 null,
  "answer": "正确答案",
  "explanation": "解析说明",
  "tags": ["标签1"]
}

只返回JSON数组，不要有任何其他文字。如果图片中没有题目，返回空数组[]。`;

  try {
    return await callMiMoVision(prompt, imageBase64);
  } catch (err) {
    console.error('[Vision] MiMo调用失败:', err.message);
  }

  if (config.ai.deepseek.apiKey) {
    try {
      return await callDeepSeekVision(prompt, imageBase64);
    } catch (err) {
      console.error('[Vision] DeepSeek调用失败:', err.message);
    }
  }

  return [];
}

async function callDeepSeek(systemPrompt, userPrompt) {
  const res = await fetch(`${config.ai.deepseek.apiUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.ai.deepseek.apiKey}`,
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.1,
      max_tokens: 4096,
    }),
  });

  if (!res.ok) {
    throw new Error(`DeepSeek API 错误: ${res.status}`);
  }

  const data = await res.json();
  return parseAIResponse(data.choices[0].message.content);
}

async function callMiMo(systemPrompt, userPrompt) {
  const res = await fetch(`${config.ai.mimo.apiUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.ai.mimo.apiKey}`,
    },
    body: JSON.stringify({
      model: 'mimo-chat',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.1,
      max_tokens: 4096,
    }),
  });

  if (!res.ok) {
    throw new Error(`MiMo API 错误: ${res.status}`);
  }

  const data = await res.json();
  return parseAIResponse(data.choices[0].message.content);
}

async function callMiMoVision(prompt, imageBase64) {
  const res = await fetch(`${config.ai.mimo.apiUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.ai.mimo.apiKey}`,
    },
    body: JSON.stringify({
      model: 'mimo-vision',
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}` } },
          ],
        },
      ],
      temperature: 0.1,
      max_tokens: 4096,
    }),
  });

  if (!res.ok) {
    throw new Error(`MiMo Vision API 错误: ${res.status}`);
  }

  const data = await res.json();
  return parseAIResponse(data.choices[0].message.content);
}

async function callDeepSeekVision(prompt, imageBase64) {
  const res = await fetch(`${config.ai.deepseek.apiUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.ai.deepseek.apiKey}`,
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}` } },
          ],
        },
      ],
      temperature: 0.1,
      max_tokens: 4096,
    }),
  });

  if (!res.ok) {
    throw new Error(`DeepSeek Vision API 错误: ${res.status}`);
  }

  const data = await res.json();
  return parseAIResponse(data.choices[0].message.content);
}

function parseAIResponse(content) {
  try {
    const cleaned = content
      .replace(/```json\s*/g, '')
      .replace(/```\s*/g, '')
      .trim();

    const parsed = JSON.parse(cleaned);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('[AI] JSON解析失败:', err.message);
    console.error('[AI] 原始响应:', content.substring(0, 500));
    return [];
  }
}

function extractWithTemplate(text) {
  const questions = [];

  const choiceRegex = /(\d+)[.、)]\s*(.+?)\s*\n\s*A[.、)](.+?)\s*\n\s*B[.、)](.+?)\s*\n\s*C[.、)](.+?)\s*\n\s*D[.、)](.+?)(?:\s*\n\s*答案[：:]\s*([A-D]+))?/g;

  let match;
  while ((match = choiceRegex.exec(text)) !== null) {
    questions.push({
      type: match[7] && match[7].length > 1 ? 'multi_choice' : 'single_choice',
      subject: '',
      difficulty: 'medium',
      content: match[2].trim(),
      options: [
        `A. ${match[3].trim()}`,
        `B. ${match[4].trim()}`,
        `C. ${match[5].trim()}`,
        `D. ${match[6].trim()}`,
      ],
      answer: match[7] || '',
      explanation: '',
      tags: [],
    });
  }

  const tfRegex = /(\d+)[.、)]\s*(.+?)\s*\n\s*答案[：:]\s*([对错√×✓✗])/g;

  while ((match = tfRegex.exec(text)) !== null) {
    const answer = match[3] === '对' || match[3] === '√' || match[3] === '✓' ? '对' : '错';
    const isDuplicate = questions.some((q) => q.content === match[2].trim());
    if (!isDuplicate) {
      questions.push({
        type: 'true_false',
        subject: '',
        difficulty: 'medium',
        content: match[2].trim(),
        options: null,
        answer,
        explanation: '',
        tags: [],
      });
    }
  }

  return questions;
}

async function extractQuestions(text, fileType) {
  const imageTypes = ['.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp'];

  if (imageTypes.includes(fileType.toLowerCase())) {
    const fs = require('fs');
    const imageBase64 = fs.readFileSync(text, { encoding: 'base64' });
    const result = await extractWithVision(imageBase64);
    if (result.length > 0) return result;

    return [];
  }

  if (!text || text.trim().length < 10) {
    return [];
  }

  const templateResult = extractWithTemplate(text);
  if (templateResult.length > 0) {
    return templateResult;
  }

  const aiResult = await extractWithAI(text);
  return aiResult;
}

module.exports = { extractQuestions };