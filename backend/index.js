import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import multer from "multer";
import fs from "fs";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createRequire } from "module";
import { GoogleGenAI } from "@google/genai";
import { chunkDocument, retrieveTopChunks } from "./retriever.js";

const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse");

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({ storage: multer.memoryStorage() });
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const JWT_SECRET = process.env.JWT_SECRET || "clauseiq_super_secret_key_2026";
const USERS_FILE = "./users.json";

// Helper: Load & Save Users persistently to JSON
function readUsers() {
  if (!fs.existsSync(USERS_FILE)) return [];
  return JSON.parse(fs.readFileSync(USERS_FILE, "utf-8"));
}

function writeUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

// Middleware: Verify JWT Bearer Token
function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  if (!token)
    return res.status(401).json({ error: "Access denied. Please log in." });

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err)
      return res
        .status(403)
        .json({ error: "Session expired. Please log in again." });
    req.user = decoded;
    next();
  });
}

// --- AUTHENTICATION ROUTES ---

// 1. Real Sign Up (Hashes password with bcrypt & returns signed JWT)
app.post("/api/auth/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email?.trim() || !password || password.length < 6) {
      return res
        .status(400)
        .json({
          error: "Name, valid email, and password (min 6 chars) are required.",
        });
    }

    const users = readUsers();
    const normalizedEmail = email.trim().toLowerCase();
    if (users.some((u) => u.email === normalizedEmail)) {
      return res
        .status(409)
        .json({ error: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const newUser = {
      id: Date.now().toString(),
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
    };
    users.push(newUser);
    writeUsers(users);

    const token = jwt.sign(
      { id: newUser.id, name: newUser.name, email: newUser.email },
      JWT_SECRET,
      { expiresIn: "7d" },
    );
    res
      .status(201)
      .json({
        token,
        user: { id: newUser.id, name: newUser.name, email: newUser.email },
      });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Registration failed." });
  }
});

// 2. Real Login (Verifies bcrypt password hash & issues JWT)
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email?.trim() || !password) {
      return res
        .status(400)
        .json({ error: "Email and password are required." });
    }

    const users = readUsers();
    const user = users.find((u) => u.email === email.trim().toLowerCase());
    if (!user)
      return res.status(401).json({ error: "Invalid email or password." });

    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword)
      return res.status(401).json({ error: "Invalid email or password." });

    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email },
      JWT_SECRET,
      { expiresIn: "7d" },
    );
    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Login failed." });
  }
});

// 3. Recruiter One-Click Demo Login (Issues real signed JWT)
app.post("/api/auth/demo", (req, res) => {
  const demoUser = {
    id: "demo_user",
    name: "Recruiter Demo",
    email: "demo@clauseiq.ai",
  };
  const token = jwt.sign(demoUser, JWT_SECRET, { expiresIn: "24h" });
  res.json({ token, user: demoUser });
});

// --- PROTECTED DOCUMENT RAG ROUTES ---

// Per-user document store keyed by user.id
const userDocs = new Map();

app.post(
  "/api/upload",
  authenticateToken,
  upload.single("pdf"),
  async (req, res) => {
    try {
      if (!req.file)
        return res.status(400).json({ error: "Please upload a PDF file." });

      const parsed = await pdfParse(req.file.buffer);
      const chunks = chunkDocument(parsed.text);
      if (!chunks.length) {
        return res
          .status(400)
          .json({ error: "Could not extract readable text from this PDF." });
      }

      const docRecord = {
        fileName: req.file.originalname,
        totalPages: parsed.numpages || 1,
        chunks,
      };
      userDocs.set(req.user.id, docRecord);

      res.json({
        fileName: docRecord.fileName,
        totalPages: docRecord.totalPages,
        totalChunks: chunks.length,
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to parse PDF document." });
    }
  },
);

app.post("/api/ask", authenticateToken, async (req, res) => {
  try {
    const { question } = req.body;
    const docStore = userDocs.get(req.user.id);
    if (!question?.trim())
      return res.status(400).json({ error: "Question is required." });
    if (!docStore?.chunks?.length)
      return res.status(400).json({ error: "Upload a PDF document first." });

    const startTime = performance.now();
    const topChunks = retrieveTopChunks(docStore.chunks, question, 4);
    const retrievalMs = Number((performance.now() - startTime).toFixed(2));

    if (!topChunks.length) {
      return res.json({
        answer:
          "I could not find any relevant clauses or facts in the uploaded document to answer that question.",
        citations: [],
        metrics: {
          retrievalMs,
          chunksSearched: docStore.chunks.length,
          chunksUsed: 0,
        },
      });
    }

    const contextBlock = topChunks
      .map((c) => `[Chunk #${c.id}] (Relevance Score: ${c.score}):\n${c.text}`)
      .join("\n\n");

    const prompt = `You are ClauseIQ, a strict, zero-hallucination document analysis assistant.
Answer the user's question using ONLY the verified document excerpts provided below.

STRICT RULES:
1. Every factual claim MUST end with an inline citation matching the excerpt ID, like [Chunk #2].
2. Do NOT use outside knowledge, assumptions, or extrapolate beyond the text.
3. If the excerpts do not contain enough information to answer the question, respond ONLY with: "The uploaded document does not contain sufficient information to answer this question."

VERIFIED EXCERPTS:
${contextBlock}

USER QUESTION:
${question}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    res.json({
      answer: response.text,
      citations: topChunks,
      metrics: {
        retrievalMs,
        chunksSearched: docStore.chunks.length,
        chunksUsed: topChunks.length,
      },
    });
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({
        error:
          "AI generation failed. Check your GEMINI_API_KEY in backend/.env.",
      });
  }
});

const PORT = process.env.PORT || 5002;
app.listen(PORT, () =>
  console.log(`ClauseIQ Backend running on http://localhost:${PORT}`),
);
