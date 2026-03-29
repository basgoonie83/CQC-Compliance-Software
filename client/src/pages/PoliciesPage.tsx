import React, { useEffect, useState, useMemo } from 'react';
import { policyAPI } from '../services/api';
import { Policy } from '../types';
import DocumentViewer from '../components/DocumentViewer';
import FileUploadModal from '../components/FileUploadModal';
import { Folder, FolderOpen } from 'lucide-react';

const PoliciesPage: React.FC = () => {
  const [documents, setDocuments] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedDocument, setSelectedDocument] = useState<Policy | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const response = await policyAPI.getAll({ limit: 1000 });
      setDocuments(response.data.policies);
    } catch (error) {
      console.error('Failed to fetch documents:', error);
    } finally {
      setLoading(false);
    }
  };

  // Derive categories from documents
  const categories = useMemo(() => {
    const cats = new Set<string>();
    documents.forEach(doc => {
      if (doc.category) cats.add(doc.category);
    });
    return Array.from(cats).sort();
  }, [documents]);

  // Filter documents by search term and category
  const filteredDocuments = useMemo(() => {
    return documents.filter(doc => {
      const matchesSearch = !searchTerm ||
        doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        doc.category.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = !selectedCategory || doc.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [documents, searchTerm, selectedCategory]);

  const handleUploadSuccess = () => {
    fetchDocuments();
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    try {
      await policyAPI.delete(id);
      fetchDocuments();
      if (selectedDocument?.id === id) {
        setSelectedDocument(null);
      }
    } catch (error) {
      console.error('Failed to delete document:', error);
      alert('Failed to delete document');
    }
  };

  const handleDownload = async (id: number) => {
    try {
      const response = await policyAPI.download(id);
      const blob = new Blob([response.data], { type: response.headers['content-type'] || 'application/octet-stream' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const contentDisposition = response.headers['content-disposition'];
      let filename = `document-${id}`;
      if (contentDisposition) {
        const match = contentDisposition.match(/filename="?([^"]+)"?/);
        if (match) filename = match[1];
      }
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Failed to download document:', error);
      alert('Failed to download document');
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'draft': return 'Draft';
      case 'active': return 'Active';
      case 'archived': return 'Archived';
      default: return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'draft': return 'bg-yellow-100 text-yellow-800';
      case 'archived': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const detectFileType = (filePath: string | null): 'word' | 'pdf' | 'text' | 'unknown' => {
    if (!filePath) return 'unknown';
    const ext = filePath.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'doc':
      case 'docx':
        return 'word';
      case 'pdf':
        return 'pdf';
      case 'txt':
      case 'rtf':
        return 'text';
      default:
        return 'unknown';
    }
  };

  const getDocumentFileType = (doc: Policy): 'word' | 'pdf' | 'text' | 'unknown' => {
    return detectFileType(doc.file_path);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-600">Loading documents...</div>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-180px)] gap-4">
      {/* Left Sidebar - Explorer */}
      <aside className="w-80 flex-shrink-0 border border-gray-200 rounded-lg overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 bg-gray-50">
          <h2 className="font-semibold text-gray-900 mb-3">Documents</h2>
          <button
            onClick={() => setShowUploadModal(true)}
            className="btn-primary w-full text-sm"
          >
            + Upload Document
          </button>
        </div>

        {/* Search */}
        <div className="p-3 border-b border-gray-200">
          <input
            type="text"
            placeholder="Filter by title or category..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field text-sm"
          />
        </div>

        {/* Category Tree / Document List */}
        <div className="flex-1 overflow-y-auto p-2">
          <ul className="space-y-1">
            <li>
              <button
                onClick={() => setSelectedCategory('')}
                className={`w-full text-left px-3 py-2 rounded text-sm flex items-center gap-2 ${
                  !selectedCategory
                    ? 'bg-blue-50 text-blue-700 font-medium'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                {!selectedCategory ? <FolderOpen size={16} /> : <Folder size={16} />}
                All Documents ({filteredDocuments.length})
              </button>
            </li>
            {categories.map(cat => {
              const catDocs = filteredDocuments.filter(d => d.category === cat);
              if (catDocs.length === 0) return null;
              return (
                <li key={cat}>
                  <button
                    onClick={() => setSelectedCategory(cat)}
                    className={`w-full text-left px-3 py-2 rounded text-sm flex items-center gap-2 ${
                      selectedCategory === cat ? 'bg-blue-50 text-blue-700 font-medium' : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    {selectedCategory === cat ? <FolderOpen size={16} /> : <Folder size={16} />}
                    {cat} ({catDocs.length})
                  </button>
                </li>
              );
            })}
          </ul>

          {filteredDocuments.length === 0 && (
            <div className="p-4 text-center text-sm text-gray-500">
              No documents found
            </div>
          )}
        </div>
      </aside>

      {/* Right Panel - Document Preview */}
      <main className="flex-1 border border-gray-200 rounded-lg overflow-hidden flex flex-col">
        {selectedDocument ? (
          <>
            {/* Document Header */}
            <div className="p-4 border-b border-gray-200 bg-gray-50">
              <div className="flex items-start justify-between">
                <div className="min-w-0">
                  <h1 className="text-xl font-bold text-gray-900 break-words">{selectedDocument.title}</h1>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-sm text-gray-500">
                    <span>Category: <span className="font-medium text-gray-700">{selectedDocument.category}</span></span>
                    <span>•</span>
                    <span>Version: {selectedDocument.version}</span>
                    <span>•</span>
                    <span>
                      Status:{' '}
                      <span className={`inline-flex px-2 py-0.5 text-xs font-semibold rounded-full ${getStatusColor(selectedDocument.status)}`}>
                        {getStatusLabel(selectedDocument.status)}
                      </span>
                    </span>
                    {selectedDocument.file_path && (
                      <>
                        <span>•</span>
                        <span className="text-blue-600 truncate max-w-xs">
                          📄 {selectedDocument.file_path.split('/').pop()}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex gap-2 ml-4 flex-shrink-0">
                  <button
                    onClick={() => handleDownload(selectedDocument.id)}
                    className="btn-primary text-sm whitespace-nowrap"
                  >
                    Download
                  </button>
                  <button
                    onClick={() => handleDelete(selectedDocument.id)}
                    className="bg-red-600 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-red-700 whitespace-nowrap"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>

            {/* Document Content */}
            <div className="flex-1 overflow-y-auto p-6 bg-white">
              {selectedDocument.file_path ? (
                <DocumentViewer
                  policyId={selectedDocument.id}
                  filePath={selectedDocument.file_path}
                  fileName={selectedDocument.file_path.split('/').pop() || ''}
                  fileType={getDocumentFileType(selectedDocument)}
                />
              ) : (
                <div className="flex items-center justify-center h-64 text-gray-500">
                  <div className="text-center">
                    <p>No file attached to this document</p>
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500">
            <div className="text-center">
              <FolderOpen size={64} className="mx-auto mb-4 text-gray-300" />
              <p className="text-lg font-medium">No document selected</p>
              <p className="text-sm mt-1">Select a document from the list to preview it</p>
            </div>
          </div>
        )}
      </main>

      {/* Upload Modal */}
      <FileUploadModal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        onUploadSuccess={handleUploadSuccess}
      />
    </div>
  );
};

export default PoliciesPage;
