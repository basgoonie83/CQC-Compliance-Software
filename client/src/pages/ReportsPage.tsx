import React, { useEffect, useState } from 'react';
import { reportAPI } from '../services/api';
import { Report } from '../types';

const ReportsPage: React.FC = () => {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const response = await reportAPI.getAll();
      setReports(response.data.reports);
    } catch (error) {
      console.error('Failed to fetch reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateReport = async (type: 'audits' | 'actions') => {
    setGenerating(true);
    try {
      await reportAPI.generateCsv(type);
      fetchReports();
    } catch (error) {
      console.error('Failed to generate report:', error);
    } finally {
      setGenerating(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Delete this report?')) {
      try {
        await reportAPI.delete(id);
        fetchReports();
      } catch (error) {
        console.error('Failed to delete report:', error);
      }
    }
  };

  const getReportIcon = (type: string) => {
    if (type.includes('pdf') || type.includes('detailed') || type.includes('summary')) {
      return (
        <svg className="w-8 h-8 text-red-500" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
        </svg>
      );
    }
    return (
      <svg className="w-8 h-8 text-green-500" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
      </svg>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
          <p className="text-gray-600">Generate and download compliance reports</p>
        </div>
      </div>

      {/* Report Generation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            {getReportIcon('pdf')}
            <span className="text-2xl font-bold text-gray-900">{reports.filter(r => r.report_type === 'detailed').length}</span>
          </div>
          <h3 className="font-semibold text-gray-900 mb-2">Audit Reports</h3>
          <p className="text-sm text-gray-600 mb-4">Detailed PDF reports for individual audits</p>
          <button
            onClick={() => alert('Select an audit from the audits page and generate a report from there')}
            className="btn-secondary w-full text-sm"
            disabled
          >
            Generate from Audit
          </button>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            {getReportIcon('csv')}
            <span className="text-2xl font-bold text-gray-900">{reports.filter(r => r.report_type === 'audits' || r.report_type === 'actions').length}</span>
          </div>
          <h3 className="font-semibold text-gray-900 mb-2">CSV Data Exports</h3>
          <p className="text-sm text-gray-600 mb-4">Export audit and action data as CSV</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => generateReport('audits')}
              disabled={generating}
              className="btn-secondary text-xs"
            >
              {generating ? 'Generating...' : 'Audits CSV'}
            </button>
            <button
              onClick={() => generateReport('actions')}
              disabled={generating}
              className="btn-secondary text-xs"
            >
              {generating ? 'Generating...' : 'Actions CSV'}
            </button>
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <svg className="w-8 h-8 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
              <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
            </svg>
            <span className="text-2xl font-bold text-gray-900">0</span>
          </div>
          <h3 className="font-semibold text-gray-900 mb-2">Dashboard Reports</h3>
          <p className="text-sm text-gray-600 mb-4">Executive KPI dashboards (coming soon)</p>
          <button disabled className="btn-secondary w-full text-sm opacity-50">
            Coming Soon
          </button>
        </div>
      </div>

      {/* Existing Reports */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-semibold text-gray-900">Generated Reports</h3>
        </div>
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-8 text-center text-gray-500">Loading reports...</div>
          ) : reports.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              No reports generated yet. Use the buttons above to create reports.
            </div>
          ) : (
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">File</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Generated</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {reports.map(report => (
                  <tr key={report.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        {getReportIcon(report.report_type)}
                        <div className="ml-3">
                          <p className="text-sm font-medium text-gray-900">{report.file_name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-500 capitalize">{report.report_type}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(report.generated_at).toLocaleString('en-GB')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <a
                        href={report.download_url}
                        download
                        className="text-primary-600 hover:text-primary-700 font-medium mr-4"
                      >
                        Download
                      </a>
                      <button
                        onClick={() => handleDelete(report.id)}
                        className="text-red-600 hover:text-red-700 font-medium"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReportsPage;
