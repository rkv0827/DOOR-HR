require("dotenv").config();

const { GoogleGenAI } = require("@google/genai");

const {
    loadDocuments,
    createChunks,
    saveVectorStore
} = require("./rag");

console.log(
    "API KEY LOADED:",
    process.env.GEMINI_API_KEY ? "YES" : "NO"
);

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

async function createVectorStore() {

    console.log("");
    console.log("================================");
    console.log("🚪 DOOR HR RAG INGESTION");
    console.log("================================");

    const documents = loadDocuments();

    console.log(`Documents found: ${documents.length}`);

    const chunks = createChunks(documents);

    console.log(`Chunks created: ${chunks.length}`);

    const vectorStore = [];

    for (let i = 0; i < chunks.length; i++) {

        const chunk = chunks[i];

        console.log(
            `Embedding ${i + 1}/${chunks.length}: ${chunk.filename}`
        );

        const result = await ai.models.embedContent({
            model: "gemini-embedding-001",
            contents: chunk.text
        });

        const embedding = result.embeddings[0].values;

        vectorStore.push({
            filename: chunk.filename,
            text: chunk.text,
            embedding: embedding
        });
    }

    saveVectorStore(vectorStore);

    console.log("");
    console.log("✅ Vector store created successfully.");
    console.log("File: vector_store.json");
}

createVectorStore().catch(error => {

    console.error("❌ Ingestion failed:");
    console.error(error);

});