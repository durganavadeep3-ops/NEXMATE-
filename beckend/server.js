import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const website = path.join(__dirname, "..", "frontend");

app.use(express.static(website));

app.get("/", (req, res) => {
    res.sendFile(path.join(website, "index.html"));
});

app.get("/ai.html", (req, res) => {
    res.sendFile(path.join(website, "ai.html"));
});

app.get("/ai", (req, res) => {
    res.redirect("/ai.html");
});

app.post("/api/chat", async (req, res) => {
    try {
        const apiKey = process.env.GEMINI_API_KEY;
        const messages = req.body.messages;

        if (!apiKey) {
            return res.status(503).json({
                error: "AI is not configured."
            });
        }

        if (!Array.isArray(messages) || messages.length === 0) {
            return res.status(400).json({
                error: "Invalid messages."
            });
        }

        const contents = messages.slice(-12).map(m => {
            if (
                !m ||
                !["user", "model"].includes(m.role) ||
                typeof m.text !== "string" ||
                m.text.length > 4000
            ) {
                throw new Error("Invalid message.");
            }

            return {
                role: m.role,
                parts: [{ text: m.text }]
            };
        });

        const ai = new GoogleGenAI({ apiKey });

        const result = await ai.models.generateContent({
            model: "gemini-3.8-flash",
            contents,
            config: {
                systemInstruction:
                    "You are NEX AI, a helpful and friendly AI assistant."
            }
        });

        res.json({
            answer: result.text || "No response received."
        });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            error: "NEX AI encountered an error."
        });
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
    console.log("NEXMATE SERVER RUNNING!");
});
