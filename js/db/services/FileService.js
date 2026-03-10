export class FileService {
    /**
     * Extrai texto de múltiplos arquivos e concatena.
     * @param {Array} files - Lista de objetos de arquivo {file: File, name: string}
     * @returns {Promise<string>} - O texto completo extraído.
     */
    static async extractTextFromFiles(files) {
        let fullText = "";
        for (const item of files) {
            const file = item.file;
            const ext = file.name.split('.').pop().toLowerCase();

            try {
                let text = "";
                if (ext === 'pdf') {
                    text = await this.extractFromPdf(file);
                } else if (ext === 'docx') {
                    text = await this.extractFromDocx(file);
                } else if (ext === 'txt') {
                    text = await this.readAsText(file);
                } else if (['jpg', 'png', 'jpeg'].includes(ext)) {
                    // Por enquanto ignoramos OCR complexo, mas poderíamos usar Tesseract.js no futuro.
                    text = `[Arquivo de imagem: ${file.name} - Conteúdo não extraído via browser local]`;
                }

                fullText += `\n--- ARQUIVO: ${file.name} ---\n${text}\n`;
            } catch (err) {
                console.error(`Erro ao processar ${file.name}:`, err);
                fullText += `\n--- ARQUIVO: ${file.name} (ERRO NA EXTRAÇÃO) ---\n`;
            }
        }
        return fullText;
    }

    static async readAsText(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = reject;
            reader.readAsText(file);
        });
    }

    static async extractFromPdf(file) {
        const arrayBuffer = await file.arrayBuffer();
        const pdfjsLib = window['pdfjs-dist/build/pdf'];
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js';

        const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
        const pdf = await loadingTask.promise;
        let fullText = "";

        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const pageText = textContent.items.map(item => item.str).join(' ');
            fullText += pageText + "\n";
        }

        return fullText;
    }

    static async extractFromDocx(file) {
        const arrayBuffer = await file.arrayBuffer();
        const result = await window.mammoth.extractRawText({ arrayBuffer });
        return result.value;
    }
}
