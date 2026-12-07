import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Website files are in the main NEXMATE folder
const website = path.join(__dirname, "..");

// Parse JSON requests
app.use(express.json({ limit: "20kb" }));

// Serve website files
app.use(express.static(website));

// Homepage
app.get("/", (req, res) => {
res.sendFile(path.join(website, "index.html"));
});

// AI page
app.get("/ai.html", (req, res) => {
res.sendFile(path.join(website, "ai.html"));
});

// AI shortcut
app.get("/ai", (req, res) => {
res.redirect("/ai.html");
});

// AI CHAT API
app.post("/api/chat", async (req, res) => {
try {
const apiKey = process.env.GEMINI_API_KEY;
const messages = req.body?.messages;

    if (!apiKey) {
        return res.status(503).json({
            error: "AI is not configured."
        });
    }

    if (
        !Array.isArray(messages) ||
        messages.length === 0 ||
        messages.length > 12
    ) {
        return res.status(400).json({
            error: "Invalid messages."
        });
    }

    const contents = messages.map(message => {

        if (
            !message ||
            !["user", "model"].includes(message.role) ||
            typeof message.text !== "string" ||
            message.text.trim().length === 0 ||
            message.text.length > 4000
        ) {
            throw new Error("Invalid message format.");
        }

        return {
            role: message.role,
            parts: [{ text: message.text }]
        };

    });

    const ai = new GoogleGenAI({
        apiKey: apiKey
    });

    const result = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: contents,
        config: {
            systemInstruction:
                "You are NEX AI, a helpful, friendly and knowledgeable AI assistant. Give clear and useful answers."
        }
    });

    res.json({
        answer: result.text || "No response received."
    });

} catch (error) {

    console.error("NEXMATE ERROR:", error);

    res.status(500).json({
        error: "NEX AI encountered an error. Please try again."
    });

}

});

// Start server
const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
console.log("NEXMATE SERVER RUNNING ON PORT " + PORT);
});
