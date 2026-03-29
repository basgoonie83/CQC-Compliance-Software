import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { auditAPI, templateAPI, clinicAPI, userAPI, actionAPI } from '../services/api';
import { AuditTemplate, AuditTemplateQuestion, Action } from '../types';

interface NewActionForm {
  title: string;
  description: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  assigned_to: string;
  due_date: string;
  source_question_id?: string;
}

const AuditEditPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditing = !!id;

  const [loading, setLoading] = useState(false);
  const [templates, setTemplates] = useState<AuditTemplate[]>([]);
  const [clinics, setClinics] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [actions, setActions] = useState<Action[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<AuditTemplate | null>(null);
  const [formData, setFormData] = useState({
    template_id: '',
    clinic_id: '',
    audit_date: new Date().toISOString().split('T')[0],
    auditor_id: '',
    notes: ''
  });
  const [responses, setResponses] = useState<Record<string, {
    response?: string;
    option_selected?: number;
    notes?: string;
    evidence_file_path?: string;
  }>>({});
  const [submitError, setSubmitError] = useState('');
  const [showActionForm, setShowActionForm] = useState(false);
  const [newAction, setNewAction] = useState<NewActionForm>({
    title: '',
    description: '',
    priority: 'medium',
    assigned_to: '',
    due_date: '',
    source_question_id: undefined
  });
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  useEffect(() => {
    fetchInitialData();
    if (isEditing) {
      fetchAudit();
    }
  }, [id]);

  const fetchInitialData = async () => {
    try {
      const [templatesRes, clinicsRes, usersRes] = await Promise.all([
        templateAPI.getAll({ active: true }),
        clinicAPI.getAll({ active: true }),
        userAPI.getAll() // Fetch all users for assignment
      ]);
      setTemplates(templatesRes.data.templates);
      setClinics(clinicsRes.data.clinics);
      setUsers(usersRes.data.users);
    } catch (error) {
      console.error('Failed to fetch initial data:', error);
    }
  };

  const fetchAudit = async () => {
    setLoading(true);
    try {
      const response = await auditAPI.getById(Number(id));
      const audit = response.data.audit;
      setFormData({
        template_id: audit.template_id ? audit.template_id.toString() : '',
        clinic_id: audit.clinic_id.toString(),
        audit_date: audit.audit_date,
        auditor_id: audit.auditor_id?.toString() || '',
        notes: audit.notes || ''
      });
      if (audit.template_questions) {
        setSelectedTemplate({ questions: audit.template_questions } as any);
      } else {
        setSelectedTemplate(null);
      }

      if (audit.responses) {
        const responseMap: Record<string, any> = {};
        audit.responses.forEach((r: any) => {
          responseMap[r.question_id] = {
            response: r.response,
            option_selected: r.option_selected,
            notes: r.notes,
            evidence_file_path: r.evidence_file_path
          };
        });
        setResponses(responseMap);
      }

      // Load existing actions for this audit
      if (audit.actions) {
        setActions(audit.actions);
      }
    } catch (error) {
      console.error('Failed to fetch audit:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTemplateChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const templateId = e.target.value;
    const template = templates.find(t => t.id.toString() === templateId);
    setSelectedTemplate(template || null);
    setFormData({ ...formData, template_id: templateId });
  };

  const handleResponseChange = (questionId: string, value: any, field: string) => {
    setResponses(prev => ({
      ...prev,
      [questionId]: { ...(prev[questionId] || {}), [field]: value }
    }));
  };

  const handleCreateAction = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError('');
    setActionSuccess('');

    if (!newAction.title || !newAction.description) {
      setActionError('Title and description are required');
      return;
    }

    try {
      const auditId = isEditing ? Number(id) : undefined;
      // If we haven't created the audit yet, we can't link the action yet.
      // We'll allow creating actions only after audit is saved (for new audits).
      if (!auditId) {
        setActionError('Please save the audit first before adding actions.');
        return;
      }

      const response = await actionAPI.create({
        title: newAction.title,
        description: newAction.description,
        audit_id: auditId,
        source_question_id: newAction.source_question_id || undefined,
        priority: newAction.priority,
        assigned_to: newAction.assigned_to ? Number(newAction.assigned_to) : undefined,
        due_date: newAction.due_date || undefined
      });

      setActions(prev => [...prev, response.data.action]);
      setNewAction({
        title: '',
        description: '',
        priority: 'medium',
        assigned_to: '',
        due_date: '',
        source_question_id: undefined
      });
      setShowActionForm(false);
      setActionSuccess('Action created successfully');
    } catch (error: any) {
      console.error('Failed to create action:', error);
      setActionError(error.response?.data?.error || 'Failed to create action');
    }
  };

  const handleQuickActionFromQuestion = (question: AuditTemplateQuestion, response: any) => {
    // Pre-fill a new action based on the question and response
    const responseText = question.type === 'multiple_choice' && response.option_selected !== undefined
      ? question.options?.[response.option_selected]?.text || 'N/A'
      : response.response || 'N/A';

    setNewAction({
      title: `Action needed: ${question.text.substring(0, 80)}...`,
      description: `Question: ${question.text}\nCurrent response: ${responseText}\n\nRecommendation: Review this area and implement corrective actions.`,
      priority: 'medium',
      assigned_to: '',
      due_date: '',
      source_question_id: question.id
    });
    setShowActionForm(true);
    // Scroll to action form
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (!formData.template_id || !formData.clinic_id || !formData.audit_date) {
      setSubmitError('Please fill in all required fields');
      return;
    }

    if (selectedTemplate) {
      for (const q of selectedTemplate.questions) {
        if (q.required && !responses[q.id]?.response && responses[q.id]?.option_selected === undefined) {
          setSubmitError(`Please answer required question: ${q.text}`);
          return;
        }
      }
    }

    setLoading(true);
    try {
      let auditId: number;
      if (isEditing) {
        auditId = Number(id);
        await auditAPI.update(auditId, {
          audit_date: formData.audit_date,
          notes: formData.notes
        });
      } else {
        const createResponse = await auditAPI.create({
          template_id: Number(formData.template_id),
          clinic_id: Number(formData.clinic_id),
          audit_date: formData.audit_date,
          auditor_id: formData.auditor_id ? Number(formData.auditor_id) : undefined,
          notes: formData.notes
        });
        auditId = createResponse.data.audit.id;
      }

      const responseArray = Object.entries(responses).map(([question_id, data]) => ({
        question_id,
        response: data.response,
        option_selected: data.option_selected,
        notes: data.notes,
        evidence_file_path: data.evidence_file_path
      }));

      await auditAPI.submitResponses(auditId, responseArray);

      // If there are pending actions with this audit ID, they were already created.
      // If we created new actions during this edit session, they will be already linked.
      if (!isEditing) {
        // For new audits, redirect to edit page so user can add actions if needed
        navigate(`/audits/${auditId}/edit`);
      } else {
        navigate('/audits');
      }
    } catch (error: any) {
      console.error('Failed to save audit:', error);
      setSubmitError(error.response?.data?.error || 'Failed to save audit');
    } finally {
      setLoading(false);
    }
  };

  const getResponseForQuestion = (questionId: string) => {
    return responses[questionId];
  };

  if (loading && isEditing) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-600">Loading audit...</div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center text-sm text-gray-500 mb-4">
        <Link to="/audits" className="hover:text-primary-600">Audits</Link>
        <span className="mx-2">/</span>
        <span>{isEditing ? 'Edit' : 'New'}</span>
      </div>

      <div className="card">
        <div className="card-header">
          <h1 className="text-2xl font-bold text-gray-900">
            {isEditing ? 'Edit Audit' : 'Create New Audit'}
          </h1>
        </div>

        <div className="card-body">
          {submitError && (
            <div className="mb-4 rounded-md bg-red-50 p-4">
              <p className="text-sm text-red-800">{submitError}</p>
            </div>
          )}

          {/* Step 1: Basic Info */}
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Audit Template *
                </label>
                <select
                  value={formData.template_id}
                  onChange={handleTemplateChange}
                  disabled={isEditing}
                  className="input-field"
                >
                  <option value="">Select a template</option>
                  {templates.map(template => (
                    <option key={template.id} value={template.id}>
                      {template.name} ({template.category})
                    </option>
                  ))}
                </select>
                {!isEditing && (
                  <p className="text-sm text-gray-500 mt-1">
                    Select a template to begin
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Clinic *
                </label>
                <select
                  value={formData.clinic_id}
                  onChange={(e) => setFormData({ ...formData, clinic_id: e.target.value })}
                  className="input-field"
                >
                  <option value="">Select clinic</option>
                  {clinics.map(clinic => (
                    <option key={clinic.id} value={clinic.id}>
                      {clinic.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Audit Date *
                </label>
                <input
                  type="date"
                  value={formData.audit_date}
                  onChange={(e) => setFormData({ ...formData, audit_date: e.target.value })}
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Auditor (optional)
                </label>
                <select
                  value={formData.auditor_id}
                  onChange={(e) => setFormData({ ...formData, auditor_id: e.target.value })}
                  className="input-field"
                >
                  <option value="">Current user (default)</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Notes
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="input-field"
                  rows={4}
                  placeholder="Any additional notes..."
                />
              </div>
            </div>

            {/* Step 2: Questions */}
            {selectedTemplate && (
              <div className="border-t border-gray-200 pt-6 mt-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">
                  Audit Questions ({selectedTemplate.questions.length})
                </h2>
                <div className="space-y-6">
                  {selectedTemplate.questions.map((question: AuditTemplateQuestion, idx: number) => {
                    const resp = getResponseForQuestion(question.id);
                    return (
                      <div key={question.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="text-base font-medium text-gray-900 mb-3">
                              {idx + 1}. {question.text}
                              {question.required && <span className="text-red-500 ml-1">*</span>}
                            </p>

                            {question.type === 'multiple_choice' && question.options && (
                              <div className="space-y-2">
                                {question.options.map((option, optIdx) => (
                                  <label key={optIdx} className="flex items-center space-x-2">
                                    <input
                                      type="radio"
                                      name={`question-${question.id}`}
                                      checked={responses[question.id]?.option_selected === optIdx}
                                      onChange={() => handleResponseChange(question.id, optIdx, 'option_selected')}
                                      className="text-primary-600"
                                    />
                                    <span className="text-sm">{option.text}</span>
                                  </label>
                                ))}
                              </div>
                            )}

                            {question.type === 'text' && (
                              <textarea
                                value={responses[question.id]?.response || ''}
                                onChange={(e) => handleResponseChange(question.id, e.target.value, 'response')}
                                className="input-field"
                                rows={3}
                                placeholder="Enter your response..."
                              />
                            )}

                            {question.type === 'number' && (
                              <input
                                type="number"
                                value={responses[question.id]?.response || ''}
                                onChange={(e) => handleResponseChange(question.id, e.target.value, 'response')}
                                className="input-field"
                                placeholder="Enter number..."
                              />
                            )}

                            {(question.type === 'text' || question.type === 'number') && (
                              <div className="mt-3">
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                  Notes (optional)
                                </label>
                                <textarea
                                  value={responses[question.id]?.notes || ''}
                                  onChange={(e) => handleResponseChange(question.id, e.target.value, 'notes')}
                                  className="input-field"
                                  rows={2}
                                  placeholder="Add notes..."
                                />
                              </div>
                            )}

                            {question.type === 'boolean' && (
                              <div className="flex space-x-4">
                                <label className="flex items-center space-x-2">
                                  <input
                                    type="radio"
                                    name={`question-${question.id}`}
                                    checked={responses[question.id]?.response === 'true'}
                                    onChange={() => handleResponseChange(question.id, 'true', 'response')}
                                    className="text-primary-600"
                                  />
                                  <span className="text-sm">Yes</span>
                                </label>
                                <label className="flex items-center space-x-2">
                                  <input
                                    type="radio"
                                    name={`question-${question.id}`}
                                    checked={responses[question.id]?.response === 'false'}
                                    onChange={() => handleResponseChange(question.id, 'false', 'response')}
                                    className="text-primary-600"
                                  />
                                  <span className="text-sm">No</span>
                                </label>
                              </div>
                            )}
                          </div>

                          {/* Quick action button */}
                          <div className="ml-4 flex-shrink-0">
                            <button
                              type="button"
                              onClick={() => handleQuickActionFromQuestion(question, resp)}
                              className="text-xs bg-orange-100 text-orange-700 px-3 py-1 rounded-full hover:bg-orange-200"
                              title="Create action from this question"
                            >
                              + Action
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Actions Section */}
            {isEditing && (
              <div className="border-t border-gray-200 pt-6 mt-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-gray-900">
                    Actions for this Audit ({actions.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowActionForm(!showActionForm)}
                    className="btn-primary text-sm"
                  >
                    {showActionForm ? 'Cancel' : '+ Add Action'}
                  </button>
                </div>

                {actionError && (
                  <div className="mb-4 rounded-md bg-red-50 p-3">
                    <p className="text-sm text-red-800">{actionError}</p>
                  </div>
                )}

                {actionSuccess && (
                  <div className="mb-4 rounded-md bg-green-50 p-3">
                    <p className="text-sm text-green-800">{actionSuccess}</p>
                  </div>
                )}

                {showActionForm && (
                  <div className="bg-gray-50 p-4 rounded-lg mb-6">
                    <h3 className="font-medium text-gray-900 mb-3">New Action</h3>
                    <form onSubmit={handleCreateAction} className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Title *
                          </label>
                          <input
                            type="text"
                            value={newAction.title}
                            onChange={(e) => setNewAction({ ...newAction, title: e.target.value })}
                            className="input-field"
                            placeholder="Action title"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Priority
                          </label>
                          <select
                            value={newAction.priority}
                            onChange={(e) => setNewAction({ ...newAction, priority: e.target.value as any })}
                            className="input-field"
                          >
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                            <option value="critical">Critical</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Assigned To
                          </label>
                          <select
                            value={newAction.assigned_to}
                            onChange={(e) => setNewAction({ ...newAction, assigned_to: e.target.value })}
                            className="input-field"
                          >
                            <option value="">Unassigned</option>
                            {users.map(user => (
                              <option key={user.id} value={user.id}>{user.name}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Due Date
                          </label>
                          <input
                            type="date"
                            value={newAction.due_date}
                            onChange={(e) => setNewAction({ ...newAction, due_date: e.target.value })}
                            className="input-field"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Description *
                        </label>
                        <textarea
                          value={newAction.description}
                          onChange={(e) => setNewAction({ ...newAction, description: e.target.value })}
                          className="input-field"
                          rows={4}
                          placeholder="Detailed description of the action..."
                        />
                      </div>
                      <div className="flex justify-end">
                        <button type="submit" className="btn-primary" disabled={loading}>
                          {loading ? 'Creating...' : 'Create Action'}
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* List of existing actions */}
                <div className="space-y-4">
                  {actions.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">No actions created yet for this audit.</p>
                  ) : (
                    actions.map(action => (
                      <div key={action.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h3 className="font-medium text-gray-900">{action.title}</h3>
                            <p className="text-sm text-gray-600 mt-1">{action.description}</p>
                            <div className="flex items-center gap-4 mt-3">
                              <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                action.priority === 'critical' ? 'bg-red-100 text-red-800' :
                                action.priority === 'high' ? 'bg-orange-100 text-orange-800' :
                                action.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-green-100 text-green-800'
                              }`}>
                                {action.priority}
                              </span>
                              <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                action.status === 'completed' ? 'bg-green-100 text-green-800' :
                                action.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                                action.status === 'overdue' ? 'bg-red-100 text-red-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                {action.status.replace('_', ' ')}
                              </span>
                              {action.due_date && (
                                <span className="text-sm text-gray-500">
                                  Due: {new Date(action.due_date).toLocaleDateString('en-GB')}
                                </span>
                              )}
                              {action.source_question_id && (
                                <span className="text-xs text-gray-400">
                                  From question: {action.source_question_id}
                                </span>
                              )}
                            </div>
                          </div>
                          <a
                            href={`/actions/${action.id}`}
                            className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            View
                          </a>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Submit */}
          <div className="flex justify-between items-center mt-8 pt-6 border-t border-gray-200">
            <Link to="/audits" className="btn-secondary">
              Cancel
            </Link>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className="btn-primary"
            >
              {loading ? 'Saving...' : isEditing ? 'Update Audit' : 'Save Draft'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuditEditPage;
