import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';

export const Dashboard = () => {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [rooms, setRooms] = useState([]);
    const [myBookings, setMyBookings] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [selectedDate, setSelectedDate] = useState('');
    
    // Form State
    const [formData, setFormData] = useState({
        roomId: '',
        timeSlot: '09:00-10:00',
    });
    
    // Variable Form State
    const [metaData, setMetaData] = useState({
        purpose: '',
        eventManagerName: '',
        eventManagerJob: '',
        eventManagerMobile: '',
        reqLaptop: false,
        reqVideoConf: false,
        reqMicrophones: false,
        micQuantity: 1
    });

    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        const u = localStorage.getItem('user');
        const token = localStorage.getItem('token');
        if (!u || !token) {
            navigate('/login');
            return;
        }
        setUser(JSON.parse(u));
        
        // Fetch Rooms & Bookings
        const fetchData = async () => {
            try {
                const cfg = { headers: { Authorization: `Bearer ${token}` } };
                const roomRes = await axios.get('http://localhost:5000/api/rooms', cfg);
                setRooms(roomRes.data);
                
                const bookRes = await axios.get('http://localhost:5000/api/bookings/my', cfg);
                setMyBookings(bookRes.data);
            } catch (err) {
                console.error(err);
            }
        };
        fetchData();
    }, [navigate]);

    const handleLogout = () => {
        localStorage.clear();
        navigate('/login');
    };

    const getNextDays = (num) => {
        const days = [];
        for (let i = 0; i < num; i++) {
            const d = new Date();
            d.setDate(d.getDate() + i);
            days.push(d.toISOString().split('T')[0]);
        }
        return days;
    };
    
    const next7Days = getNextDays(7);

    const checkStatusForDate = (date) => {
        const bk = myBookings.find(b => b.date === date);
        if (bk) return bk.status;
        return 'not_registered';
    };

    const handleOpenForm = (date) => {
        setSelectedDate(date);
        setError('');
        setSuccess('');
        setShowForm(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');
        setSuccess('');

        const token = localStorage.getItem('token');
        const cfg = { headers: { Authorization: `Bearer ${token}` } };

        const selectedRoom = rooms.find(r => r.id === formData.roomId);
        if (!selectedRoom) {
            setError('Please select a valid room.');
            setIsLoading(false);
            return;
        }

        const payload = {
            roomId: formData.roomId,
            date: selectedDate,
            timeSlot: formData.timeSlot
        };

        if (selectedRoom.type === 'variable') {
            payload.metadata = metaData;
        }

        try {
            const res = await axios.post('http://localhost:5000/api/bookings', payload, cfg);
            setSuccess(res.data.message);
            // refresh
            const bookRes = await axios.get('http://localhost:5000/api/bookings/my', cfg);
            setMyBookings(bookRes.data);
            setTimeout(() => setShowForm(false), 2000);
        } catch (err) {
            setError(err.response?.data?.error || 'Booking failed.');
        } finally {
            setIsLoading(false);
        }
    };

    if (!user) return null;

    const selectedRoomDetails = rooms.find(r => r.id === formData.roomId);
    const isVariable = selectedRoomDetails?.type === 'variable';

    return (
        <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h1 className="auth-title" style={{ fontSize: '1.8rem', margin: 0 }}>Dashboard</h1>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <span style={{ color: 'var(--text-muted)' }}>{user.name} ({user.role})</span>
                    <button onClick={handleLogout} className="btn-primary" style={{ padding: '0.5rem 1rem', width: 'auto' }}>Logout</button>
                </div>
            </div>

            <div className="auth-card" style={{ maxWidth: '100%', marginBottom: '2rem' }}>
                <h2 style={{ marginBottom: '1.5rem', fontWeight: 600 }}>Schedule Tracker (Next 7 Days)</h2>
                
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                        <tr style={{ borderBottom: '1px solid var(--panel-border)' }}>
                            <th style={{ padding: '1rem' }}>Date</th>
                            <th style={{ padding: '1rem' }}>Status</th>
                            <th style={{ padding: '1rem' }}>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {next7Days.map(date => {
                            const status = checkStatusForDate(date);
                            const isRegistered = status !== 'not_registered';
                            
                            return (
                                <tr key={date} style={{ borderBottom: '1px solid var(--panel-border)' }}>
                                    <td style={{ padding: '1rem' }}>{date}</td>
                                    <td style={{ padding: '1rem' }}>
                                        <span style={{ 
                                            padding: '4px 8px', 
                                            borderRadius: '6px', 
                                            fontSize: '0.85rem',
                                            background: isRegistered ? 'rgba(59, 130, 246, 0.2)' : 'rgba(156, 163, 175, 0.1)',
                                            color: isRegistered ? '#93c5fd' : 'var(--text-muted)'
                                        }}>
                                            {status.replace('_', ' ').toUpperCase()}
                                        </span>
                                    </td>
                                    <td style={{ padding: '1rem' }}>
                                        {!isRegistered ? (
                                            <Button style={{ padding: '0.5rem', width: '120px' }} onClick={() => handleOpenForm(date)}>
                                                Register
                                            </Button>
                                        ) : (
                                            <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>--</span>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {showForm && (
                <div className="auth-card" style={{ maxWidth: '800px', margin: '0 auto', animation: 'slideUp 0.3s' }}>
                    <h2 style={{ marginBottom: '1.5rem', fontWeight: 600 }}>Create Request for {selectedDate}</h2>
                    {error && <div className="error-message">{error}</div>}
                    {success && <div className="success-message">{success}</div>}
                    
                    <form onSubmit={handleSubmit}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                            <div className="input-group">
                                <label className="input-label">Room</label>
                                <select 
                                    className="input-field" 
                                    value={formData.roomId} 
                                    onChange={(e) => setFormData({...formData, roomId: e.target.value})}
                                    required
                                >
                                    <option value="" disabled>Select Room</option>
                                    {rooms.map(r => (
                                        <option key={r.id} value={r.id}>{r.name} ({r.type})</option>
                                    ))}
                                </select>
                            </div>
                            
                            <div className="input-group">
                                <label className="input-label">Time Slot</label>
                                <select 
                                    className="input-field" 
                                    value={formData.timeSlot} 
                                    onChange={(e) => setFormData({...formData, timeSlot: e.target.value})}
                                >
                                    <option value="09:00-10:00">09:00 - 10:00</option>
                                    <option value="10:00-11:00">10:00 - 11:00</option>
                                    <option value="11:00-12:00">11:00 - 12:00</option>
                                    <option value="13:00-14:00">13:00 - 14:00</option>
                                    <option value="14:00-15:00">14:00 - 15:00</option>
                                </select>
                            </div>
                        </div>

                        {/* VARIABLE ROOM FORM EXPANSION */}
                        {isVariable && (
                            <div style={{ borderLeft: '3px solid var(--primary-color)', paddingLeft: '1rem', marginTop: '1rem', marginBottom: '1.5rem' }}>
                                <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>Supplemental Event Details (Required)</h3>
                                
                                <div className="input-group">
                                    <label className="input-label">Purpose of Use</label>
                                    <textarea 
                                        className="input-field" 
                                        rows="2"
                                        required
                                        value={metaData.purpose}
                                        onChange={e => setMetaData({...metaData, purpose: e.target.value})}
                                    />
                                </div>
                                
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                                    <div className="input-group">
                                        <label className="input-label">Manager Name</label>
                                        <input type="text" className="input-field" required 
                                            value={metaData.eventManagerName} onChange={e => setMetaData({...metaData, eventManagerName: e.target.value})} />
                                    </div>
                                    <div className="input-group">
                                        <label className="input-label">Job Title</label>
                                        <input type="text" className="input-field" required 
                                            value={metaData.eventManagerJob} onChange={e => setMetaData({...metaData, eventManagerJob: e.target.value})} />
                                    </div>
                                    <div className="input-group">
                                        <label className="input-label">Mobile</label>
                                        <input type="text" className="input-field" required 
                                            value={metaData.eventManagerMobile} onChange={e => setMetaData({...metaData, eventManagerMobile: e.target.value})} />
                                    </div>
                                </div>

                                <div style={{ marginTop: '1rem' }}>
                                    <label className="input-label">Tech Requirements</label>
                                    <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                                            <input type="checkbox" checked={metaData.reqLaptop} onChange={e => setMetaData({...metaData, reqLaptop: e.target.checked})} /> Laptop
                                        </label>
                                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                                            <input type="checkbox" checked={metaData.reqVideoConf} onChange={e => setMetaData({...metaData, reqVideoConf: e.target.checked})} /> Video Conference
                                        </label>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                            <label style={{ cursor: 'pointer' }}>
                                                <input type="checkbox" checked={metaData.reqMicrophones} onChange={e => setMetaData({...metaData, reqMicrophones: e.target.checked})} /> Mics
                                            </label>
                                            {metaData.reqMicrophones && (
                                                <input type="number" min="1" max="10" className="input-field" style={{ width: '60px', padding: '0.2rem 0.5rem' }} value={metaData.micQuantity} onChange={e => setMetaData({...metaData, micQuantity: e.target.value})} />
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                            <Button type="button" onClick={() => setShowForm(false)} style={{ background: 'transparent', border: '1px solid var(--panel-border)' }}>
                                Cancel
                            </Button>
                            <Button type="submit" isLoading={isLoading}>
                                Submit Booking Request
                            </Button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
};
