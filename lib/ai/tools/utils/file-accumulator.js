export class FileAccumulator {
    constructor() {
        this.files = new Map();
    }
    add(metadata) {
        this.files.set(metadata.fileId, metadata);
    }
    addMany(metadataList) {
        for (const metadata of metadataList) {
            this.files.set(metadata.fileId, metadata);
        }
    }
    /** Get all file IDs (for backward compatibility) */
    getAllIds() {
        return Array.from(this.files.keys());
    }
    /** Get all file metadata */
    getAll() {
        return Array.from(this.files.values());
    }
    clear() {
        this.files.clear();
    }
}
