import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { actionAPI, userAPI } from '../services/api';
import { Action } from '../types';

const ActionDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [action, setAction] = useState<Action | null>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (id) {
      fetchAction();
      fetchUsers();
    }
  }, [id]);

  const fetchAction = async () => {
    try {
      const response = await actionAPI.getById(Number(id));
      setAction(response.data.action);
    } catch (error) {
      console.error('Failed to fetch action:', error);
      setError('Failed to load action');
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await userAPI.getAll();
      setUsers(response.data.users);
    } catch (error) {
      console.error('Failed to fetch users:', error);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === 'assigned_to') {
      setAction(prev => prev ? { ...prev, assigned_to: value === '' ? null : Number(value) } : null);
    } else {
      setAction(prev => prev ? { ...prev, [name]: value } : null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!action) return;

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const updates: any = {
        title: action.title,
        description: action.description,
        priority: action.priority,
        status: action.status,
        assigned_to: action.assigned_to || undefined,
        due_date: action.due_date || undefined
      };

      await actionAPI.update(action.id, updates);
      setSuccess('Action updated successfully');
      // Refresh to get any changes
      fetchAction();
    } catch (error: any) {
      console.error('Failed to update action:', error);
      setError(error.response?.data?.error || 'Failed to update action');
    } finally {
      setSaving(false);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return 'bg-red-100 border-red-300 text-red-800';
      case 'high': return 'bg-orange-100 border-orange-300 text-orange-800';
      case 'medium': return 'bg-yellow-100 border-yellow-300 text-yellow-800';
      case 'low': return 'bg-green-100 border-green-300 text-green-800';
      default: return 'bg-gray-100 border-gray-300 text-gray-800';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'in_progress': return 'bg-blue-100 text-blue-800';
      case 'overdue': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-600">Loading action...</div>
      </div>
    );
  }

  if (!action) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Action not found</p>
        <Link to="/actions" className="btn-primary mt-4 inline-block">
          Back to Actions
        </Link>
      </div>
    );
  }

  const isOverdue = action.status !== 'completed' && action.due_date && new Date(action.due_date) < new Date();

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center text-sm text-gray-500 mb-4">
        <Link to="/actions" className="hover:text-primary-600">Actions</Link>
        <span className="mx-2">/</span>
        <span>#{action.id}</span>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-gray-900">{action.title}</h1>
            <div className="flex items-center gap-2">
              <span className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${getPriorityColor(action.priority)}`}>
                {action.priority}
              </span>
              <span className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${getStatusColor(action.status)}`}>
                {action.status.replace('_', ' ')}
              </span>
            </div>
          </div>
        </div>

        <div className="card-body">
          {error && (
            <div className="mb-4 rounded-md bg-red-50 p-4">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          {success && (
            <div className="mb-4 rounded-md bg-green-50 p-4">
              <p className="text-sm text-green-800">{success}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                <input
                  type="text"
                  name="title"
                  value={action.title}
                  onChange={handleChange}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select
                  name="status"
                  value={action.status}
                  onChange={handleChange}
                  className="input-field"
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="overdue">Overdue</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
                <select
                  name="priority"
                  value={action.priority}
                  onChange={handleChange}
                  className="input-field"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Assigned To</label>
                <select
                  name="assigned_to"
                  value={action.assigned_to || ''}
                  onChange={handleChange}
                  className="input-field"
                >
                  <option value="">Unassigned</option>
                  {users.map(user => (
                    <option key={user.id} value={user.id}>{user.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                <input
                  type="date"
                  name="due_date"
                  value={action.due_date || ''}
                  onChange={handleChange}
                  className="input-field"
                />
              </div>
              {action.status === 'completed' && action.completion_date && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Completion Date</label>
                  <p className="text-sm text-gray-900">
                    {new Date(action.completion_date).toLocaleDateString('en-GB')}
                  </p>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                name="description"
                value={action.description}
                onChange={handleChange}
                className="input-field"
                rows={6}
                required
              />
            </div>

            {/* Audit Link */}
            {action.audit_id && (
              <div className="border-t pt-6">
                <h3 className="text-sm font-medium text-gray-500 mb-2">Linked Audit</h3>
                <div className="flex items-center justify-between bg-gray-50 p-4 rounded-lg">
                  <div>
                    <p className="text-sm text-gray-900 font-medium">
                      {action.audit_title || `Audit #${action.audit_id}`}
                    </p>
                    {action.audit_date && (
                      <p className="text-sm text-gray-500">
                        Date: {new Date(action.audit_date).toLocaleDateString('en-GB')}
                      </p>
                    )}
                    {action.template_name && (
                      <p className="text-sm text-gray-500">Template: {action.template_name}</p>
                    )}
                    {action.clinic_name && (
                      <p className="text-sm text-gray-500">Clinic: {action.clinic_name}</p>
                    )}
                  </div>
                  <Link
                    to={`/audits/${action.audit_id}`}
                    className="btn-secondary text-sm"
                  >
                    View Audit
                  </Link>
                </div>
              </div>
            )}

            {/* Metadata */}
            <div className="border-t pt-6">
              <h3 className="text-sm font-medium text-gray-500 mb-2">History</h3>
              <dl className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-gray-500">Created By</dt>
                  <dd className="text-gray-900">{action.created_by_name || `User #${action.created_by}`}</dd>
                </div>
                <div>
                  <dt className="text-gray-500">Created At</dt>
                  <dd className="text-gray-900">
                    {new Date(action.created_at).toLocaleString('en-GB')}
                  </dd>
                </div>
                <div>
                  <dt className="text-gray-500">Last Updated</dt>
                  <dd className="text-gray-900">
                    {new Date(action.updated_at).toLocaleString('en-GB')}
                  </dd>
                </div>
                {action.source_question_id && (
                  <div>
                    <dt className="text-gray-500">Source Question</dt>
                    <dd className="text-gray-900 text-xs break-all">{action.source_question_id}</dd>
                  </div>
                )}
              </dl>
            </div>

            <div className="flex justify-end gap-3 pt-6 border-t">
              <Link to="/actions" className="btn-secondary">
                Back to Actions
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="btn-primary"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ActionDetailPage;
