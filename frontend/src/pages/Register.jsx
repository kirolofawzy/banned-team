import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { Button } from '../components/ui/Button';

export const Register = () => {
  const [formData, setFormData] = useState({ id: '', name: '', password: '', role: 'employee' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    
    // Validate numeric ID before sending to server
    if (!/^\d+$/.test(formData.id)) {
      setError('Unique ID must contain only numbers.');
      return;
    }

    setIsLoading(true);
    
    try {
      const response = await axios.post('http://localhost:5000/api/auth/register', formData);
      setSuccess(response.data.message);
      setFormData({ id: '', name: '', password: '', role: 'employee' });
      
      // Delay redirect so user can read the "pending approval" message
      setTimeout(() => {
        navigate('/login');
      }, 4000);
      
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">Create Account</h1>
        <p className="auth-subtitle">Join the Room & Lecture Hall System</p>
        
        {error && <div className="error-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}
        
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label className="input-label" htmlFor="id">Numeric Unique ID</label>
            <input 
              type="text" 
              id="id"
              name="id" 
              className="input-field" 
              placeholder="e.g. 100452"
              value={formData.id}
              onChange={handleChange}
              required
            />
          </div>

          <div className="input-group">
            <label className="input-label" htmlFor="name">Full Name</label>
            <input 
              type="text" 
              id="name"
              name="name" 
              className="input-field" 
              placeholder="John Doe"
              value={formData.name}
              onChange={handleChange}
              required
            />
          </div>
          
          <div className="input-group">
            <label className="input-label" htmlFor="role">Role</label>
            <select 
              id="role"
              name="role" 
              className="input-field" 
              value={formData.role}
              onChange={handleChange}
              required
            >
              <option value="employee">Employee</option>
              <option value="secretary">Secretary</option>
            </select>
          </div>

          <div className="input-group">
            <label className="input-label" htmlFor="password">Password</label>
            <input 
              type="password" 
              id="password"
              name="password" 
              className="input-field" 
              placeholder="••••••••"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>
          
          <Button type="submit" isLoading={isLoading}>
            Submit Request
          </Button>
        </form>
        
        <p className="text-center">
          Already have an account? <Link to="/login" className="auth-link">Sign in</Link>
        </p>
      </div>
    </div>
  );
};
