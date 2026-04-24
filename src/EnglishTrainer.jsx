import { startTransition, useEffect, useRef, useState } from "react";

const ENGLISH_KEYS = {
  sessionId: "english_mastery_session_id",
  mode: "english_mastery_mode",
  chat: "english_mastery_chat_v1",
  tasks: "english_mastery_tasks_v1",
  answers: "english_mastery_answers_v1",
  stats: "english_mastery_stats_v1",
  words: "english_mastery_words_v1",
  passages: "english_mastery_passages_v1",
  passageSelected: "english_mastery_passage_selected_v1",
  topic: "english_mastery_topic_v1",
  topicAttempts: "english_mastery_topic_attempts_v1",
};

const ENGLISH_MODES = {
  bpo: {
    label: "BPO Mode",
    detail:
      "Polite customer support communication with empathy, clarity, and calm phrasing.",
  },
  corporate: {
    label: "Corporate Mode",
    detail:
      "Professional office communication with concise, structured, and outcome-driven language.",
  },
  sales: {
    label: "Sales Mode",
    detail:
      "Persuasive but ethical sales communication focused on value and objection handling.",
  },
  interview: {
    label: "Interview Mode",
    detail:
      "Interview coaching focused on confident answers with clear structure and impact.",
  },
};

const DAILY_PROMPTS = [
  {
    id: "prompt-intro",
    title: "60-Second Introduction",
    prompt: "Introduce yourself in one minute with confidence and clarity.",
  },
  {
    id: "prompt-customer",
    title: "Customer Support Response",
    prompt: "Handle a frustrated customer while keeping your tone calm and helpful.",
  },
  {
    id: "prompt-progress",
    title: "Corporate Status Update",
    prompt: "Give a concise project update with progress, blockers, and next steps.",
  },
  {
    id: "prompt-sales",
    title: "Sales Value Pitch",
    prompt: "Pitch a solution in 30 seconds by focusing on outcomes and benefits.",
  },
  {
    id: "prompt-behavioral",
    title: "Interview STAR Story",
    prompt:
      "Answer a behavioral question using Situation, Task, Action, and Result.",
  },
  {
    id: "prompt-closing",
    title: "Confident Closing",
    prompt: "Close your response with a clear and professional final statement.",
  },
];

const INTERVIEW_QUESTIONS = [
  "Tell me about yourself.",
  "Why should we hire you?",
  "Describe a challenge you solved recently.",
  "How do you handle difficult clients?",
  "What is your greatest strength?",
  "Where do you see yourself in five years?",
];

const COMMON_WORDS = [
  {
    id: "adapt",
    word: "adapt",
    meaning: "to change behavior based on a new situation",
    example: "You must adapt your tone when speaking to senior clients.",
    type: "verb",
  },
  {
    id: "clarify",
    word: "clarify",
    meaning: "to make something easier to understand",
    example: "Could you clarify the deadline for this task?",
    type: "verb",
  },
  {
    id: "concise",
    word: "concise",
    meaning: "short but complete and clear",
    example: "Keep your interview answers concise and relevant.",
    type: "adjective",
  },
  {
    id: "empathy",
    word: "empathy",
    meaning: "the ability to understand another person's feelings",
    example: "Empathy helps in difficult customer conversations.",
    type: "noun",
  },
  {
    id: "negotiate",
    word: "negotiate",
    meaning: "to discuss and reach an agreement",
    example: "We negotiated a better delivery timeline.",
    type: "verb",
  },
  {
    id: "priority",
    word: "priority",
    meaning: "something that should be handled first",
    example: "Client support is our top priority.",
    type: "noun",
  },
  {
    id: "reliable",
    word: "reliable",
    meaning: "able to be trusted to do something well",
    example: "She is a reliable team member in high-pressure projects.",
    type: "adjective",
  },
  {
    id: "resolve",
    word: "resolve",
    meaning: "to solve a problem",
    example: "Our goal is to resolve the issue by today.",
    type: "verb",
  },
  {
    id: "strategy",
    word: "strategy",
    meaning: "a planned approach to achieve a goal",
    example: "We need a clear strategy for market expansion.",
    type: "noun",
  },
  {
    id: "transparent",
    word: "transparent",
    meaning: "open and honest in communication",
    example: "Being transparent builds trust with stakeholders.",
    type: "adjective",
  },
  {
    id: "achieve",
    word: "achieve",
    meaning: "to successfully reach a target",
    example: "I achieved my monthly sales target early.",
    type: "verb",
  },
  {
    id: "collaborate",
    word: "collaborate",
    meaning: "to work together with others",
    example: "Cross-functional teams collaborate on product launches.",
    type: "verb",
  },
  {
    id: "efficient",
    word: "efficient",
    meaning: "working well with little waste of time",
    example: "We need an efficient process for customer onboarding.",
    type: "adjective",
  },
  {
    id: "feedback",
    word: "feedback",
    meaning: "comments about performance to improve results",
    example: "Constructive feedback helps improve speaking skills.",
    type: "noun",
  },
  {
    id: "initiative",
    word: "initiative",
    meaning: "the ability to act without being told",
    example: "She showed initiative by solving the issue early.",
    type: "noun",
  },
  {
    id: "professional",
    word: "professional",
    meaning: "showing skill, respect, and proper behavior",
    example: "Always stay professional during difficult calls.",
    type: "adjective",
  },
  {
    id: "recommend",
    word: "recommend",
    meaning: "to suggest the best option",
    example: "I recommend a phased rollout for this feature.",
    type: "verb",
  },
  {
    id: "stakeholder",
    word: "stakeholder",
    meaning: "a person who is affected by a decision",
    example: "The update was shared with all stakeholders.",
    type: "noun",
  },
  {
    id: "timeline",
    word: "timeline",
    meaning: "a schedule showing when tasks should happen",
    example: "We finalized the project timeline in the meeting.",
    type: "noun",
  },
  {
    id: "valuable",
    word: "valuable",
    meaning: "important and useful",
    example: "Your experience is valuable to this role.",
    type: "adjective",
  },
];

const PASSAGE_LIBRARY = [
  {
    id: "passage-service",
    title: "Customer Service Recovery",
    level: "Beginner",
    text: "A customer called because her payment was charged twice. The support agent listened carefully, apologized sincerely, and reviewed the account details before making promises. After confirming the duplicate charge, he issued a refund and explained when the money would reflect in her account. He then shared a direct callback number and thanked her for her patience. The customer ended the call feeling respected because the agent used clear language, calm tone, and specific next steps.",
  },
  {
    id: "passage-office",
    title: "Project Update in a Team Meeting",
    level: "Intermediate",
    text: "During Monday's review meeting, the project manager explained that the team completed the first integration milestone one day ahead of schedule. She highlighted two risks: delayed approvals from an external vendor and limited testing time before release. Instead of only listing problems, she presented an action plan. One engineer would coordinate daily with the vendor, while another team would automate test scenarios to save time. The meeting ended with clear ownership, realistic deadlines, and strong confidence in delivery.",
  },
  {
    id: "passage-sales",
    title: "Consultative Sales Conversation",
    level: "Intermediate",
    text: "A salesperson met a potential client who wanted to reduce onboarding delays. Rather than immediately pitching features, she asked detailed questions about hiring volume, approval workflows, and team bottlenecks. After understanding the pain points, she demonstrated how the platform could cut manual tasks and improve visibility. She supported each claim with data from similar companies. By the end of the discussion, the client felt understood and requested a pilot because the conversation focused on outcomes, not just product descriptions.",
  },
  {
    id: "passage-career",
    title: "Interview Story Using STAR",
    level: "Advanced",
    text: "In an interview, a candidate was asked to describe a time he improved team productivity. He explained the situation: repeated delays in weekly reporting. His task was to reduce turnaround time without increasing errors. He designed a standardized template, trained teammates, and automated validations for common data issues. Within six weeks, report delivery improved by forty percent and error rates dropped significantly. The interviewer appreciated the answer because it was structured, measurable, and focused on clear impact.",
  },
];

const SPEAKING_TOPICS = [
  {
    id: "morning-routine",
    title: "Describe your ideal productive morning",
    prompts: [
      "What do you do first after waking up?",
      "How does your routine improve your performance?",
      "What habit would you recommend to others?",
    ],
    duration: 120,
  },
  {
    id: "work-challenge",
    title: "Talk about a challenge you solved at work",
    prompts: [
      "What was the problem?",
      "What actions did you take?",
      "What was the result?",
    ],
    duration: 150,
  },
  {
    id: "customer-conversation",
    title: "Handle an upset customer professionally",
    prompts: [
      "How will you calm the customer?",
      "What solution will you offer?",
      "How will you close the call?",
    ],
    duration: 120,
  },
  {
    id: "career-goals",
    title: "Explain your 5-year career goal",
    prompts: [
      "Where do you want to grow?",
      "What skills are you building?",
      "How does this role fit that path?",
    ],
    duration: 120,
  },
  {
    id: "product-pitch",
    title: "Pitch a product in 60 seconds",
    prompts: [
      "What problem does it solve?",
      "What is the biggest value?",
      "Why should someone choose it now?",
    ],
    duration: 90,
  },
  {
    id: "team-collaboration",
    title: "Discuss how you collaborate in a team",
    prompts: [
      "How do you handle disagreements?",
      "How do you share updates?",
      "How do you support teammates?",
    ],
    duration: 120,
  },
];

const EXPRESSION_TOOLKIT = [
  {
    label: "Clarifying",
    phrases: [
      "Let me clarify that point.",
      "To put it simply, ...",
      "What I mean is ...",
    ],
  },
  {
    label: "Agreeing Professionally",
    phrases: [
      "I agree with your perspective.",
      "That is a valid point.",
      "I see your point, and I would add ...",
    ],
  },
  {
    label: "Buying Time",
    phrases: [
      "That is a great question.",
      "Let me think about that for a moment.",
      "Here is how I would approach it.",
    ],
  },
  {
    label: "Closing Strong",
    phrases: [
      "To summarize, ...",
      "My key takeaway is ...",
      "I am confident this approach will deliver results.",
    ],
  },
];

const DEFAULT_STATS = {
  practiceSessions: 0,
  aiReplies: 0,
  activeDays: 0,
  lastPracticeDate: "",
};

const DEFAULT_SCORE_FEEDBACK =
  'Start practicing to get feedback on word count, sentence length, and "I" usage.';

function readJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    // Ignore write errors in restricted environments.
  }
}

function createSessionId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `session-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

function resolveApiBaseUrl() {
  const envBase = import.meta.env.VITE_AI_API_URL?.trim();
  if (envBase) {
    return envBase;
  }

  const isLocal =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";

  return isLocal
    ? "http://localhost:5000"
    : "https://elite-english-mastery-api.onrender.com";
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Unknown time";
  }

  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function countWords(text) {
  return (String(text || "").match(/\b[\w']+\b/g) || []).length;
}

function formatTimer(seconds) {
  const safe = Math.max(0, Number(seconds) || 0);
  const minutes = Math.floor(safe / 60)
    .toString()
    .padStart(2, "0");
  const remainder = Math.floor(safe % 60)
    .toString()
    .padStart(2, "0");
  return `${minutes}:${remainder}`;
}

function analyzeSpeakingText(text) {
  const words = text.match(/\b[\w']+\b/g) || [];
  const sentenceList = text
    .split(/[.!?]+/)
    .map((part) => part.trim())
    .filter(Boolean);

  const wordCount = words.length;
  const sentenceCount = sentenceList.length || 1;
  const avgSentenceLength = wordCount / sentenceCount;
  const iCount = words.filter((word) => word.toLowerCase() === "i").length;
  const iRatio = wordCount ? iCount / wordCount : 0;

  let score = 1;

  if (wordCount >= 25) {
    score += 3;
  } else if (wordCount >= 12) {
    score += 2;
  } else if (wordCount >= 6) {
    score += 1;
  }

  if (avgSentenceLength >= 8 && avgSentenceLength <= 16) {
    score += 3;
  } else if (avgSentenceLength >= 5 && avgSentenceLength <= 22) {
    score += 2;
  } else {
    score += 1;
  }

  if (iRatio <= 0.12 && iCount > 0) {
    score += 3;
  } else if (iRatio <= 0.25) {
    score += 2;
  } else {
    score += 1;
  }

  const tips = [];
  if (wordCount < 8) {
    tips.push("Use slightly longer responses.");
  }
  if (avgSentenceLength < 5) {
    tips.push("Build fuller sentences instead of fragments.");
  }
  if (iRatio > 0.25) {
    tips.push('Reduce repeated "I" usage for a stronger professional tone.');
  }
  if (!tips.length) {
    tips.push("Strong structure and balance. Keep this rhythm.");
  }

  return {
    score: Math.max(1, Math.min(10, score)),
    feedback: `Words: ${wordCount}, avg sentence length: ${avgSentenceLength.toFixed(
      1,
    )}, "I" count: ${iCount}. ${tips.join(" ")}`,
  };
}

function selectEnglishVoice() {
  const voices = window.speechSynthesis?.getVoices?.() || [];
  return (
    voices.find(
      (voice) =>
        /^en[-_]/i.test(voice.lang) &&
        /(google|samantha|zira|aria|davis)/i.test(voice.name),
    ) || voices.find((voice) => /^en[-_]/i.test(voice.lang)) || null
  );
}

export default function EnglishTrainer() {
  const [apiBaseUrl] = useState(() => resolveApiBaseUrl());
  const [sessionId] = useState(() => {
    const stored = window.localStorage.getItem(ENGLISH_KEYS.sessionId);
    if (stored) {
      return stored;
    }

    const created = createSessionId();
    window.localStorage.setItem(ENGLISH_KEYS.sessionId, created);
    return created;
  });

  const [mode, setMode] = useState(() => {
    const storedMode = window.localStorage.getItem(ENGLISH_KEYS.mode);
    return ENGLISH_MODES[storedMode] ? storedMode : "bpo";
  });
  const [messageInput, setMessageInput] = useState("");
  const [chatHistory, setChatHistory] = useState(() => {
    const saved = readJSON(ENGLISH_KEYS.chat, []);
    if (Array.isArray(saved) && saved.length) {
      return saved;
    }

    return [
      {
        id: "english-welcome",
        role: "assistant",
        text: "Welcome to Grace App. Choose a mode and begin your first practice round.",
        createdAt: new Date().toISOString(),
      },
    ];
  });
  const [dailyStatus, setDailyStatus] = useState(() => {
    const stored = readJSON(ENGLISH_KEYS.tasks, {});
    const seeded = {};
    DAILY_PROMPTS.forEach((item) => {
      seeded[item.id] = Boolean(stored[item.id]);
    });
    return seeded;
  });
  const [interviewQuestion, setInterviewQuestion] = useState(
    INTERVIEW_QUESTIONS[0],
  );
  const [interviewAnswerInput, setInterviewAnswerInput] = useState("");
  const [interviewAnswers, setInterviewAnswers] = useState(() => {
    const saved = readJSON(ENGLISH_KEYS.answers, []);
    return Array.isArray(saved) ? saved : [];
  });
  const [stats, setStats] = useState(() => ({
    ...DEFAULT_STATS,
    ...readJSON(ENGLISH_KEYS.stats, DEFAULT_STATS),
  }));

  const [wordQuery, setWordQuery] = useState("");
  const [learnedWords, setLearnedWords] = useState(() =>
    readJSON(ENGLISH_KEYS.words, {}),
  );

  const [selectedPassageId, setSelectedPassageId] = useState(() => {
    const stored = window.localStorage.getItem(ENGLISH_KEYS.passageSelected);
    return PASSAGE_LIBRARY.some((item) => item.id === stored)
      ? stored
      : PASSAGE_LIBRARY[0].id;
  });
  const [passageProgress, setPassageProgress] = useState(() =>
    readJSON(ENGLISH_KEYS.passages, {}),
  );
  const [passageTimeInput, setPassageTimeInput] = useState("");
  const [passageSummaryInput, setPassageSummaryInput] = useState("");

  const [selectedTopicId, setSelectedTopicId] = useState(() => {
    const stored = window.localStorage.getItem(ENGLISH_KEYS.topic);
    return SPEAKING_TOPICS.some((item) => item.id === stored)
      ? stored
      : SPEAKING_TOPICS[0].id;
  });
  const [topicAttempts, setTopicAttempts] = useState(() => {
    const saved = readJSON(ENGLISH_KEYS.topicAttempts, []);
    return Array.isArray(saved) ? saved : [];
  });
  const [topicTranscript, setTopicTranscript] = useState("");
  const [topicTimerSeconds, setTopicTimerSeconds] = useState(120);
  const [topicTimerRunning, setTopicTimerRunning] = useState(false);

  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [isRecognitionSupported, setIsRecognitionSupported] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [speakingScore, setSpeakingScore] = useState({
    value: null,
    feedback: DEFAULT_SCORE_FEEDBACK,
  });
  const [isMounted, setIsMounted] = useState(false);

  const recognitionRef = useRef(null);
  const chatLogRef = useRef(null);
  const submitMessageRef = useRef(null);

  const modeConfig = ENGLISH_MODES[mode] || ENGLISH_MODES.bpo;
  const completedDaily = DAILY_PROMPTS.filter((item) => dailyStatus[item.id]).length;
  const dailyPercent = Math.round((completedDaily / DAILY_PROMPTS.length) * 100);
  const wordsLearnedCount = Object.values(learnedWords).filter(Boolean).length;
  const passagesCompleted = PASSAGE_LIBRARY.filter(
    (passage) => passageProgress[passage.id]?.completed,
  ).length;
  const cardStyle = (index) => ({ "--card-index": index });

  const selectedPassage =
    PASSAGE_LIBRARY.find((passage) => passage.id === selectedPassageId) ||
    PASSAGE_LIBRARY[0];
  const selectedPassageWords = countWords(selectedPassage.text);
  const selectedPassageSeconds = Number(passageTimeInput) || 0;
  const selectedPassageWpm =
    selectedPassageSeconds > 0
      ? Math.round(selectedPassageWords / (selectedPassageSeconds / 60))
      : 0;

  const selectedTopic =
    SPEAKING_TOPICS.find((topic) => topic.id === selectedTopicId) ||
    SPEAKING_TOPICS[0];

  const filteredWords = COMMON_WORDS.filter((item) => {
    const q = wordQuery.trim().toLowerCase();
    if (!q) {
      return true;
    }
    return (
      item.word.toLowerCase().includes(q) ||
      item.meaning.toLowerCase().includes(q) ||
      item.example.toLowerCase().includes(q)
    );
  });

  useEffect(() => {
    const timer = window.setTimeout(() => setIsMounted(true), 20);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    window.localStorage.setItem(ENGLISH_KEYS.mode, mode);
  }, [mode]);

  useEffect(() => {
    writeJSON(ENGLISH_KEYS.chat, chatHistory);
  }, [chatHistory]);

  useEffect(() => {
    writeJSON(ENGLISH_KEYS.tasks, dailyStatus);
  }, [dailyStatus]);

  useEffect(() => {
    writeJSON(ENGLISH_KEYS.answers, interviewAnswers);
  }, [interviewAnswers]);

  useEffect(() => {
    writeJSON(ENGLISH_KEYS.stats, stats);
  }, [stats]);

  useEffect(() => {
    writeJSON(ENGLISH_KEYS.words, learnedWords);
  }, [learnedWords]);

  useEffect(() => {
    writeJSON(ENGLISH_KEYS.passages, passageProgress);
  }, [passageProgress]);

  useEffect(() => {
    window.localStorage.setItem(ENGLISH_KEYS.passageSelected, selectedPassageId);
  }, [selectedPassageId]);

  useEffect(() => {
    window.localStorage.setItem(ENGLISH_KEYS.topic, selectedTopicId);
  }, [selectedTopicId]);

  useEffect(() => {
    writeJSON(ENGLISH_KEYS.topicAttempts, topicAttempts);
  }, [topicAttempts]);

  useEffect(() => {
    if (!chatLogRef.current) {
      return;
    }

    chatLogRef.current.scrollTop = chatLogRef.current.scrollHeight;
  }, [chatHistory]);

  useEffect(() => {
    submitMessageRef.current = handleSubmitMessage;
  });

  useEffect(() => {
    const record = passageProgress[selectedPassageId] || {};
    setPassageTimeInput(record.seconds ? String(record.seconds) : "");
    setPassageSummaryInput(record.summary || "");
  }, [selectedPassageId]);

  useEffect(() => {
    setTopicTimerRunning(false);
    setTopicTimerSeconds(selectedTopic.duration);
  }, [selectedTopicId, selectedTopic.duration]);

  useEffect(() => {
    if (!topicTimerRunning) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setTopicTimerSeconds((current) => {
        if (current <= 1) {
          window.clearInterval(timer);
          setTopicTimerRunning(false);
          return 0;
        }
        return current - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [topicTimerRunning]);

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setIsRecognitionSupported(false);
      return undefined;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0].transcript)
        .join(" ")
        .trim();

      if (!transcript) {
        return;
      }

      startTransition(() => setMessageInput(transcript));
      submitMessageRef.current?.(transcript, { fromVoice: true });
    };
    recognition.onerror = (event) => {
      setIsListening(false);
      const messageMap = {
        "not-allowed":
          "Microphone access is blocked. Please allow mic permission and try again.",
        "audio-capture":
          "No microphone was detected. Connect a microphone and retry.",
        network: "Voice recognition network issue. Please check your connection.",
        aborted: "Voice input was interrupted. Start again when ready.",
      };
      setError(messageMap[event.error] || "Voice input failed. Please retry.");
    };

    recognitionRef.current = recognition;

    return () => {
      recognition.onstart = null;
      recognition.onend = null;
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.stop();
      recognitionRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!window.speechSynthesis) {
      return undefined;
    }

    window.speechSynthesis.onvoiceschanged = () => {
      selectEnglishVoice();
    };

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  function appendChatMessage(role, text) {
    const nextMessage = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
      role,
      text,
      createdAt: new Date().toISOString(),
    };

    startTransition(() => {
      setChatHistory((current) => [...current, nextMessage].slice(-80));
    });
  }

  function registerPracticeSession() {
    const todayKey = new Date().toISOString().slice(0, 10);

    setStats((current) => {
      const next = {
        ...current,
        practiceSessions: current.practiceSessions + 1,
      };

      if (current.lastPracticeDate !== todayKey) {
        next.activeDays = current.activeDays + 1;
        next.lastPracticeDate = todayKey;
      }

      return next;
    });
  }

  function speakText(text) {
    if (!voiceEnabled) {
      setError("Voice output is off. Turn on Voice On to hear playback.");
      return;
    }

    if (!window.speechSynthesis) {
      setError("Speech synthesis is not supported in this browser.");
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.volume = 1;

    const voice = selectEnglishVoice();
    if (voice) {
      utterance.voice = voice;
    }

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  async function handleSubmitMessage(rawMessage, options = {}) {
    if (loading) {
      return;
    }

    const message = String(rawMessage || "").trim();
    if (!message) {
      return;
    }

    setError("");
    appendChatMessage("user", message);
    setSpeakingScore(() => {
      const result = analyzeSpeakingText(message);
      return { value: result.score, feedback: result.feedback };
    });
    registerPracticeSession();

    if (!options.fromVoice) {
      setMessageInput("");
    }

    setLoading(true);
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 25000);

    try {
      const response = await fetch(`${apiBaseUrl}/ai`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        signal: controller.signal,
        body: JSON.stringify({
          message,
          mode,
          sessionId,
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.error || "AI request failed.");
      }

      const reply = String(payload.reply || "").trim();
      if (!reply) {
        throw new Error("AI returned an empty response.");
      }

      appendChatMessage("assistant", reply);
      setStats((current) => ({ ...current, aiReplies: current.aiReplies + 1 }));
      if (voiceEnabled) {
        speakText(reply);
      }
    } catch (requestError) {
      if (requestError.name === "AbortError") {
        setError("The AI request timed out. Please check your connection and retry.");
        return;
      }
      setError(
        requestError.message ||
          "Could not reach the AI trainer right now. Please retry.",
      );
    } finally {
      window.clearTimeout(timeout);
      setLoading(false);
    }
  }

  function toggleDailyTask(taskId) {
    startTransition(() => {
      setDailyStatus((current) => ({ ...current, [taskId]: !current[taskId] }));
    });
  }

  function saveInterviewAnswer() {
    const answer = interviewAnswerInput.trim();
    if (!answer) {
      setError("Write an interview answer before saving.");
      return;
    }

    setError("");
    const entry = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
      question: interviewQuestion,
      answer,
      createdAt: new Date().toISOString(),
    };

    startTransition(() => {
      setInterviewAnswers((current) => [entry, ...current].slice(0, 30));
    });
    setInterviewAnswerInput("");
  }

  function toggleListening() {
    if (!isRecognitionSupported || loading || !recognitionRef.current) {
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      return;
    }

    const isLocalhost =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";

    if (!window.isSecureContext && !isLocalhost) {
      setError("Microphone access requires HTTPS in production.");
      return;
    }

    setError("");
    try {
      recognitionRef.current.start();
    } catch (recognitionError) {
      setError("Microphone is busy. Try again in a second.");
    }
  }

  function handleModeCardClick(nextMode) {
    startTransition(() => setMode(nextMode));
  }

  function submitTypedMessage(event) {
    event.preventDefault();
    handleSubmitMessage(messageInput);
  }

  function toggleWordLearned(wordId) {
    setLearnedWords((current) => ({
      ...current,
      [wordId]: !current[wordId],
    }));
  }

  function savePassagePractice() {
    const seconds = Number(passageTimeInput) || 0;
    const summary = passageSummaryInput.trim();

    if (!seconds && !summary) {
      setError("Add reading time or summary before saving passage practice.");
      return;
    }

    setError("");
    setPassageProgress((current) => ({
      ...current,
      [selectedPassage.id]: {
        completed: true,
        seconds,
        summary,
        practicedAt: new Date().toISOString(),
      },
    }));
    registerPracticeSession();
  }

  function listenToPassage() {
    setError("");
    speakText(selectedPassage.text);
  }

  function sendPassageSummaryToAI() {
    const summary = passageSummaryInput.trim();
    if (!summary) {
      setError("Write a short passage summary before sending to AI.");
      return;
    }

    const prompt = `Please review my summary for the passage "${selectedPassage.title}" and give feedback on clarity and grammar:\n\n${summary}`;
    handleSubmitMessage(prompt);
  }

  function setRandomTopic() {
    const candidates = SPEAKING_TOPICS.filter(
      (topic) => topic.id !== selectedTopicId,
    );
    const choice = candidates[Math.floor(Math.random() * candidates.length)];
    if (choice) {
      setSelectedTopicId(choice.id);
    }
  }

  function toggleTopicTimer() {
    if (topicTimerSeconds === 0) {
      setTopicTimerSeconds(selectedTopic.duration);
      setTopicTimerRunning(true);
      return;
    }

    setTopicTimerRunning((current) => !current);
  }

  function resetTopicTimer() {
    setTopicTimerRunning(false);
    setTopicTimerSeconds(selectedTopic.duration);
  }

  function saveTopicAttempt() {
    const transcript = topicTranscript.trim();
    if (!transcript) {
      setError("Add your topic response before saving an attempt.");
      return;
    }

    setError("");
    const analysis = analyzeSpeakingText(transcript);
    const elapsedSeconds = Math.max(0, selectedTopic.duration - topicTimerSeconds);
    const nextAttempt = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
      topicId: selectedTopic.id,
      topicTitle: selectedTopic.title,
      transcript,
      score: analysis.score,
      feedback: analysis.feedback,
      elapsedSeconds,
      createdAt: new Date().toISOString(),
    };

    setTopicAttempts((current) => [nextAttempt, ...current].slice(0, 25));
    setSpeakingScore({ value: analysis.score, feedback: analysis.feedback });
    registerPracticeSession();
    setTopicTranscript("");
  }

  function sendTopicToAI() {
    const transcript = topicTranscript.trim();
    const prompt = transcript
      ? `I practiced this topic: "${selectedTopic.title}". Here is my answer:\n\n${transcript}\n\nPlease score my response and suggest improvements.`
      : `Help me prepare to speak on this topic: "${selectedTopic.title}". Ask me one follow-up question and share an ideal sample response.`;
    handleSubmitMessage(prompt);
  }

  return (
    <section className={`english-shell ${isMounted ? "is-mounted" : ""}`}>
      <header className="english-hero" style={cardStyle(0)}>
        <p className="eyebrow">Voice AI Speaking Studio</p>
        <h2>Grace App</h2>
        <p>
          Practice professional English speaking through conversation, vocabulary,
          reading fluency, and topic-driven speaking drills.
        </p>
        <div className="english-stat-row">
          <article className="english-stat-card">
            <strong>{stats.practiceSessions}</strong>
            <span>Practice Sessions</span>
          </article>
          <article className="english-stat-card">
            <strong>{dailyPercent}%</strong>
            <span>Daily Completion</span>
          </article>
          <article className="english-stat-card">
            <strong>{stats.activeDays}</strong>
            <span>Active Days</span>
          </article>
        </div>
      </header>

      <div className="english-grid">
        <article className="english-card english-card--wide" style={cardStyle(1)}>
          <div className="english-card__head">
            <div>
              <p className="eyebrow">AI Speaking Partner</p>
              <h3>{modeConfig.label}</h3>
            </div>
            <span className="english-pill">{modeConfig.detail}</span>
          </div>

          <div className="english-toolbar">
            <label className="field english-field">
              <span>Training mode</span>
              <select value={mode} onChange={(event) => setMode(event.target.value)}>
                <option value="bpo">BPO Mode</option>
                <option value="corporate">Corporate Mode</option>
                <option value="sales">Sales Mode</option>
                <option value="interview">Interview Mode</option>
              </select>
            </label>

            <button
              className={`button english-voice-btn ${
                isListening ? "button--danger is-listening" : "button--ghost"
              }`}
              type="button"
              onClick={toggleListening}
              disabled={!isRecognitionSupported || loading}
            >
              {!isRecognitionSupported
                ? "Voice Unsupported"
                : isListening
                  ? "Stop Listening"
                  : "Start Speaking"}
            </button>

            <button
              className={`button ${voiceEnabled ? "button--primary" : "button--ghost"}`}
              type="button"
              onClick={() => {
                setVoiceEnabled((current) => {
                  if (current && window.speechSynthesis) {
                    window.speechSynthesis.cancel();
                  }
                  return !current;
                });
              }}
            >
              {voiceEnabled ? "Voice On" : "Voice Off"}
            </button>
          </div>

          <form className="english-message-form" onSubmit={submitTypedMessage}>
            <textarea
              rows={3}
              value={messageInput}
              onChange={(event) => setMessageInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  handleSubmitMessage(messageInput);
                }
              }}
              placeholder="Type your message or use the microphone to start speaking..."
            />
            <button className="button button--primary" type="submit" disabled={loading}>
              {loading ? "Sending..." : "Send to AI"}
            </button>
          </form>

          <p className="subtle-text">
            Tip: Microphone access requires HTTPS in deployed environments.
          </p>

          {loading ? (
            <div className="inline-alert">
              <strong>AI coach is thinking...</strong>
            </div>
          ) : null}

          {error ? (
            <div className="inline-alert inline-alert--danger" role="alert">
              <strong>Request error</strong>
              <p>{error}</p>
            </div>
          ) : null}

          <div className="english-chat-log" ref={chatLogRef}>
            {chatHistory.map((message) => (
              <div className="english-message" key={message.id}>
                <p className="english-message__meta">
                  {message.role === "user" ? "You" : "AI Coach"} -{" "}
                  {formatDate(message.createdAt)}
                </p>
                <div
                  className={`english-message__bubble ${
                    message.role === "user"
                      ? "english-message__bubble--user"
                      : "english-message__bubble--assistant"
                  }`}
                >
                  {message.text}
                </div>
              </div>
            ))}
          </div>

          <div className="english-score-box">
            <h3>Speaking Score</h3>
            <strong>
              {speakingScore.value === null ? "- / 10" : `${speakingScore.value} / 10`}
            </strong>
            <p>{speakingScore.feedback}</p>
          </div>
        </article>

        <article className="english-card english-card--half" style={cardStyle(2)}>
          <div className="english-card__head">
            <div>
              <p className="eyebrow">Daily Practice</p>
              <h3>Daily Training System</h3>
            </div>
          </div>

          <div className="progress-track" aria-hidden="true">
            <span style={{ width: `${dailyPercent}%` }} />
          </div>
          <p className="subtle-text">
            {completedDaily} of {DAILY_PROMPTS.length} complete
          </p>

          <div className="english-task-list">
            {DAILY_PROMPTS.map((task) => (
              <article
                className={`english-task ${dailyStatus[task.id] ? "is-complete" : ""}`}
                key={task.id}
              >
                <strong>{task.title}</strong>
                <p>{task.prompt}</p>
                <button
                  className="button button--ghost button--compact"
                  type="button"
                  onClick={() => toggleDailyTask(task.id)}
                >
                  {dailyStatus[task.id] ? "Completed (Undo)" : "Mark Complete"}
                </button>
              </article>
            ))}
          </div>
        </article>

        <article className="english-card english-card--half" style={cardStyle(3)}>
          <div className="english-card__head">
            <div>
              <p className="eyebrow">Vocabulary Lab</p>
              <h3>Common Words with Meanings</h3>
            </div>
          </div>

          <label className="field english-field">
            <span>Search words</span>
            <input
              className="english-search-input"
              type="text"
              value={wordQuery}
              onChange={(event) => setWordQuery(event.target.value)}
              placeholder="Search by word, meaning, or example..."
            />
          </label>

          <p className="subtle-text">
            Learned {wordsLearnedCount} of {COMMON_WORDS.length} words
          </p>

          <div className="english-vocab-list">
            {filteredWords.length ? (
              filteredWords.map((item) => (
                <article
                  className={`english-vocab-item ${
                    learnedWords[item.id] ? "is-learned" : ""
                  }`}
                  key={item.id}
                >
                  <div className="english-vocab-head">
                    <strong>{item.word}</strong>
                    <span>{item.type}</span>
                  </div>
                  <p>{item.meaning}</p>
                  <small>Example: {item.example}</small>
                  <button
                    className="button button--ghost button--compact"
                    type="button"
                    onClick={() => toggleWordLearned(item.id)}
                  >
                    {learnedWords[item.id] ? "Learned (Undo)" : "Mark Learned"}
                  </button>
                </article>
              ))
            ) : (
              <p className="subtle-text">No words match your search.</p>
            )}
          </div>
        </article>

        <article className="english-card english-card--half" style={cardStyle(4)}>
          <div className="english-card__head">
            <div>
              <p className="eyebrow">Passage Reading</p>
              <h3>Reading Fluency Practice</h3>
            </div>
          </div>

          <label className="field english-field">
            <span>Select passage</span>
            <select
              value={selectedPassageId}
              onChange={(event) => setSelectedPassageId(event.target.value)}
            >
              {PASSAGE_LIBRARY.map((passage) => (
                <option key={passage.id} value={passage.id}>
                  {passage.title} ({passage.level})
                </option>
              ))}
            </select>
          </label>

          <div className="english-passage-body">
            <p>{selectedPassage.text}</p>
          </div>

          <div className="english-inline-grid">
            <div className="mini-card">
              <span>Words</span>
              <strong>{selectedPassageWords}</strong>
            </div>
            <div className="mini-card">
              <span>Estimated WPM</span>
              <strong>{selectedPassageWpm || "--"}</strong>
            </div>
          </div>

          <label className="field english-field">
            <span>Reading time (seconds)</span>
            <input
              type="number"
              min="0"
              step="1"
              value={passageTimeInput}
              onChange={(event) => setPassageTimeInput(event.target.value)}
              placeholder="Example: 95"
            />
          </label>

          <label className="field english-field">
            <span>Passage summary (optional)</span>
            <textarea
              rows={3}
              value={passageSummaryInput}
              onChange={(event) => setPassageSummaryInput(event.target.value)}
              placeholder="Summarize the passage in your own words..."
            />
          </label>

          <div className="english-actions-row">
            <button className="button button--ghost" type="button" onClick={listenToPassage}>
              Listen Passage
            </button>
            <button className="button button--ghost" type="button" onClick={sendPassageSummaryToAI}>
              Get AI Summary Feedback
            </button>
            <button className="button button--primary" type="button" onClick={savePassagePractice}>
              Save Reading Practice
            </button>
          </div>

          <p className="subtle-text">
            Passages completed: {passagesCompleted} of {PASSAGE_LIBRARY.length}
          </p>
        </article>

        <article className="english-card english-card--half" style={cardStyle(5)}>
          <div className="english-card__head">
            <div>
              <p className="eyebrow">Topic Speaking</p>
              <h3>Timed Speaking Studio</h3>
            </div>
          </div>

          <label className="field english-field">
            <span>Choose topic</span>
            <select
              value={selectedTopicId}
              onChange={(event) => setSelectedTopicId(event.target.value)}
            >
              {SPEAKING_TOPICS.map((topic) => (
                <option key={topic.id} value={topic.id}>
                  {topic.title}
                </option>
              ))}
            </select>
          </label>

          <div className="english-topic-box">
            <strong>{selectedTopic.title}</strong>
            <ul>
              {selectedTopic.prompts.map((prompt) => (
                <li key={prompt}>{prompt}</li>
              ))}
            </ul>
          </div>

          <div className="english-inline-grid">
            <div className="mini-card">
              <span>Timer</span>
              <strong>{formatTimer(topicTimerSeconds)}</strong>
            </div>
            <div className="mini-card">
              <span>Status</span>
              <strong>{topicTimerRunning ? "Running" : "Paused"}</strong>
            </div>
          </div>

          <div className="english-actions-row">
            <button className="button button--ghost" type="button" onClick={toggleTopicTimer}>
              {topicTimerRunning ? "Pause Timer" : "Start Timer"}
            </button>
            <button className="button button--ghost" type="button" onClick={resetTopicTimer}>
              Reset Timer
            </button>
            <button className="button button--ghost" type="button" onClick={setRandomTopic}>
              Random Topic
            </button>
          </div>

          <label className="field english-field">
            <span>Your spoken transcript or notes</span>
            <textarea
              rows={4}
              value={topicTranscript}
              onChange={(event) => setTopicTranscript(event.target.value)}
              placeholder="Write what you said while practicing this topic..."
            />
          </label>

          <div className="english-actions-row">
            <button className="button button--ghost" type="button" onClick={sendTopicToAI}>
              Ask AI for Topic Feedback
            </button>
            <button className="button button--primary" type="button" onClick={saveTopicAttempt}>
              Save Topic Attempt
            </button>
          </div>

          <div className="english-attempt-list">
            {topicAttempts.length ? (
              topicAttempts.slice(0, 4).map((attempt) => (
                <article className="english-attempt-item" key={attempt.id}>
                  <strong>{attempt.topicTitle}</strong>
                  <small>{formatDate(attempt.createdAt)}</small>
                  <p>Score: {attempt.score}/10</p>
                  <p>{attempt.feedback}</p>
                </article>
              ))
            ) : (
              <p className="subtle-text">No topic attempts saved yet.</p>
            )}
          </div>
        </article>

        <article className="english-card" style={cardStyle(6)}>
          <div className="english-card__head">
            <div>
              <p className="eyebrow">BPO Training</p>
              <h3>Customer Support Language</h3>
            </div>
          </div>
          <p className="subtle-text">
            Practice empathy, reassurance, and structured problem resolution.
          </p>
          <button
            className="button button--ghost"
            type="button"
            onClick={() => handleModeCardClick("bpo")}
          >
            Practice in BPO Mode
          </button>
        </article>

        <article className="english-card" style={cardStyle(7)}>
          <div className="english-card__head">
            <div>
              <p className="eyebrow">Corporate Training</p>
              <h3>Office Communication</h3>
            </div>
          </div>
          <p className="subtle-text">
            Communicate updates, risks, and decisions in a concise professional tone.
          </p>
          <button
            className="button button--ghost"
            type="button"
            onClick={() => handleModeCardClick("corporate")}
          >
            Practice in Corporate Mode
          </button>
        </article>

        <article className="english-card" style={cardStyle(8)}>
          <div className="english-card__head">
            <div>
              <p className="eyebrow">Sales Training</p>
              <h3>Persuasive Communication</h3>
            </div>
          </div>
          <p className="subtle-text">
            Build confidence in value framing, objection handling, and closing language.
          </p>
          <button
            className="button button--ghost"
            type="button"
            onClick={() => handleModeCardClick("sales")}
          >
            Practice in Sales Mode
          </button>
        </article>

        <article className="english-card english-card--half" style={cardStyle(9)}>
          <div className="english-card__head">
            <div>
              <p className="eyebrow">Interview Practice</p>
              <h3>Interview Module</h3>
            </div>
          </div>

          <label className="field english-field">
            <span>Interview question</span>
            <select
              value={interviewQuestion}
              onChange={(event) => setInterviewQuestion(event.target.value)}
            >
              {INTERVIEW_QUESTIONS.map((question) => (
                <option key={question} value={question}>
                  {question}
                </option>
              ))}
            </select>
          </label>

          <label className="field english-field">
            <span>Your answer</span>
            <textarea
              rows={4}
              value={interviewAnswerInput}
              onChange={(event) => setInterviewAnswerInput(event.target.value)}
              placeholder="Write your answer and save it for revision..."
            />
          </label>

          <button className="button button--primary" type="button" onClick={saveInterviewAnswer}>
            Save Answer
          </button>

          <div className="english-answer-list">
            {interviewAnswers.length ? (
              interviewAnswers.map((entry) => (
                <article className="english-answer-item" key={entry.id}>
                  <strong>{entry.question}</strong>
                  <small>{formatDate(entry.createdAt)}</small>
                  <p>{entry.answer}</p>
                </article>
              ))
            ) : (
              <p className="subtle-text">No saved interview answers yet.</p>
            )}
          </div>
        </article>

        <article className="english-card english-card--half" style={cardStyle(10)}>
          <div className="english-card__head">
            <div>
              <p className="eyebrow">Expression Toolkit</p>
              <h3>Useful Speaking Phrases</h3>
            </div>
          </div>

          <div className="english-expression-list">
            {EXPRESSION_TOOLKIT.map((group) => (
              <article key={group.label} className="english-expression-group">
                <strong>{group.label}</strong>
                <ul>
                  {group.phrases.map((phrase) => (
                    <li key={phrase}>
                      <button
                        type="button"
                        className="english-inline-action"
                        onClick={() => setMessageInput(phrase)}
                      >
                        {phrase}
                      </button>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </article>

        <article className="english-card english-card--half" style={cardStyle(11)}>
          <div className="english-card__head">
            <div>
              <p className="eyebrow">Progress Tracker</p>
              <h3>Training Progress</h3>
            </div>
          </div>

          <div className="english-progress-grid">
            <div className="mini-card">
              <span>Daily progress</span>
              <strong>{dailyPercent}%</strong>
            </div>
            <div className="mini-card">
              <span>Words learned</span>
              <strong>{wordsLearnedCount}</strong>
            </div>
            <div className="mini-card">
              <span>Passages done</span>
              <strong>{passagesCompleted}</strong>
            </div>
            <div className="mini-card">
              <span>Topic attempts</span>
              <strong>{topicAttempts.length}</strong>
            </div>
            <div className="mini-card">
              <span>Practice sessions</span>
              <strong>{stats.practiceSessions}</strong>
            </div>
            <div className="mini-card">
              <span>AI replies</span>
              <strong>{stats.aiReplies}</strong>
            </div>
          </div>
          <p className="subtle-text">Current mode: {modeConfig.label}</p>
        </article>
      </div>
    </section>
  );
}
