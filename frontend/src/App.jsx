import React, { useState } from 'react';
import { AuthProvider, useAuth } from './AuthContext';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';

function AppContent() {
  const { user, loading } = useAuth();
  const [showLogin, setShowLogin] = useState(true);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <h2>Loading...</h2>
      </div>
    );
  }

  if (!user) {
    return (
      <div style={{ minHeight: '100vh', background: '#ecf0f1' }}>
        <div style={{ textAlign: 'center', padding: '30px 20px 10px 20px' }}>
          <h1 style={{ fontSize: '2.5rem', color: '#2c3e50', margin: 0 }}>
            💰 Smart Expense Tracker
          </h1>
          <p style={{ color: '#7f8c8d', fontSize: '1.1rem' }}>
            Track your expenses with ease
          </p>
        </div>

        {showLogin ? (
          <Login onSwitchToRegister={() => setShowLogin(false)} />
        ) : (
          <Register onSwitchToLogin={() => setShowLogin(true)} />
        )}
      </div>
    );
  }

  return <Dashboard />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}