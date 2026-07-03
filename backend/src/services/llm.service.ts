import Groq from 'groq-sdk';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// Best free model on Groq for structured JSON output
const MODEL = 'llama-3.3-70b-versatile';

// ─── FALLBACKS (when LLM fails — system never breaks) ────────────────────────
const PRE_VISIT_FALLBACK = {
  urgency: 'Medium' as const,
  chief_complaint: 'Patient-reported symptoms (AI summary unavailable)',
  suggested_questions: [
    'Can you describe your symptoms in more detail?',
    'When did your symptoms first appear?',
    'Do you have any relevant medical history or allergies?',
  ],
  generated: false,
};

const POST_VISIT_FALLBACK = (notes: string) =>
  notes
    ? 'Your visit is complete. Please follow your prescribed treatment. Contact your doctor if symptoms worsen.'
    : 'Post-visit summary unavailable. Please contact your doctor for details.';

// ─── PRE-VISIT SUMMARY ────────────────────────────────────────────────────────
export async function generatePreVisitSummary(symptoms: string) {
  if (!symptoms.trim()) return PRE_VISIT_FALLBACK;

  try {
    const response = await groq.chat.completions.create({
      model: MODEL,
      temperature: 0.3,
      max_tokens: 500,
      messages: [
        {
          role: 'system',
          content: 'You are a clinical assistant. Always respond with valid JSON only. No explanation, no markdown, no code fences.',
        },
        {
          role: 'user',
          content: `Analyse the following patient-reported symptoms and return a JSON object with exactly these fields:
- urgency: "Low" | "Medium" | "High"
- chief_complaint: string (one sentence, plain English, max 20 words)
- suggested_questions: string[] (exactly 3 questions the doctor should ask)

Symptoms: ${symptoms}`,
        },
      ],
    });

    const text = response.choices[0]?.message?.content || '';
    const clean = text.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(clean);

    return {
      urgency:             parsed.urgency             ?? 'Medium',
      chief_complaint:     parsed.chief_complaint     ?? PRE_VISIT_FALLBACK.chief_complaint,
      suggested_questions: parsed.suggested_questions ?? PRE_VISIT_FALLBACK.suggested_questions,
      generated: true,
    };
  } catch (err) {
    console.error('[LLM] Pre-visit summary failed:', err);
    return PRE_VISIT_FALLBACK;   // graceful fallback — booking still proceeds
  }
}

// ─── POST-VISIT SUMMARY ───────────────────────────────────────────────────────
export async function generatePostVisitSummary(clinicalNotes: string): Promise<string> {
  if (!clinicalNotes.trim()) return POST_VISIT_FALLBACK('');

  try {
    const response = await groq.chat.completions.create({
      model: MODEL,
      temperature: 0.4,
      max_tokens: 800,
      messages: [
        {
          role: 'system',
          content: 'You are a patient communication specialist. Use simple, friendly language. No medical jargon.',
        },
        {
          role: 'user',
          content: `Convert the following clinical notes into a patient-friendly summary.

Structure your response in exactly 3 sections:
1. What happened during your visit (2–3 sentences)
2. Your medications (name, dose, when to take — simple list)
3. Follow-up steps and warning signs to watch for

Clinical notes: ${clinicalNotes}`,
        },
      ],
    });

    return response.choices[0]?.message?.content || POST_VISIT_FALLBACK(clinicalNotes);
  } catch (err) {
    console.error('[LLM] Post-visit summary failed:', err);
    return POST_VISIT_FALLBACK(clinicalNotes);  // system does NOT break
  }
}
