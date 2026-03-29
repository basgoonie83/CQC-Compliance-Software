import React, { useEffect, useState, useCallback } from 'react';
import { policyAPI } from '../services/api';
import mammoth from 'mammoth';

interface Props {
  policyId: number;
  filePath: string | null;
  fileName: string;
  fileType: 'word' | 'pdf' | 'text' | 'unknown';
}

const DocumentViewer: React.FC<Props> = ({ policyId, filePath, fileName, fileType }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [htmlContent, setHtmlContent] = useState<string>('');
  const [textContent, setTextContent] = useState<string>('');
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);

  const loadDocument = useCallback(async () => {
    if (!filePath) {
      setError('No file associated with this document');
      return;
    }

    setLoading(true);
    setError(null);
    setHtmlContent('');
    setTextContent('');
    if (pdfUrl) {
      URL.revokeObjectURL(pdfUrl);
      setPdfUrl(null);
    }

    try {
      if (fileType === 'word') {
        // Fetch as arrayBuffer for mammoth
        const response = await policyAPI.download(policyId);
        const arrayBuffer = response.data as ArrayBuffer;
        const result = await mammoth.convertToHtml({ arrayBuffer });
        setHtmlContent(result.value);
      } else if (fileType === 'pdf') {
        // Fetch as blob for iframe
        const response = await policyAPI.download(policyId);
        const blob = new Blob([response.data], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        setPdfUrl(url);
      } else if (fileType === 'text') {
        // Fetch as text
        const response = await policyAPI.download(policyId);
        const text = response.data as string;
        setTextContent(text);
      } else {
        setError('Preview not available for this file type');
      }
    } catch (err: any) {
      console.error('Failed to load document:', err);
      setError(err.response?.data?.error || 'Failed to load document');
    } finally {
      setLoading(false);
    }
  }, [policyId, fileType]);

  useEffect(() => {
    loadDocument();
    return () => {
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
      }
    };
  }, [loadDocument]);

  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-600">Loading document...</div>
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="text-red-600 mb-2">{error}</div>
            <a href="#" onClick={(e) => { e.preventDefault(); loadDocument(); }} className="text-blue-600 hover:underline">
              Retry
            </a>
          </div>
        </div>
      );
    }

    if (fileType === 'word' && htmlContent) {
      return (
        <div
          className="mammoth-content"
          dangerouslySetInnerHTML={{ __html: htmlContent }}
        />
      );
    }

    if (fileType === 'pdf' && pdfUrl) {
      return (
        <iframe
          src={pdfUrl}
          className="w-full h-full border-0"
          title={fileName}
        />
      );
    }

    if (fileType === 'text' && textContent) {
      return (
        <pre className="whitespace-pre-wrap text-gray-800 font-sans leading-relaxed">
          {textContent}
        </pre>
      );
    }

    return null;
  };

  if (!filePath) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center text-gray-500">
          <p>No file attached to this document</p>
          <p className="text-sm mt-1">Upload a file to preview it here</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full">
      {renderContent()}
    </div>
  );
};

// Add basic styles for mammoth HTML output
const style = document.createElement('style');
style.textContent = `
  .mammoth-content {
    line-height: 1.6;
  }
  .mammoth-content h1 { font-size: 2em; font-weight: bold; margin: 0.67em 0; }
  .mammoth-content h2 { font-size: 1.5em; font-weight: bold; margin: 0.75em 0; }
  .mammoth-content h3 { font-size: 1.17em; font-weight: bold; margin: 0.83em 0; }
  .mammoth-content h4 { font-size: 1em; font-weight: bold; margin: 1em 0; }
  .mammoth-content h5 { font-size: 0.83em; font-weight: bold; margin: 1.17em 0; }
  .mammoth-content h6 { font-size: 0.67em; font-weight: bold; margin: 1.33em 0; }
  .mammoth-content p { margin: 1em 0; }
  .mammoth-content ul, .mammoth-content ol { margin: 1em 0; padding-left: 2em; }
  .mammoth-content li { margin: 0.5em 0; }
  .mammoth-content table { border-collapse: collapse; margin: 1em 0; }
  .mammoth-content th, .mammoth-content td { border: 1px solid #ddd; padding: 0.5em; }
  .mammoth-content strong, .mammoth-content b { font-weight: bold; }
  .mammoth-content em, .mammoth-content i { font-style: italic; }
  .mammoth-content u { text-decoration: underline; }
`;
if (!document.head.querySelector('style[data-mammoth]')) {
  style.setAttribute('data-mammoth', '');
  document.head.appendChild(style);
}

export default DocumentViewer;
