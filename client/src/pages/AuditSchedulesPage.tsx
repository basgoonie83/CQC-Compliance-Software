import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { auditScheduleAPI, auditAPI, templateAPI, clinicAPI, userAPI } from '../services/api';
import { AuditSchedule } from '../types';

const AuditSchedulesPage: React.FC = () => {
  const navigate = useNavigate();
  const [schedules, setSchedules] = useState<AuditSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<AuditSchedule | null>(null);
  const [templates, setTemplates] = useState<any[]>([]);
  const [clinics, setClinics] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);

  // Form state
  const [formData, setFormData] = useState({
    template_id: '',
    clinic_id: '',
    recurrence_pattern: 'monthly',
    next_due_date: new Date().toISOString().split('T')[0],
    assigned_to: '',
    status: 'active'
  });
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  useEffect(() => {
    fetchSchedules();
    fetchFormData();
  }, []);

  const fetchSchedules = async () => {
    setLoading(true);
    try {
      const response = await auditScheduleAPI.getAll();
      setSchedules(response.data.schedules);
    } catch (error) {
      console.error('Failed to fetch audit schedules:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchFormData = async () => {
    try {
      const [templatesRes, clinicsRes, usersRes] = await Promise.all([
        templateAPI.getAll(),
        clinicAPI.getAll(),
        userAPI.getAll()
      ]);
      setTemplates(templatesRes.data.templates);
      setClinics(clinicsRes.data.clinics);
      setUsers(usersRes.data.users);
    } catch (error) {
      console.error('Failed to fetch form data:', error);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!formData.template_id || !formData.clinic_id || !formData.next_due_date) {
      setFormError('Please fill in all required fields');
      return;
    }

    try {
      if (editingSchedule) {
        await auditScheduleAPI.update(editingSchedule.id, {
          recurrence_pattern: formData.recurrence_pattern,
          next_due_date: formData.next_due_date,
          assigned_to: formData.assigned_to ? Number(formData.assigned_to) : undefined,
          status: formData.status as 'active' | 'paused'
        });
        setFormSuccess('Schedule updated successfully');
      } else {
        await auditScheduleAPI.create({
          template_id: Number(formData.template_id),
          clinic_id: Number(formData.clinic_id),
          recurrence_pattern: formData.recurrence_pattern as any,
          next_due_date: formData.next_due_date,
          assigned_to: formData.assigned_to ? Number(formData.assigned_to) : undefined
        });
        setFormSuccess('Schedule created successfully');
      }
      setShowModal(false);
      setEditingSchedule(null);
      setFormData({
        template_id: '',
        clinic_id: '',
        recurrence_pattern: 'monthly',
        next_due_date: new Date().toISOString().split('T')[0],
        assigned_to: '',
        status: 'active'
      });
      fetchSchedules();
    } catch (error: any) {
      console.error('Failed to save schedule:', error);
      setFormError(error.response?.data?.error || 'Failed to save schedule');
    }
  };

  const handleEdit = (schedule: AuditSchedule) => {
    setEditingSchedule(schedule);
    setFormData({
      template_id: schedule.template_id.toString(),
      clinic_id: schedule.clinic_id.toString(),
      recurrence_pattern: schedule.recurrence_pattern,
      next_due_date: schedule.next_due_date,
      assigned_to: schedule.assigned_to?.toString() || '',
      status: schedule.status
    });
    setShowModal(true);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this schedule?')) return;
    try {
      await auditScheduleAPI.delete(id);
      fetchSchedules();
    } catch (error) {
      console.error('Failed to delete schedule:', error);
    }
  };

  const handleAdvance = async (id: number) => {
    if (!window.confirm('Mark this audit as completed and advance to next due date?')) return;
    try {
      await auditScheduleAPI.advance(id);
      fetchSchedules();
    } catch (error) {
      console.error('Failed to advance schedule:', error);
    }
  };

  const handleCreateAudit = async (schedule: AuditSchedule) => {
    try {
      const response = await auditAPI.create({
        template_id: schedule.template_id,
        clinic_id: schedule.clinic_id,
        audit_date: schedule.next_due_date,
        auditor_id: schedule.assigned_to || undefined,
        schedule_id: schedule.id
      });
      // Navigate to the audit edit page to start the audit
      navigate(`/audits/${response.data.audit.id}/edit`);
    } catch (error) {
      console.error('Failed to create audit from schedule:', error);
      alert('Failed to create audit from schedule');
    }
  };

  const getRecurrenceLabel = (pattern: string) => {
    switch (pattern) {
      case 'daily': return 'Daily';
      case 'weekly': return 'Weekly';
      case 'monthly': return 'Monthly';
      case 'quarterly': return 'Quarterly';
      case 'six_monthly': return 'Six Monthly';
      case 'annually': return 'Annually';
      default: return pattern;
    }
  };

  const isOverdue = (nextDueDate: string) => {
    return new Date(nextDueDate) < new Date();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-600">Loading audit schedules...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Audit Schedules</h1>
          <p className="text-gray-600">Manage recurring audit schedules</p>
        </div>
        <button
          onClick={() => {
            setEditingSchedule(null);
            setFormData({
              template_id: '',
              clinic_id: '',
              recurrence_pattern: 'monthly',
              next_due_date: new Date().toISOString().split('T')[0],
              assigned_to: '',
              status: 'active'
            });
            setShowModal(true);
          }}
          className="btn-primary"
        >
          + New Schedule
        </button>
      </div>

      {/* Schedules List */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Template</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Clinic</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Recurrence</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Next Due</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Assigned To</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {schedules.map(schedule => (
                <tr key={schedule.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium text-gray-900">{schedule.template_name}</div>
                    <div className="text-xs text-gray-500">{schedule.template_category}</div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {schedule.clinic_name}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {getRecurrenceLabel(schedule.recurrence_pattern)}
                  </td>
                  <td className={`px-6 py-4 text-sm ${isOverdue(schedule.next_due_date) && schedule.status === 'active' ? 'text-red-600 font-semibold' : 'text-gray-500'}`}>
                    {new Date(schedule.next_due_date).toLocaleDateString('en-GB')}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {schedule.assigned_to_name || '-'}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      schedule.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {schedule.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm space-x-2">
                    <button
                      onClick={() => handleCreateAudit(schedule)}
                      className="text-blue-600 hover:text-blue-700"
                      title="Create planned audit from this schedule"
                    >
                      Create Audit
                    </button>
                    <button
                      onClick={() => handleEdit(schedule)}
                      className="text-primary-600 hover:text-primary-700"
                    >
                      Edit
                    </button>
                    {schedule.status === 'active' && (
                      <button
                        onClick={() => handleAdvance(schedule.id)}
                        className="text-green-600 hover:text-green-700"
                        title="Mark as completed and advance schedule"
                      >
                        Advance
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(schedule.id)}
                      className="text-red-600 hover:text-red-700"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {schedules.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                    No audit schedules configured. Create one to get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal for Create/Edit */}
      {showModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">
                {editingSchedule ? 'Edit Audit Schedule' : 'New Audit Schedule'}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {formError && (
              <div className="mb-4 rounded-md bg-red-50 p-3">
                <p className="text-sm text-red-800">{formError}</p>
              </div>
            )}

            {formSuccess && (
              <div className="mb-4 rounded-md bg-green-50 p-3">
                <p className="text-sm text-green-800">{formSuccess}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Audit Template *
                </label>
                <select
                  name="template_id"
                  value={formData.template_id}
                  onChange={handleInputChange}
                  className="input-field"
                  required
                >
                  <option value="">Select template</option>
                  {templates.map(template => (
                    <option key={template.id} value={template.id}>{template.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Clinic *
                </label>
                <select
                  name="clinic_id"
                  value={formData.clinic_id}
                  onChange={handleInputChange}
                  className="input-field"
                  required
                >
                  <option value="">Select clinic</option>
                  {clinics.map(clinic => (
                    <option key={clinic.id} value={clinic.id}>{clinic.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Recurrence Pattern *
                </label>
                <select
                  name="recurrence_pattern"
                  value={formData.recurrence_pattern}
                  onChange={handleInputChange}
                  className="input-field"
                  required
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="six_monthly">Six Monthly</option>
                  <option value="annually">Annually</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Next Due Date *
                </label>
                <input
                  type="date"
                  name="next_due_date"
                  value={formData.next_due_date}
                  onChange={handleInputChange}
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Assigned To
                </label>
                <select
                  name="assigned_to"
                  value={formData.assigned_to}
                  onChange={handleInputChange}
                  className="input-field"
                >
                  <option value="">Unassigned</option>
                  {users.map(user => (
                    <option key={user.id} value={user.id}>{user.name}</option>
                  ))}
                </select>
              </div>

              {editingSchedule && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Status
                  </label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleInputChange}
                    className="input-field"
                  >
                    <option value="active">Active</option>
                    <option value="paused">Paused</option>
                  </select>
                </div>
              )}

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {editingSchedule ? 'Update' : 'Create'} Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuditSchedulesPage;
