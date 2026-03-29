import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { actionAPI, userAPI, templateAPI } from '../services/api';
import { Action } from '../types';

const ActionsPage: React.FC = () => {
  const [actions, setActions] = useState<Action[]>([]);
  const [stats, setStats] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'kanban' | 'table'>('kanban');

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [priorityFilter, setPriorityFilter] = useState<string>('');
  const [assignedFilter, setAssignedFilter] = useState<string>('');
  const [templateFilter, setTemplateFilter] = useState<string>('');
  const [dueDateFilter, setDueDateFilter] = useState<string>(''); // before, after, today, overdue
  const [users, setUsers] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    fetchFiltersData();
    fetchActions();
  }, []);

  const fetchFiltersData = async () => {
    try {
      const [usersRes, templatesRes] = await Promise.all([
        userAPI.getAll(),
        templateAPI.getAll()
      ]);
      setUsers(usersRes.data.users);
      setTemplates(templatesRes.data.templates);
    } catch (error) {
      console.error('Failed to fetch filter data:', error);
    }
  };

  const fetchActions = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (statusFilter) params.status = statusFilter;
      if (priorityFilter) params.priority = priorityFilter;
      if (assignedFilter) params.assigned_to = Number(assignedFilter);
      if (templateFilter) params.template_id = Number(templateFilter);
      if (dueDateFilter === 'overdue') params.overdue = true;

      // Due date range filtering can be added with start_date/end_date

      const response = await actionAPI.getAll(params);
      setActions(response.data.actions);
      setStats(response.data.stats);
    } catch (error) {
      console.error('Failed to fetch actions:', error);
    } finally {
      setLoading(false);
    }
  };

  // Re-fetch when filters change
  useEffect(() => {
    fetchActions();
  }, [statusFilter, priorityFilter, assignedFilter, templateFilter, dueDateFilter]);

  const clearFilters = () => {
    setStatusFilter('');
    setPriorityFilter('');
    setAssignedFilter('');
    setTemplateFilter('');
    setDueDateFilter('');
  };

  const getStatusColumn = (status: string) => {
    switch (status) {
      case 'open': return 'Open';
      case 'in_progress': return 'In Progress';
      case 'completed': return 'Completed';
      case 'overdue': return 'Overdue';
      default: return status;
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

  const isOverdue = (action: Action) => {
    return action.status !== 'completed' && action.due_date && new Date(action.due_date) < new Date();
  };

  const groupActionsByStatus = () => {
    const groups = {
      open: actions.filter(a => a.status === 'open'),
      in_progress: actions.filter(a => a.status === 'in_progress'),
      completed: actions.filter(a => a.status === 'completed'),
      overdue: actions.filter(a => a.status === 'overdue' || isOverdue(a))
    };
    return groups;
  };

  const statusGroups = groupActionsByStatus();

  const KanbanColumn: React.FC<{ status: string; label: string; actionList: Action[] }> = ({ status: _status, label, actionList }) => (
    <div className="bg-gray-50 rounded-lg p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-900">{label}</h3>
        <span className="bg-gray-200 text-gray-700 text-xs font-semibold px-2 py-1 rounded-full">
          {actionList.length}
        </span>
      </div>
      <div className="space-y-3">
        {actionList.map(action => (
          <div
            key={action.id}
            className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between mb-2">
              <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getPriorityColor(action.priority)}`}>
                {action.priority}
              </span>
              {action.due_date && (
                <span className={`text-xs ${isOverdue(action) ? 'text-red-600 font-semibold' : 'text-gray-500'}`}>
                  {new Date(action.due_date).toLocaleDateString('en-GB')}
                </span>
              )}
            </div>
            <h4 className="font-medium text-gray-900 text-sm mb-2">{action.title}</h4>
            <p className="text-xs text-gray-600 line-clamp-2 mb-3">
              {action.description}
            </p>
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500">
                {action.template_name ? `Template: ${action.template_name}` : ''}
              </span>
              <Link
                to={`/actions/${action.id}`}
                className="text-primary-600 hover:text-primary-700 text-xs font-medium"
              >
                View
              </Link>
            </div>
          </div>
        ))}
        {actionList.length === 0 && (
          <p className="text-sm text-gray-500 text-center py-4">No actions</p>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Actions</h1>
          <p className="text-gray-600">Track and manage compliance actions</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`btn-secondary text-sm ${showFilters ? 'bg-gray-200' : ''}`}
          >
            {showFilters ? 'Hide Filters' : 'Show Filters'}
          </button>
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setView('kanban')}
              className={`px-3 py-1 text-sm font-medium rounded ${view === 'kanban' ? 'bg-white shadow text-gray-900' : 'text-gray-600'}`}
            >
              Kanban
            </button>
            <button
              onClick={() => setView('table')}
              className={`px-3 py-1 text-sm font-medium rounded ${view === 'table' ? 'bg-white shadow text-gray-900' : 'text-gray-600'}`}
            >
              Table
            </button>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: 'Total', value: stats.total || 0, color: 'bg-gray-100 text-gray-800' },
          { label: 'Open', value: stats.open || 0, color: 'bg-blue-100 text-blue-800' },
          { label: 'In Progress', value: stats.in_progress || 0, color: 'bg-yellow-100 text-yellow-800' },
          { label: 'Completed', value: stats.completed || 0, color: 'bg-green-100 text-green-800' },
          { label: 'Overdue', value: stats.overdue || 0, color: 'bg-red-100 text-red-800' }
        ].map(stat => (
          <div key={stat.label} className={`card ${stat.color} p-4 rounded-lg`}>
            <p className="text-sm font-medium">{stat.label}</p>
            <p className="text-2xl font-bold">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="card bg-gray-50">
          <div className="card-body">
            <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="input-field text-sm"
                >
                  <option value="">All</option>
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="overdue">Overdue</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="input-field text-sm"
                >
                  <option value="">All</option>
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Assigned To</label>
                <select
                  value={assignedFilter}
                  onChange={(e) => setAssignedFilter(e.target.value)}
                  className="input-field text-sm"
                >
                  <option value="">All</option>
                  {users.map(user => (
                    <option key={user.id} value={user.id}>{user.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Audit Template</label>
                <select
                  value={templateFilter}
                  onChange={(e) => setTemplateFilter(e.target.value)}
                  className="input-field text-sm"
                >
                  <option value="">All</option>
                  {templates.map(template => (
                    <option key={template.id} value={template.id}>{template.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                <select
                  value={dueDateFilter}
                  onChange={(e) => setDueDateFilter(e.target.value)}
                  className="input-field text-sm"
                >
                  <option value="">All</option>
                  <option value="overdue">Overdue</option>
                  <option value="today">Today</option>
                  <option value="upcoming">Upcoming (7 days)</option>
                </select>
              </div>
              <div className="flex items-end">
                <button
                  onClick={clearFilters}
                  className="btn-secondary text-sm w-full"
                >
                  Clear Filters
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-8 text-gray-500">Loading actions...</div>
      ) : (
        <>
          {view === 'kanban' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {Object.entries(statusGroups).map(([status, actionList]) => (
                <KanbanColumn
                  key={status}
                  status={status}
                  label={getStatusColumn(status)}
                  actionList={actionList}
                />
              ))}
            </div>
          ) : (
            <div className="card">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Title</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Priority</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Assigned To</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Due Date</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Audit</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Template</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {actions.map(action => (
                      <tr key={action.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <Link to={`/actions/${action.id}`} className="text-sm font-medium text-gray-900 hover:text-primary-600">
                            {action.title}
                          </Link>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getPriorityColor(action.priority)}`}>
                            {action.priority}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(action.status)}`}>
                            {action.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {action.assigned_to_name || '-'}
                        </td>
                        <td className={`px-6 py-4 text-sm ${isOverdue(action) ? 'text-red-600 font-semibold' : 'text-gray-500'}`}>
                          {action.due_date ? new Date(action.due_date).toLocaleDateString('en-GB') : '-'}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {action.audit_title ? (
                            <Link to={`/audits/${action.audit_id}`} className="hover:text-primary-600">
                              {action.audit_title}
                            </Link>
                          ) : '-'}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {action.template_name || '-'}
                        </td>
                      </tr>
                    ))}
                    {actions.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                          No actions found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ActionsPage;
