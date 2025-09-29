import React, { useState, useEffect } from 'react';
import { useAuth } from '../AuthContext';
import {
  PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts';

const API_BASE = 'http://localhost:8000/api';

export default function Dashboard() {
  const { user, logout, getToken } = useAuth();
  const [categories, setCategories] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [monthlyReport, setMonthlyReport] = useState(null);
  
  const [newCategory, setNewCategory] = useState('');
  const [newExpense, setNewExpense] = useState({
    category: '',
    amount: '',
    description: '',
    expense_date: new Date().toISOString().split('T')[0]
  });
  
  const [reportFilters, setReportFilters] = useState({
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1
  });

  const [editingExpense, setEditingExpense] = useState(null);
  const [editFormData, setEditFormData] = useState({
    category: '',
    amount: '',
    description: '',
    expense_date: ''
  });

  useEffect(() => {
    if (user) {  
      fetchCategories();
      fetchExpenses();
    }
  }, [user]);

  const apiCall = async (url, options = {}) => {
    const token = getToken();
    
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        ...options.headers,
      },
      ...options,
    });
    
    if (response.status === 401) {
      logout();
      return;
    }
    
    if (!response.ok) {
      const error = await response.json();
      throw error;
    }

    if (response.status === 204 || options.method === 'DELETE') {
      return null;
    }
    
    return response.json();
  };

  const fetchCategories = async () => {
    try {
      const data = await apiCall(`${API_BASE}/categories/`);
      const categoryList = Array.isArray(data) ? data : (data.results || []);
      setCategories(categoryList);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const fetchExpenses = async () => {
    try {
      const data = await apiCall(`${API_BASE}/expenses/`);
      const expenseList = Array.isArray(data) ? data : (data.results || []);
      setExpenses(expenseList);
    } catch (error) {
      console.error('Error fetching expenses:', error);
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    
    try {
      await apiCall(`${API_BASE}/categories/`, {
        method: 'POST',
        body: JSON.stringify({ name: newCategory })
      });
      setNewCategory('');
      fetchCategories();
      alert('Category created successfully!');
    } catch (error) {
      alert('Error: ' + (error.name?.[0] || 'Could not create category'));
    }
  };

  const handleCreateExpense = async (e) => {
    e.preventDefault();
    
    if (!newExpense.category || !newExpense.amount || !newExpense.expense_date) {
      alert('Please fill in all required fields');
      return;
    }

    if (parseFloat(newExpense.amount) <= 0) {
      alert('Amount must be greater than 0');
      return;
    }

    try {
      await apiCall(`${API_BASE}/expenses/`, {
        method: 'POST',
        body: JSON.stringify({
          category: parseInt(newExpense.category),
          amount: parseFloat(newExpense.amount),
          description: newExpense.description,
          expense_date: newExpense.expense_date
        })
      });
      setNewExpense({
        category: '',
        amount: '',
        description: '',
        expense_date: new Date().toISOString().split('T')[0]
      });
      await fetchExpenses();
      // Auto-refresh the report if it's currently displayed
      if (monthlyReport) {
        await fetchMonthlyReport();
      }
      alert('Expense added successfully!');
    } catch (error) {
      alert('Error adding expense. Please try again.');
    }
  };

  const handleDeleteExpense = async (id) => {
    if (!window.confirm('Delete this expense?')) return;
    
    try {
      await apiCall(`${API_BASE}/expenses/${id}/`, { method: 'DELETE' });
      await fetchExpenses();
      // Auto-refresh the report if it's currently displayed
      if (monthlyReport) {
        await fetchMonthlyReport();
      }
      alert('Expense deleted!');
    } catch (error) {
      alert('Error deleting expense');
    }
  };

  const handleEditExpense = (expense) => {
    setEditingExpense(expense.id);
    setEditFormData({
      category: expense.category,
      amount: expense.amount,
      description: expense.description || '',
      expense_date: expense.expense_date
    });
  };

  const handleCancelEdit = () => {
    setEditingExpense(null);
    setEditFormData({
      category: '',
      amount: '',
      description: '',
      expense_date: ''
    });
  };

  const handleUpdateExpense = async (id) => {
    if (!editFormData.category || !editFormData.amount || !editFormData.expense_date) {
      alert('Please fill in all required fields');
      return;
    }

    if (parseFloat(editFormData.amount) <= 0) {
      alert('Amount must be greater than 0');
      return;
    }

    try {
      await apiCall(`${API_BASE}/expenses/${id}/`, {
        method: 'PUT',
        body: JSON.stringify({
          category: parseInt(editFormData.category),
          amount: parseFloat(editFormData.amount),
          description: editFormData.description,
          expense_date: editFormData.expense_date
        })
      });
      setEditingExpense(null);
      setEditFormData({
        category: '',
        amount: '',
        description: '',
        expense_date: ''
      });
      await fetchExpenses();
      // Auto-refresh the report if it's currently displayed
      if (monthlyReport) {
        await fetchMonthlyReport();
      }
      alert('Expense updated successfully!');
    } catch (error) {
      alert('Error updating expense. Please try again.');
    }
  };

  const fetchMonthlyReport = async () => {
    try {
      const params = new URLSearchParams({
        year: reportFilters.year,
        month: reportFilters.month
      });
      const data = await apiCall(`${API_BASE}/reports/monthly_summary/?${params}`);
      setMonthlyReport(data);
    } catch (error) {
      alert('Error generating report');
    }
  };

  // Chart colors
  const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7c43', '#36a2eb', '#a78bfa', '#f472b6'];

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px', fontFamily: 'system-ui, -apple-system, sans-serif', background: '#f8f9fa', minHeight: '100vh' }}>
      
      {/* Header */}
      <div style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', padding: '30px', borderRadius: '12px', marginBottom: '30px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 style={{ color: 'white', margin: 0, fontSize: '28px', fontWeight: '600' }}>Smart Expense Tracker</h1>
            <p style={{ color: 'rgba(255,255,255,0.9)', margin: '8px 0 0 0', fontSize: '16px' }}>Welcome back, {user?.name}</p>
          </div>
          <button
            onClick={logout}
            style={{
              padding: '10px 24px',
              background: 'rgba(255,255,255,0.2)',
              color: 'white',
              border: '1px solid rgba(255,255,255,0.3)',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: '500',
              fontSize: '14px',
              backdropFilter: 'blur(10px)'
            }}
          >
            Logout
          </button>
        </div>
      </div>

      {/* Two Column Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '20px', marginBottom: '30px' }}>
        
        {/* Left Column - Add Category */}
        <div style={{ background: 'white', padding: '24px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.08)', height: 'fit-content' }}>
          <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', color: '#2d3748' }}>Add Category</h3>
          <form onSubmit={handleCreateCategory}>
            <input
              type="text"
              placeholder="Category name"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              required
              style={{ 
                width: '100%',
                padding: '12px',
                border: '2px solid #e2e8f0',
                borderRadius: '8px',
                fontSize: '14px',
                marginBottom: '12px',
                boxSizing: 'border-box',
                transition: 'border-color 0.2s'
              }}
            />
            <button 
              type="submit"
              style={{ 
                width: '100%',
                padding: '12px',
                background: '#48bb78',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: '500',
                fontSize: '14px'
              }}
            >
              Add Category
            </button>
          </form>
        </div>

        {/* Right Column - Add Expense */}
        <div style={{ background: 'white', padding: '24px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}>
          <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', color: '#2d3748' }}>Add Expense</h3>
          <form onSubmit={handleCreateExpense}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500', color: '#4a5568' }}>Category</label>
                <select
                  value={newExpense.category}
                  onChange={(e) => setNewExpense({...newExpense, category: e.target.value})}
                  required
                  style={{ 
                    width: '100%',
                    padding: '12px',
                    border: '2px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '14px',
                    backgroundColor: 'white',
                    boxSizing: 'border-box'
                  }}
                >
                  <option value="">Select category</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500', color: '#4a5568' }}>Amount ($)</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={newExpense.amount}
                  onChange={(e) => setNewExpense({...newExpense, amount: e.target.value})}
                  required
                  min="0.01"
                  style={{ 
                    width: '100%',
                    padding: '12px',
                    border: '2px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '14px',
                    boxSizing: 'border-box'
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '16px', marginBottom: '16px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500', color: '#4a5568' }}>Description</label>
                <input
                  type="text"
                  placeholder="Optional"
                  value={newExpense.description}
                  onChange={(e) => setNewExpense({...newExpense, description: e.target.value})}
                  style={{ 
                    width: '100%',
                    padding: '12px',
                    border: '2px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '14px',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500', color: '#4a5568' }}>Date</label>
                <input
                  type="date"
                  value={newExpense.expense_date}
                  onChange={(e) => setNewExpense({...newExpense, expense_date: e.target.value})}
                  required
                  style={{ 
                    width: '100%',
                    padding: '12px',
                    border: '2px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '14px',
                    boxSizing: 'border-box'
                  }}
                />
              </div>
            </div>

            <button 
              type="submit"
              style={{ 
                width: '100%',
                padding: '12px',
                background: '#4299e1',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: '500',
                fontSize: '14px'
              }}
            >
              Add Expense
            </button>
          </form>
        </div>
      </div>

      {/* Monthly Report */}
      <div style={{ background: 'white', padding: '24px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.08)', marginBottom: '30px' }}>
        <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', color: '#2d3748' }}>Monthly Report</h3>
        <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500', color: '#4a5568' }}>Year</label>
            <input
              type="number"
              value={reportFilters.year}
              onChange={(e) => setReportFilters({...reportFilters, year: parseInt(e.target.value) || new Date().getFullYear()})}
              style={{ padding: '10px', borderRadius: '8px', border: '2px solid #e2e8f0', width: '100px', fontSize: '14px' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500', color: '#4a5568' }}>Month</label>
            <select
              value={reportFilters.month}
              onChange={(e) => setReportFilters({...reportFilters, month: parseInt(e.target.value)})}
              style={{ padding: '10px', borderRadius: '8px', border: '2px solid #e2e8f0', fontSize: '14px' }}
            >
              {[...Array(12)].map((_, i) => (
                <option key={i+1} value={i+1}>
                  {new Date(2000, i).toLocaleString('default', { month: 'long' })}
                </option>
              ))}
            </select>
          </div>
          <button 
            onClick={fetchMonthlyReport}
            style={{ 
              padding: '10px 24px',
              background: '#9f7aea',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: '500',
              fontSize: '14px'
            }}
          >
            Generate Report
          </button>
        </div>

        {monthlyReport && (
          <div>
            <div style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', padding: '24px', borderRadius: '8px', marginBottom: '20px', textAlign: 'center' }}>
              <div style={{ fontSize: '14px', color: 'rgba(255,255,255,0.8)', marginBottom: '4px' }}>Total Expenses</div>
              <h2 style={{ margin: 0, color: 'white', fontSize: '36px', fontWeight: '600' }}>
                ${monthlyReport.total_expenses}
              </h2>
            </div>

            {monthlyReport.expenses_by_category.length > 0 ? (
              <>
                {/* Charts Section */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '30px' }}>
                  {/* Pie Chart */}
                  <div style={{ background: '#f7fafc', padding: '20px', borderRadius: '8px' }}>
                    <h4 style={{ margin: '0 0 16px 0', fontSize: '16px', color: '#2d3748', textAlign: 'center' }}>
                      Expense Distribution
                    </h4>
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={monthlyReport.expenses_by_category.map(item => ({
                            ...item,
                            total_amount: parseFloat(item.total_amount)
                          }))}
                          dataKey="total_amount"
                          nameKey="category_name"
                          cx="50%"
                          cy="50%"
                          outerRadius={80}
                          fill="#8884d8"
                          label={({name, percent}) => `${name}: ${(percent * 100).toFixed(0)}%`}
                        >
                          {monthlyReport.expenses_by_category.map((entry, index) => (
                            <Cell 
                              key={`cell-${index}`} 
                              fill={COLORS[index % COLORS.length]} 
                            />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => `${value.toFixed(2)}`} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Bar Chart */}
                  <div style={{ background: '#f7fafc', padding: '20px', borderRadius: '8px' }}>
                    <h4 style={{ margin: '0 0 16px 0', fontSize: '16px', color: '#2d3748', textAlign: 'center' }}>
                      Category Comparison
                    </h4>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={monthlyReport.expenses_by_category.map(item => ({
                        ...item,
                        total_amount: parseFloat(item.total_amount)
                      }))}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis 
                          dataKey="category_name" 
                          tick={{ fontSize: 12 }}
                          angle={-45}
                          textAnchor="end"
                          height={80}
                        />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip 
                          formatter={(value) => `${value.toFixed(2)}`}
                          contentStyle={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: '6px' }}
                        />
                        <Legend />
                        <Bar 
                          dataKey="total_amount" 
                          fill="#82ca9d"
                          name="Amount ($)"
                          radius={[8, 8, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Table */}
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: '#f7fafc', borderBottom: '2px solid #e2e8f0' }}>
                      <th style={{ padding: '12px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#4a5568' }}>Category</th>
                      <th style={{ padding: '12px', textAlign: 'right', fontSize: '13px', fontWeight: '600', color: '#4a5568' }}>Amount</th>
                      <th style={{ padding: '12px', textAlign: 'right', fontSize: '13px', fontWeight: '600', color: '#4a5568' }}>Percentage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyReport.expenses_by_category.map((item, idx) => {
                      const percentage = (parseFloat(item.total_amount) / parseFloat(monthlyReport.total_expenses) * 100).toFixed(1);
                      return (
                        <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                          <td style={{ padding: '12px', fontSize: '14px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <div 
                                style={{ 
                                  width: '12px', 
                                  height: '12px', 
                                  borderRadius: '3px', 
                                  background: COLORS[idx % COLORS.length] 
                                }}
                              />
                              {item.category_name}
                            </div>
                          </td>
                          <td style={{ padding: '12px', textAlign: 'right', fontWeight: '600', fontSize: '14px' }}>
                            ${item.total_amount}
                          </td>
                          <td style={{ padding: '12px', textAlign: 'right', fontSize: '14px', color: '#718096' }}>
                            {percentage}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </>
            ) : (
              <p style={{ textAlign: 'center', color: '#a0aec0', padding: '20px' }}>No expenses for this month</p>
            )}
          </div>
        )}
      </div>

      {/* Expense History */}
      <div style={{ background: 'white', padding: '24px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}>
        <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', color: '#2d3748' }}>Expense History</h3>
        {expenses.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f7fafc', borderBottom: '2px solid #e2e8f0' }}>
                  <th style={{ padding: '12px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#4a5568' }}>Date</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#4a5568' }}>Category</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#4a5568' }}>Description</th>
                  <th style={{ padding: '12px', textAlign: 'right', fontSize: '13px', fontWeight: '600', color: '#4a5568' }}>Amount</th>
                  <th style={{ padding: '12px', textAlign: 'center', fontSize: '13px', fontWeight: '600', color: '#4a5568' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {expenses.map(expense => (
                  <tr key={expense.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                    {editingExpense === expense.id ? (
                      // Edit Mode
                      <>
                        <td style={{ padding: '12px' }}>
                          <input
                            type="date"
                            value={editFormData.expense_date}
                            onChange={(e) => setEditFormData({...editFormData, expense_date: e.target.value})}
                            required
                            style={{ 
                              width: '100%',
                              padding: '8px',
                              border: '2px solid #4299e1',
                              borderRadius: '6px',
                              fontSize: '13px',
                              boxSizing: 'border-box'
                            }}
                          />
                        </td>
                        <td style={{ padding: '12px' }}>
                          <select
                            value={editFormData.category}
                            onChange={(e) => setEditFormData({...editFormData, category: e.target.value})}
                            required
                            style={{ 
                              width: '100%',
                              padding: '8px',
                              border: '2px solid #4299e1',
                              borderRadius: '6px',
                              fontSize: '13px',
                              backgroundColor: 'white',
                              boxSizing: 'border-box'
                            }}
                          >
                            <option value="">Select category</option>
                            {categories.map(cat => (
                              <option key={cat.id} value={cat.id}>{cat.name}</option>
                            ))}
                          </select>
                        </td>
                        <td style={{ padding: '12px' }}>
                          <input
                            type="text"
                            placeholder="Description"
                            value={editFormData.description}
                            onChange={(e) => setEditFormData({...editFormData, description: e.target.value})}
                            style={{ 
                              width: '100%',
                              padding: '8px',
                              border: '2px solid #4299e1',
                              borderRadius: '6px',
                              fontSize: '13px',
                              boxSizing: 'border-box'
                            }}
                          />
                        </td>
                        <td style={{ padding: '12px' }}>
                          <input
                            type="number"
                            step="0.01"
                            placeholder="0.00"
                            value={editFormData.amount}
                            onChange={(e) => setEditFormData({...editFormData, amount: e.target.value})}
                            required
                            min="0.01"
                            style={{ 
                              width: '100%',
                              padding: '8px',
                              border: '2px solid #4299e1',
                              borderRadius: '6px',
                              fontSize: '13px',
                              textAlign: 'right',
                              boxSizing: 'border-box'
                            }}
                          />
                        </td>
                        <td style={{ padding: '12px', textAlign: 'center' }}>
                          <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                            <button 
                              onClick={() => handleUpdateExpense(expense.id)}
                              style={{ 
                                padding: '6px 16px',
                                background: '#48bb78',
                                color: 'white',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '13px',
                                fontWeight: '500'
                              }}
                            >
                              Save
                            </button>
                            <button 
                              onClick={handleCancelEdit}
                              style={{ 
                                padding: '6px 16px',
                                background: '#a0aec0',
                                color: 'white',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '13px',
                                fontWeight: '500'
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        </td>
                      </>
                    ) : (
                      // View Mode
                      <>
                        <td style={{ padding: '12px', fontSize: '14px' }}>{expense.expense_date}</td>
                        <td style={{ padding: '12px', fontSize: '14px' }}>{expense.category_name}</td>
                        <td style={{ padding: '12px', fontSize: '14px', color: '#718096' }}>{expense.description || '-'}</td>
                        <td style={{ padding: '12px', textAlign: 'right', fontWeight: '600', fontSize: '14px' }}>
                          ${parseFloat(expense.amount).toFixed(2)}
                        </td>
                        <td style={{ padding: '12px', textAlign: 'center' }}>
                          <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                            <button 
                              onClick={() => handleEditExpense(expense)}
                              style={{ 
                                padding: '6px 16px',
                                background: '#4299e1',
                                color: 'white',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '13px',
                                fontWeight: '500'
                              }}
                            >
                              Edit
                            </button>
                            <button 
                              onClick={() => handleDeleteExpense(expense.id)}
                              style={{ 
                                padding: '6px 16px',
                                background: '#fc8181',
                                color: 'white',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '13px',
                                fontWeight: '500'
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '40px', color: '#a0aec0' }}>
            <p style={{ fontSize: '16px', margin: 0 }}>No expenses yet</p>
            <p style={{ fontSize: '14px', margin: '8px 0 0 0' }}>Add your first expense above</p>
          </div>
        )}
      </div>
    </div>
  );
}