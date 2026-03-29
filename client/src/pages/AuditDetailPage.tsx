import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { auditAPI } from '../services/api';
import { Audit } from '../types';

const AuditDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [audit, setAudit] = useState<Audit | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      fetchAudit();
    }
  }, [id]);

  const fetchAudit = async () => {
    try {
      const response = await auditAPI.getById(Number(id));
      setAudit(response.data.audit);
    } catch (error) {
      console.error('Failed to fetch audit:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'in_progress': return 'bg-yellow-100 text-yellow-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-blue-100 text-blue-800';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-600">Loading audit...</div>
      </div>
    );
  }

  if (!audit) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Audit not found</p>
        <Link to="/audits" className="btn-primary mt-4 inline-block">
          Back to Audits
        </Link>
      </div>
    );
  }

  const getOptionText = (questionId: string, optionIndex: number) => {
    const question = audit.template_questions?.find(q => q.id === questionId);
    return question?.options?.[optionIndex]?.text || 'N/A';
  };

  const getScoreColor = (score: number | null) => {
    if (score === null) return 'text-gray-500';
    if (score >= 80) return 'text-green-600';
    if (score >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
            <Link to="/audits" className="hover:text-primary-600">Audits</Link>
            <span>/</span>
            <span>#{audit.id}</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Audit Details</h1>
          <div className="flex items-center gap-4 mt-2">
            <span className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${getStatusColor(audit.status)}`}>
              {audit.status.replace('_', ' ')}
            </span>
            {audit.overall_score && (
              <span className={`text-lg font-bold ${getScoreColor(audit.overall_score)}`}>
                Score: {audit.overall_score}%
              </span>
            )}
          </div>
        </div>
        <div className="flex gap-3">
          {audit.status !== 'completed' ? (
            <Link
              to={`/audits/${audit.id}/edit`}
              className="btn-secondary"
            >
              Edit Audit
            </Link>
          ) : (
            <span className="btn-secondary cursor-not-allowed opacity-50" title="Completed audits cannot be edited">
              Edit Audit
            </span>
          )}
          {audit.status !== 'completed' && (
            <button
              onClick={async () => {
                if (window.confirm('Complete this audit? This will generate actions from any failing items.')) {
                  try {
                    await auditAPI.complete(audit.id);
                    fetchAudit();
                  } catch (error) {
                    console.error('Failed to complete audit:', error);
                  }
                }
              }}
              className="btn-primary"
            >
              Complete Audit
            </button>
          )}
        </div>
      </div>

      {/* Audit Info */}
      <div className="card">
        <div className="card-header">
          <h2 className="text-lg font-semibold text-gray-900">Audit Information</h2>
        </div>
        <div className="card-body">
          <dl className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <dt className="text-sm font-medium text-gray-500">Clinic</dt>
              <dd className="mt-1 text-sm text-gray-900">{audit.clinic_name || '-'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Template</dt>
              <dd className="mt-1 text-sm text-gray-900">{audit.template_name || '-'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Auditor</dt>
              <dd className="mt-1 text-sm text-gray-900">{audit.auditor_name || '-'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Audit Date</dt>
              <dd className="mt-1 text-sm text-gray-900">
                {new Date(audit.audit_date).toLocaleDateString('en-GB')}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Created</dt>
              <dd className="mt-1 text-sm text-gray-900">
                {new Date(audit.created_at).toLocaleDateString('en-GB')}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Category</dt>
              <dd className="mt-1 text-sm text-gray-900">
                {audit.template_category || '-'}
              </dd>
            </div>
          </dl>
          {audit.notes && (
            <div className="mt-6">
              <dt className="text-sm font-medium text-gray-500">Notes</dt>
              <dd className="mt-1 text-sm text-gray-900 bg-gray-50 p-4 rounded-lg">
                {audit.notes}
              </dd>
            </div>
          )}
        </div>
      </div>

      {/* Questions & Answers */}
      <div className="card">
        <div className="card-header">
          <h2 className="text-lg font-semibold text-gray-900">Audit Responses</h2>
        </div>
        <div className="card-body">
          {audit.template_questions && audit.template_questions.length > 0 ? (
            <div className="space-y-6">
              {audit.template_questions.map((question, idx) => {
                const response = audit.responses?.find(r => r.question_id === question.id);
                return (
                  <div key={question.id} className="border-b border-gray-200 pb-6 last:border-b-0">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-base font-medium text-gray-900 mb-2">
                          {idx + 1}. {question.text}
                          {question.required && <span className="text-red-500 ml-1">*</span>}
                        </p>
                        {response ? (
                          <div className="space-y-2">
                            {question.type === 'multiple_choice' && response.option_selected !== null && (
                              <div className="bg-gray-50 px-4 py-2 rounded-lg inline-block">
                                <span className="text-sm font-medium text-gray-900">
                                  {getOptionText(question.id, response.option_selected)}
                                </span>
                              </div>
                            )}
                            {response.response && (
                              <p className="text-sm text-gray-700">
                                <span className="font-medium">Answer: </span>
                                {response.response}
                              </p>
                            )}
                            {response.notes && (
                              <p className="text-sm text-gray-700">
                                <span className="font-medium">Notes: </span>
                                {response.notes}
                              </p>
                            )}
                          </div>
                        ) : (
                          <p className="text-sm text-gray-500">No response provided</p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-gray-500">No questions or responses available</p>
          )}
        </div>
      </div>

      {/* Actions */}
      {audit.actions && audit.actions.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2 className="text-lg font-semibold text-gray-900">Generated Actions</h2>
          </div>
          <div className="card-body">
            <div className="space-y-4">
              {audit.actions.map((action) => (
                <div key={action.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900">{action.title}</h3>
                      <p className="text-sm text-gray-600 mt-1">{action.description}</p>
                      <div className="flex items-center gap-4 mt-3">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full
                          ${action.priority === 'critical' ? 'bg-red-100 text-red-800' :
                            action.priority === 'high' ? 'bg-orange-100 text-orange-800' :
                            action.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-green-100 text-green-800'}`}>
                          {action.priority}
                        </span>
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full
                          ${action.status === 'completed' ? 'bg-green-100 text-green-800' :
                            action.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                            action.status === 'overdue' ? 'bg-red-100 text-red-800' :
                            'bg-gray-100 text-gray-800'}`}>
                          {action.status.replace('_', ' ')}
                        </span>
                        {action.due_date && (
                          <span className="text-sm text-gray-500">
                            Due: {new Date(action.due_date).toLocaleDateString('en-GB')}
                          </span>
                        )}
                      </div>
                    </div>
                    <Link
                      to={`/actions/${action.id}`}
                      className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                    >
                      View
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <Link to="/audits" className="btn-secondary">
          Back to Audits
        </Link>
      </div>
    </div>
  );
};

export default AuditDetailPage;
