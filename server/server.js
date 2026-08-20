const express = require("express");

const cors = require("cors");

const dotenv = require("dotenv");

const {
    GoogleGenAI
} = require("@google/genai");


const {

    cosineSimilarity,

    loadVectorStore

} = require("./rag");


dotenv.config();


const app =
    express();


const PORT =
    process.env.PORT || 3000;


const ai =
    new GoogleGenAI({

        apiKey:
            process.env.GEMINI_API_KEY

    });


// ========================================
// Middleware
// ========================================

app.use(cors());

app.use(express.json());


// ========================================
// Check API key
// ========================================

if (!process.env.GEMINI_API_KEY) {

    console.error(
        "❌ GEMINI_API_KEY is missing."
    );

    process.exit(1);

}


// ========================================
// Test route
// ========================================

app.get("/", (req, res) => {

    res.send(
        "🚪 DOOR HR RAG AI Backend is running!"
    );

});


// ========================================
// CHAT ROUTE
// ========================================

app.post("/chat", async (req, res) => {

    try {

        const userMessage =
            req.body.message;


        if (
            !userMessage ||
            userMessage.trim() === ""
        ) {

            return res.status(400).json({

                error:
                    "Message is required"

            });

        }


        // ====================================
        // Load business knowledge
        // ====================================

        const vectorStore =
            loadVectorStore();


        if (vectorStore.length === 0) {

            return res.status(500).json({

                error:
                    "Knowledge base is empty."

            });

        }


        // ====================================
        // Create embedding for question
        // ====================================

        const queryEmbeddingResult =
            await ai.models.embedContent({

                model:
                    "gemini-embedding-2",

                contents:
                    userMessage

            });


        const queryEmbedding =
            queryEmbeddingResult
                .embeddings[0]
                .values;


        // ====================================
        // Find similar business information
        // ====================================

        const results =
            vectorStore.map(item => {

                return {

                    ...item,

                    score:
                        cosineSimilarity(
                            queryEmbedding,
                            item.embedding
                        )

                };

            });


        // Sort highest similarity first

        results.sort(
            (a, b) =>
                b.score - a.score
        );


        // Take top 3

        const topResults =
            results.slice(0, 3);


        // ====================================
        // Minimum relevance
        // ====================================

        const MIN_SCORE = 0.35;


        if (
            topResults.length === 0 ||
            topResults[0].score < MIN_SCORE
        ) {

            return res.json({

                success: true,

                reply:
                    "I couldn't find this information in the DOOR HR knowledge base. Please contact HR for accurate information."

            });

        }


        // ====================================
        // Build context
        // ====================================

        const context =
            topResults
                .map(item => {

                    return `
SOURCE: ${item.filename}

${item.text}

RELEVANCE:
${item.score.toFixed(3)}
`;

                })
                .join("\n\n");


        // ====================================
        // RAG prompt
        // ====================================

        const prompt = `

You are DOOR AI.

DOOR means "Door Open to All".

You are the official AI assistant
for the DOOR HR business application.


STRICT KNOWLEDGE RULE:

You MUST answer using ONLY the
BUSINESS CONTEXT provided below.

Do not use your general knowledge
for business-specific answers.

Do not invent:

- Company policies
- Salary information
- Leave limits
- Employee information
- Recruitment rules
- Attendance rules
- Payroll information
- Company procedures


If the answer cannot be found in
the BUSINESS CONTEXT, respond exactly:

"I couldn't find this information in the DOOR HR knowledge base. Please contact HR."


BUSINESS CONTEXT:

${context}


USER QUESTION:

${userMessage}


Answer clearly and professionally.
`;


        // ====================================
        // Generate answer
        // ====================================

        const response =
            await ai.models.generateContent({

                model:
                    "gemini-3.6-flash",

                contents:
                    prompt

            });


        const reply =
            response.text;


        // ====================================
        // Send answer
        // ====================================

        res.json({

            success: true,

            reply: reply,

            sources:
                topResults.map(
                    item => item.filename
                )

        });


    }

    catch (error) {

        console.error(
            "❌ RAG ERROR:"
        );

        console.error(error);


        res.status(500).json({

            success: false,

            error:
                "RAG request failed",

            reply:
                "Sorry, I couldn't process your request right now."

        });

    }

});


// ========================================
// START SERVER
// ========================================

app.listen(
    PORT,
    () => {

        console.log("");
        console.log(
            "===================================="
        );

        console.log(
            "🚪 DOOR HR RAG AI"
        );

        console.log(
            "===================================="
        );

        console.log(
            `Server: http://localhost:${PORT}`
        );

        console.log(
            "Knowledge source: DOOR HR documents"
        );

        console.log(
            "Internet search: DISABLED"
        );

        console.log(
            "===================================="
        );

    }
);