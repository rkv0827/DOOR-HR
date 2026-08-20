const fs = require("fs");
const path = require("path");


// ========================================
// Read business documents
// ========================================

function loadDocuments() {

    const dataFolder =
        path.join(__dirname, "data");

    const files =
        fs.readdirSync(dataFolder);

    const documents = [];

    for (const file of files) {

        if (!file.endsWith(".txt")) {
            continue;
        }

        const filePath =
            path.join(dataFolder, file);

        const content =
            fs.readFileSync(
                filePath,
                "utf8"
            );

        documents.push({
            filename: file,
            content: content
        });

    }

    return documents;
}


// ========================================
// Split documents into chunks
// ========================================

function createChunks(documents) {

    const chunks = [];

    for (const document of documents) {

        const paragraphs =
            document.content
                .split(/\n\s*\n/);

        for (const paragraph of paragraphs) {

            const text =
                paragraph.trim();

            if (text.length < 20) {
                continue;
            }

            chunks.push({
                filename: document.filename,
                text: text
            });

        }

    }

    return chunks;
}


// ========================================
// Cosine similarity
// ========================================

function cosineSimilarity(a, b) {

    let dotProduct = 0;

    let magnitudeA = 0;

    let magnitudeB = 0;


    for (let i = 0; i < a.length; i++) {

        dotProduct +=
            a[i] * b[i];

        magnitudeA +=
            a[i] * a[i];

        magnitudeB +=
            b[i] * b[i];

    }


    if (
        magnitudeA === 0 ||
        magnitudeB === 0
    ) {

        return 0;

    }


    return dotProduct /
        (
            Math.sqrt(magnitudeA) *
            Math.sqrt(magnitudeB)
        );

}


// ========================================
// Save vector store
// ========================================

function saveVectorStore(data) {

    fs.writeFileSync(

        path.join(
            __dirname,
            "vector_store.json"
        ),

        JSON.stringify(
            data,
            null,
            2
        )

    );

}


// ========================================
// Load vector store
// ========================================

function loadVectorStore() {

    const filePath =
        path.join(
            __dirname,
            "vector_store.json"
        );


    if (!fs.existsSync(filePath)) {

        return [];

    }


    return JSON.parse(
        fs.readFileSync(
            filePath,
            "utf8"
        )
    );

}


module.exports = {

    loadDocuments,

    createChunks,

    cosineSimilarity,

    saveVectorStore,

    loadVectorStore

};