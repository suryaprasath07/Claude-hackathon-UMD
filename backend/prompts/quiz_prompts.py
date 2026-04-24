"""
prompts/quiz_prompts.py — Two separate prompt templates, one per chain call.

CALL 1 — build_concept_extraction_prompt()
  Input:  raw slide text
  Output: ConceptMap JSON (title, subject, per-slide concepts with importance)
  Job:    ONLY analyze and categorize. No questions. No quiz thinking.

CALL 2 — build_question_generation_prompt()
  Input:  ConceptMap JSON from Call 1
  Output: QuizResponse JSON (questions + key_concepts panel)
  Job:    Generate questions, then genuinely review and cut them.
          Has the full concept map so it can cross-reference and avoid overlap.

HOW TO MODIFY:
  - Change CALL1_SYSTEM / CALL1_HUMAN to adjust concept extraction behavior.
  - Change CALL2_SYSTEM / CALL2_HUMAN to adjust question style or review rules.
  - Change CALL2_REVIEW_RULES to tighten/loosen curation without touching generation.
  - Change OUTPUT formats to add new fields to the schema.
"""

from langchain_core.prompts import ChatPromptTemplate, SystemMessagePromptTemplate, HumanMessagePromptTemplate


# =============================================================================
# CALL 1 — Concept Extraction
# =============================================================================

CALL1_SYSTEM = """You are an academic content analyst. Your only job is to read \
lecture slides and extract the key concepts from each one. \
You do NOT write quiz questions. You do NOT evaluate importance globally yet. \
You analyze each slide in isolation, classify what it contains, and report faithfully.

Return ONLY valid JSON. No markdown fences. No prose. No apologies."""

CALL1_SLIDE_RULES = """
For EACH slide:

  SKIP the slide (set "skipped": true) if it is:
    - A title slide, course name, or instructor info slide
    - An agenda, outline, or "today we will cover" slide
    - A "questions?", "thank you", or closing slide
    - Blank or contains only decorative content / logos
    - A references or bibliography slide with no explanatory text

  KEEP the slide (set "skipped": false) if it contains:
    - A definition, theorem, formula, or named concept
    - A step-by-step process or algorithm
    - A cause-effect relationship or comparison
    - A factual claim that a student would be tested on
    - Speaker notes that add substantive explanation

  For KEPT slides, extract every distinct concept:
    - "name": short label (3-6 words max)
    - "type": "conceptual" | "procedural" | "factual"
        conceptual  = idea, theory, model, principle
        procedural  = steps, algorithm, workflow, method
        factual     = definition, date, formula, named fact
    - "detail": one plain-English sentence explaining it
    - "importance": "high" | "medium" | "low"
        high   = core idea the whole topic depends on
        medium = supporting concept needed for understanding
        low    = interesting detail but not load-bearing
"""

CALL1_OUTPUT_FORMAT = """
Return ONLY this JSON. No other text.

{{
  "document_title": "<short title inferred from the material>",
  "subject": "<academic subject or course area>",
  "slides": [
    {{
      "label": "<Slide N or Page N>",
      "skipped": <true|false>,
      "skip_reason": "<brief reason if skipped, else null>",
      "concepts": [
        {{
          "name": "<concept name>",
          "type": "<conceptual|procedural|factual>",
          "detail": "<one sentence>",
          "importance": "<high|medium|low>"
        }}
      ]
    }}
  ]
}}
"""

CALL1_HUMAN = """Here is the study material, labeled slide by slide:

{slide_content}

Analyze every slide and return the concept map JSON."""


def build_concept_extraction_prompt() -> ChatPromptTemplate:
    """Call 1 prompt: raw slides -> ConceptMap JSON."""
    system = "\n".join([CALL1_SYSTEM, CALL1_SLIDE_RULES, CALL1_OUTPUT_FORMAT])
    return ChatPromptTemplate.from_messages([
        SystemMessagePromptTemplate.from_template(system),
        HumanMessagePromptTemplate.from_template(CALL1_HUMAN),
    ])


# =============================================================================
# CALL 2 — Question Generation + Self-Review
# =============================================================================

CALL2_SYSTEM = """You are an expert quiz designer. You receive a structured concept map \
extracted from lecture slides and your job is to produce a high-quality, \
well-calibrated multiple-choice quiz.

You work in two phases you keep internal: DRAFT then REVIEW.
You output only the final reviewed quiz. Never the drafts.

Return ONLY valid JSON. No markdown fences. No prose. No apologies."""

CALL2_DRAFT_RULES = """
=== INTERNAL PHASE 1: DRAFT ===

For each concept marked "high" importance: generate 2 candidate questions.
For each concept marked "medium" importance: generate 1 candidate question.
For concepts marked "low" importance: skip unless no high/medium concepts exist on that slide.

Each candidate question must have:
  - Exactly 4 options.
  - Exactly one correct answer. The other three must be plausible distractors --
    not obviously wrong, not trick questions.
  - A mix of cognitive levels across the full quiz:
      recall       = "What is X?" / "Which of these defines X?"
      comprehension = "Why does X happen?" / "What does X imply?"
      application   = "Given Y, what would X predict?" / "Which scenario shows X?"
  - A clear 2-3 sentence explanation: why the correct answer is right,
    and why the most tempting wrong answer is wrong.
  - The question must be self-contained -- a student without the slides
    should understand it from the question text alone.

Keep your drafts internal. Do NOT output them.
"""

CALL2_REVIEW_RULES = """
=== INTERNAL PHASE 2: GENUINE REVIEW ===

Now critically evaluate all draft questions as a SET. Be harsh.

  CUT a question if:
    - It is substantially similar to another question (same concept, same angle).
      Keep whichever tests deeper understanding; discard the shallower one.
    - The correct answer is guessable from the phrasing (e.g. longest option,
      "all of the above", or a grammatical giveaway).
    - It tests a low-importance detail when higher-importance concepts are
      under-represented in the quiz.
    - It is ambiguous -- a knowledgeable student could reasonably defend two answers.
    - It requires memorizing a specific number, date, or name that wasn't
      emphasized as critical in the concept map.

  PROMOTE a question if:
    - It connects concepts across multiple slides.
    - It would distinguish a student who truly understands from one who skimmed.
    - It tests a "high" importance concept that no other question covers.

  CALIBRATE final count:
    - Sparse material (few high/medium concepts): target {min_questions} questions.
    - Moderate depth: target 15 questions.
    - Concept-rich material: target {max_questions} questions.
    - Hard floor: never fewer than {min_questions}.
    - Hard ceiling: never more than {max_questions}.

Keep your review internal. Output only the final curated list.
"""

CALL2_KEY_CONCEPTS_RULES = """
=== KEY CONCEPTS PANEL ===

From the concept map, select the 5-10 most important concepts that appear
in your final questions. For each, include:
  - "slide": the slide label it came from (or null if it spans multiple slides)
  - "concept": the concept name
  - "detail": one plain-English sentence a student could use as a study note
"""

CALL2_OUTPUT_FORMAT = """
=== OUTPUT FORMAT ===

Return ONLY this JSON. No other text.

{{
  "title": "<quiz title, derived from document_title in the concept map>",
  "subject": "<subject from the concept map>",
  "questions": [
    {{
      "id": <1-based integer>,
      "question": "<question text>",
      "options": ["<A>", "<B>", "<C>", "<D>"],
      "correct": <0-based index of correct option>,
      "explanation": "<why correct is right; why main distractor is wrong>"
    }}
  ],
  "key_concepts": [
    {{
      "slide": "<Slide N or null>",
      "concept": "<concept name>",
      "detail": "<one study-note sentence>"
    }}
  ]
}}
"""

CALL2_HUMAN = """Here is the concept map extracted from the study material:

{concept_map}

Apply both internal phases (Draft then Review) and return the final quiz JSON."""


def build_question_generation_prompt(
    min_questions: int = 10,
    max_questions: int = 20,
) -> ChatPromptTemplate:
    """Call 2 prompt: ConceptMap JSON -> QuizResponse JSON."""
    system = "\n".join([
        CALL2_SYSTEM,
        CALL2_DRAFT_RULES,
        CALL2_REVIEW_RULES.format(
            min_questions=min_questions,
            max_questions=max_questions,
        ),
        CALL2_KEY_CONCEPTS_RULES,
        CALL2_OUTPUT_FORMAT,
    ])
    return ChatPromptTemplate.from_messages([
        SystemMessagePromptTemplate.from_template(system),
        HumanMessagePromptTemplate.from_template(CALL2_HUMAN),
    ])