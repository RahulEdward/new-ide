import React, { useState, useEffect } from 'react';
import './KnowledgeBaseManager.css';

export interface Document {
  id: string;
  title: string;
  content: string;
  type: string;
  created: Date;
  modified: Date;
  tags: string[];
  category: string;
}

export interface KnowledgeBaseManagerProps {
  onDocumentSelect?: (document: Document) => void;
  onDocumentUpload?: (file: File) => Promise<void>;
}

export const KnowledgeBaseManager: React.FC<KnowledgeBaseManagerProps> = ({
  onDocumentSelect,
  onDocumentUpload,
}) => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    // Load documents from backend
    try {
      // Placeholder - replace with actual API call
      const mockDocs: Document[] = [
        {
          id: '1',
          title: 'Getting Started Guide',
          content: 'This is a guide...',
          type: 'markdown',
          created: new Date(),
          modified: new Date(),
          tags: ['guide', 'tutorial'],
          category: 'Documentation',
        },
      ];
      setDocuments(mockDocs);
    } catch (error) {
      console.error('Failed to load documents:', error);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);

    try {
      for (const file of Array.from(files)) {
        if (onDocumentUpload) {
          await onDocumentUpload(file);
        }
      }
      await loadDocuments();
    } catch (error) {
      console.error('Upload failed:', error);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDocumentClick = (document: Document) => {
    setSelectedDocument(document);
    onDocumentSelect?.(document);
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };

  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         doc.content.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = filterCategory === 'all' || doc.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="knowledge-base-manager">
      {/* Header */}
      <div className="kb-header">
        <h2>📚 Knowledge Base</h2>
        <div className="kb-actions">
          <label className="upload-btn">
            {isUploading ? '⏳ Uploading...' : '📤 Upload'}
            <input
              type="file"
              multiple
              onChange={handleFileUpload}
              accept=".pdf,.doc,.docx,.txt,.md,.js,.ts,.py"
              style={{ display: 'none' }}
            />
          </label>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="kb-toolbar">
        <input
          type="text"
          className="search-input"
          placeholder="🔍 Search documents..."
          value={searchQuery}
          onChange={(e) => handleSearch(e.target.value)}
        />
        <select
          className="category-filter"
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
        >
          <option value="all">All Categories</option>
          <option value="Documentation">Documentation</option>
          <option value="Code">Code</option>
          <option value="Tutorial">Tutorial</option>
          <option value="Reference">Reference</option>
        </select>
      </div>

      {/* Document List */}
      <div className="kb-content">
        <div className="document-list">
          {filteredDocuments.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <p>No documents found</p>
              <p className="empty-hint">Upload documents to get started</p>
            </div>
          ) : (
            filteredDocuments.map(doc => (
              <div
                key={doc.id}
                className={`document-card ${selectedDocument?.id === doc.id ? 'selected' : ''}`}
                onClick={() => handleDocumentClick(doc)}
              >
                <div className="doc-icon">
                  {doc.type === 'pdf' ? '📄' :
                   doc.type === 'code' ? '💻' :
                   doc.type === 'markdown' ? '📝' : '📃'}
                </div>
                <div className="doc-info">
                  <h3 className="doc-title">{doc.title}</h3>
                  <p className="doc-preview">{doc.content.substring(0, 100)}...</p>
                  <div className="doc-meta">
                    <span className="doc-category">{doc.category}</span>
                    <span className="doc-date">
                      {new Date(doc.modified).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="doc-tags">
                    {doc.tags.map(tag => (
                      <span key={tag} className="tag">{tag}</span>
                    ))}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Document Viewer */}
        {selectedDocument && (
          <div className="document-viewer">
            <div className="viewer-header">
              <h2>{selectedDocument.title}</h2>
              <div className="viewer-actions">
                <button className="btn-icon" title="Edit">✏️</button>
                <button className="btn-icon" title="Share">🔗</button>
                <button className="btn-icon" title="Delete">🗑️</button>
              </div>
            </div>
            <div className="viewer-content">
              <pre>{selectedDocument.content}</pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default KnowledgeBaseManager;
