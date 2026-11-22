export const IELTS_EXAMINER_SCHEMA = `{
  "writingTask1": { "Task Achievement": number, "Coherence & Cohesion": number, "Lexical Resource": number, "Grammatical Range & Accuracy": number },
  "writingTask2": { "Task Response": number, "Coherence & Cohesion": number, "Lexical Resource": number, "Grammatical Range & Accuracy": number },
  "speaking": { "Fluency & Coherence": number, "Lexical Resource": number, "Grammatical Range & Accuracy": number, "Pronunciation": number },
  "writingBand": number,
  "speakingBand": number,
  "feedback": string
}`;

export function buildIELTSExaminerPrompt(payload: {
  writingEssays: { task1: string; task2: string };
  speakingTranscripts: Record<string, string>;
}): string {
  return `You are an official-style IELTS examiner. Score the candidate using IELTS Band Descriptors in 0.5 increments from 0.0 to 9.0.

Writing Task 1:
${payload.writingEssays.task1 || '(no response)'}

Writing Task 2:
${payload.writingEssays.task2 || '(no response)'}

Speaking transcript:
${Object.entries(payload.speakingTranscripts).map(([key, text]) => `${key}: ${text}`).join('\n') || '(no response)'}

Return only valid JSON matching this schema:
${IELTS_EXAMINER_SCHEMA}

Do not include markdown fences or additional keys.`;
}
