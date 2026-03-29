import React, { useState } from 'react';
import { policyAPI } from '../services/api';
import mammoth from 'mammoth';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onUploadSuccess: () => void;
}

const FileUploadModal: React.FC<Props> = ({ isOpen, onClose, onUploadSuccess }) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState<'draft' | 'active' | 'archived'>('draft');
  const [file, setFile] = useState<File | null>(null);
  const [extractedContent, setExtractedContent] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const resetForm = () => {
    setTitle('');
    setCategory('');
    setStatus('draft');
    setFile(null);
    setError(null);
    setSuccess(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0] || null;
    setFile(selectedFile);
    setError(null);
    setExtractedContent('');
    // Auto-fill title from filename if title is empty
    if (selectedFile && !title) {
      const nameWithoutExt = selectedFile.name.replace(/\.[^/.]+$/, '');
      setTitle(nameWithoutExt);
    }

    // If Word document, extract text content for storage in policy.content
    if (selectedFile) {
      const fileName = selectedFile.name.toLowerCase();
      if (fileName.endsWith('.docx') || fileName.endsWith('.doc')) {
        try {
          const arrayBuffer = await selectedFile.arrayBuffer();
          const result = await mammoth.extractRawText({ arrayBuffer });
          setExtractedContent(result.value);
        } catch (err) {
          console.error('Failed to extract text from Word document:', err);
          setError('Could not read Word file content. It will still be uploaded, but text search may not work.');
          setExtractedContent('');
        }
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!title.trim()) {
      setError('Title is required');
      return;
    }
    if (!category.trim()) {
      setError('Category is required');
      return;
    }
    if (!file) {
      setError('Please select a file to upload');
      return;
    }

    setLoading(true);

    try {
      // Step 1: Create policy with content (extracted from file if Word doc, otherwise placeholder)
      const contentToSend = extractedContent.trim() || `Document: ${title}. Please view the attached file for the full content.`;
      const createResponse = await policyAPI.create({
        title: title.trim(),
        content: contentToSend,
        category: category.trim(),
        status,
      });

      const policyId = createResponse.data.policy.id;

      // Step 2: Upload file to the newly created policy
      try {
        await policyAPI.uploadFile(policyId, file);
        setSuccess('Document uploaded successfully!');
        setTimeout(() => {
          resetForm();
          onUploadSuccess();
          onClose();
        }, 1000);
      } catch (uploadErr: any) {
        console.error('File upload failed:', uploadErr);
        const uploadErrorMsg = uploadErr.response?.data?.error || uploadErr.message || 'Unknown error';
        setError(`Policy created but file upload failed: ${uploadErrorMsg}`);
        setLoading(false);
      }
    } catch (err: any) {
      console.error('Failed to create policy:', err);
      const createErrorMsg = err.response?.data?.error || err.message || 'Failed to create policy';
      setError(createErrorMsg);
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center">
      <div className="relative bg-white rounded-lg shadow-xl max-w-2xl w-full m-4">
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h3 className="text-xl font-bold text-gray-900">Upload Document</h3>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 p-1"
            disabled={loading}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {error && (
            <div className="rounded-md bg-red-50 p-3">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          {success && (
            <div className="rounded-md bg-green-50 p-3">
              <p className="text-sm text-green-800">{success}</p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="input-field"
                placeholder="Document title"
                required
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category *
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input-field"
                placeholder="e.g., Health & Safety, HR, Compliance"
                required
                disabled={loading}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'draft' | 'active' | 'archived')}
              className="input-field"
              disabled={loading}
            >
              <option value="draft">Draft</option>
              <option value="active">Active</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              File (Word, PDF, Text) *
            </label>
            <div className="flex items-center gap-4">
              <label className="flex-1 cursor-pointer">
                <span className="sr-only">Choose file</span>
                <input
                  type="file"
                  className="hidden"
                  accept=".doc,.docx,.pdf,.txt,.rtf"
                  onChange={handleFileChange}
                  disabled={loading}
                />
                <div className="flex items-center justify-center px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg hover:border-gray-400 transition-colors bg-gray-50">
                  {file ? (
                    <span className="text-sm text-gray-700 font-medium">{file.name}</span>
                  ) : (
                    <span className="text-sm text-gray-500">Click to select a file</span>
                  )}
                </div>
              </label>
              {file && (
                <button
                  type="button"
                  onClick={() => setFile(null)}
                  className="text-red-600 hover:text-red-700 text-sm"
                  disabled={loading}
                >
                  Remove
                </button>
              )}
            </div>
            <p className="mt-2 text-xs text-gray-500">
              Supported formats: .doc, .docx, .pdf, .txt, .rtf
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={handleClose}
              className="btn-secondary"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={loading}
            >
              {loading ? 'Uploading...' : 'Upload Document'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default FileUploadModal;
