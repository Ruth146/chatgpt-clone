import db from "../../../db/db.config.js";
import { GoogleGenAI } from "@google/genai";

const GEMINI_MODEL = process.env.GEMINI_MODEL;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

const geminiClient = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

export async function getRecentConversationRows(limit = 5) {
  const normalizedLimit = Number.parseInt(limit, 10);
  const safeLimit =
    Number.isNaN(normalizedLimit) || normalizedLimit <= 0 ? 5 : normalizedLimit;

  const [rows] = await db.execute(
    `SELECT id, role, content, created_at
     FROM conversations
     ORDER BY id DESC
     LIMIT ${safeLimit}`,
  );
  return rows.reverse();
}

async function generateAssistantAnswer(recentHistory, question) {
  let formattedHistory = recentHistory.map((row) => ({
    role: row.role === "assistant" ? "model" : "user",
    parts: [{ text: row.content }],
  }));

  // Gemini requires history to start with a "user" message
  while (formattedHistory.length && formattedHistory[0].role !== "user") {
    formattedHistory.shift();
  }

  const chat = geminiClient.chats.create({
    model: GEMINI_MODEL,
    config: {
      maxOutputTokens: 1000,
    },
    history: formattedHistory,
  });

  const result = await chat.sendMessage({ message: question });

  return {
    text: result.text,
    totalTokens: result.usageMetadata?.totalTokenCount ?? 0,
  };
}

async function getMessageById(messageId) {
  const [rows] = await db.execute(
    `SELECT id, role, content, token_count, created_at
     FROM conversations
     WHERE id = ?
     LIMIT 1`,
    [messageId],
  );

  if (!rows[0]) {
    return null;
  }

  return {
    id: rows[0].id,
    role: rows[0].role,
    content: rows[0].content,
    tokenCount: Number(rows[0].token_count || 0),
    createdAt: rows[0].created_at,
  };
}

export async function createConversationService(question) {
  if (typeof question !== "string" || !question.trim()) {
    const error = new Error("Question is Required");
    error.status = 400;
    throw error;
  }

  const recentHistory = await getRecentConversationRows(5);

  const [result] = await db.execute(
    "INSERT INTO conversations (role, content) VALUES (?, ?)",
    ["user", question],
  );

  const { text, totalTokens } = await generateAssistantAnswer(
    recentHistory,
    question,
  );

  const [createAssistantMessageResult] = await db.execute(
    "INSERT INTO conversations (role, content, token_count) VALUES (?, ?, ?)",
    ["assistant", text, totalTokens],
  );

  const userConversation = await getMessageById(result.insertId);
  const assistantConversation = await getMessageById(
    createAssistantMessageResult.insertId,
  );

  return { userConversation, assistantConversation };
}