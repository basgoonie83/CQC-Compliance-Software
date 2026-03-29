import React, { useEffect, useState } from 'react';
import { templateAPI } from '../services/api';
import { AuditTemplate, AuditTemplateQuestion } from '../types';

const TemplatesPage: React.FC = () => {
  // Predefined categories as requested
  const PREDEFINED_CATEGORIES = [
    'clinic',
    'mobile clinic',
    'GP practice',
    'online clinic',
    'online GP practice',
    'supported living',
    'domiciliary care',
    'care home'
  ];

  const [templates, setTemplates] = useState<AuditTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<AuditTemplate | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    description: '',
    questions: [] as AuditTemplateQuestion[],
    is_active: true
  });

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const response = await templateAPI.getAll({ active: true });
      setTemplates(response.data.templates);
    } catch (error) {
      console.error('Failed to fetch templates:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingTemplate) {
        await templateAPI.update(editingTemplate.id, formData);
      } else {
        await templateAPI.create(formData);
      }
      setShowCreateModal(false);
      setEditingTemplate(null);
      resetForm();
      fetchTemplates();
    } catch (error) {
      console.error('Failed to save template:', error);
    }
  };

  const handleEdit = (template: AuditTemplate) => {
    setEditingTemplate(template);
    setFormData({
      name: template.name,
      category: template.category,
      description: template.description || '',
      questions: template.questions,
      is_active: template.is_active
    });
    setShowCreateModal(true);
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Delete this template? This cannot be undone.')) {
      try {
        await templateAPI.delete(id);
        fetchTemplates();
      } catch (error) {
        console.error('Failed to delete template:', error);
      }
    }
  };

  const addQuestion = (section?: string) => {
    setFormData({
      ...formData,
      questions: [
        ...formData.questions,
        { id: `q_${Date.now()}`, text: '', type: 'multiple_choice', required: false, section }
      ]
    });
  };

  const updateQuestion = (index: number, field: string, value: any) => {
    const updated = [...formData.questions];
    updated[index] = { ...updated[index], [field]: value };
    setFormData({ ...formData, questions: updated });
  };

  const removeQuestion = (index: number) => {
    setFormData({
      ...formData,
      questions: formData.questions.filter((_, i) => i !== index)
    });
  };

  const resetForm = () => {
    setFormData({ name: '', category: '', description: '', questions: [], is_active: true });
  };

  // Use predefined categories instead of dynamically extracted ones
  const categories = PREDEFINED_CATEGORIES;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Audit Templates</h1>
          <p className="text-gray-600">Manage CQC audit templates</p>
        </div>
        <button onClick={() => setShowCreateModal(true)} className="btn-primary">
          + New Template
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="card-body">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="input-field"
              >
                <option value="">All Categories</option>
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Templates Grid */}
      {loading ? (
        <div className="text-center py-8 text-gray-500">Loading templates...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates
            .filter(t => selectedCategory ? t.category === selectedCategory : true)
            .map(template => (
              <div key={template.id} className="card p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-gray-900">{template.name}</h3>
                    <p className="text-sm text-gray-500">{template.category}</p>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleEdit(template)}
                      className="text-primary-600 hover:text-primary-700"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(template.id)}
                      className="text-red-600 hover:text-red-700"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <p className="text-sm text-gray-600 mb-4">{template.description || 'No description'}</p>
                <div className="text-sm text-gray-500">
                  {template.questions.length} questions
                </div>
              </div>
            ))}
          {templates.filter(t => selectedCategory ? t.category === selectedCategory : true).length === 0 && (
            <div className="col-span-full text-center py-8 text-gray-500">
              No templates found. Create your first template!
            </div>
          )}
        </div>
      )}

      {/* Create/Edit Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-10 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">
                {editingTemplate ? 'Edit Template' : 'Create New Template'}
              </h2>
              <button onClick={() => { setShowCreateModal(false); setEditingTemplate(null); resetForm(); }}>
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Template Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="input-field"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="input-field"
                    required
                  >
                    <option value="">Select category</option>
                    {PREDEFINED_CATEGORIES.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="input-field"
                  rows={2}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-sm font-medium text-gray-900 font-semibold">
                    Questions ({formData.questions.length})
                  </label>
                  <button
                    type="button"
                    onClick={addQuestion}
                    className="text-sm text-primary-600 hover:text-primary-700"
                  >
                    + Add Question
                  </button>
                </div>

                {formData.questions.map((question, index) => (
                  <div key={question.id} className="border border-gray-200 rounded-lg p-4 mb-3">
                    <div className="flex justify-between items-start mb-3">
                      <span className="text-sm font-medium text-gray-500">Question {index + 1}</span>
                      <button
                        type="button"
                        onClick={() => removeQuestion(index)}
                        className="text-red-600 hover:text-red-700 text-sm"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="space-y-3">
                      <input
                        type="text"
                        placeholder="Question text"
                        value={question.text}
                        onChange={(e) => updateQuestion(index, 'text', e.target.value)}
                        className="input-field"
                        required
                      />
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <input
                          type="text"
                          placeholder="Section (optional - e.g., Learning Culture, Medicine Optimisation)"
                          value={question.section || ''}
                          onChange={(e) => updateQuestion(index, 'section', e.target.value || undefined)}
                          className="input-field"
                        />
                        <select
                          value={question.type}
                          onChange={(e) => updateQuestion(index, 'type', e.target.value)}
                          className="input-field"
                        >
                          <option value="multiple_choice">Multiple Choice</option>
                          <option value="text">Text</option>
                          <option value="number">Number</option>
                          <option value="boolean">Yes/No</option>
                          <option value="date">Date</option>
                        </select>
                      </div>
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={question.required}
                          onChange={(e) => updateQuestion(index, 'required', e.target.checked)}
                          className="rounded text-primary-600"
                        />
                        <span className="text-sm">Required</span>
                      </div>
                      {question.type === 'multiple_choice' && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Options</label>
                          <textarea
                            placeholder="One option per line"
                            value={question.options?.map(o => o.text).join('\n') || ''}
                            onChange={(e) => {
                              const lines = e.target.value.split('\n').filter(l => l.trim());
                              const options = lines.map(text => ({ text, score: 1 }));
                              updateQuestion(index, 'options', options);
                            }}
                            className="input-field h-24"
                          />
                          <p className="text-xs text-gray-500 mt-1">
                            Each line creates a new option. First option = best score, last = lowest.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => { setShowCreateModal(false); setEditingTemplate(null); resetForm(); }}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={formData.questions.length === 0}>
                  {editingTemplate ? 'Update Template' : 'Create Template'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TemplatesPage;
