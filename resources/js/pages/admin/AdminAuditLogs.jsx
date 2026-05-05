import React, { useEffect, useState } from "react";
import API from "../../services/api";
import LoadingScreen from "../../components/ui/LoadingScreen";
import { ShieldAlert, Loader2, Activity, Search } from "lucide-react";

export default function AdminAuditLogs() {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");

    useEffect(() => {
        loadLogs();
    }, []);

    const loadLogs = () => {
        setLoading(true);
        API.get("/admin/dashboard/audit-logs")
            .then(res => setLogs(res.data))
            .catch(console.error)
            .finally(() => setLoading(false));
    };

    const formatDate = (d) =>
        new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });

    const filteredLogs = logs.filter(log => {
        const term = searchTerm.toLowerCase();
        return (
            log.action?.toLowerCase().includes(term) ||
            log.user?.name?.toLowerCase().includes(term) ||
            log.user?.email?.toLowerCase().includes(term) ||
            String(log.log_id || log.id).includes(term)
        );
    });

    return (
        <div className="admin-audit-page page-content-inner">
            <header className="admin-page-header">
                <div>
                    <h1 className="admin-page-title">Audit Logs</h1>
                    <p className="admin-page-subtitle">Track system events and user actions.</p>
                </div>
                <div className="ac-stats" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontWeight: '700' }}>
                    <ShieldAlert size={20} />
                    <span>{logs.length} System Events</span>
                </div>
            </header>

            <div className="ap-toolbar admin-card" style={{ display: 'flex', justifyContent: 'space-between', gap: '2rem', marginBottom: '2.5rem', padding: '1.25rem 1.5rem' }}>
                <div className="search-wrapper" style={{ flex: 1, maxWidth: '500px', position: 'relative' }}>
                    <Search className="search-icon" size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <input 
                        type="text" 
                        placeholder="Search logs by action, user or email..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="admin-input"
                        style={{ paddingLeft: '3rem' }}
                    />
                </div>
            </div>

            <div className="admin-table-container">
                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>Log ID</th>
                            <th>User</th>
                            <th>Action</th>
                            <th>Date & Time</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan="4" style={{ padding: '4rem', textAlign: 'center' }}><Loader2 className="animate-spin" /> Loading logs...</td></tr>
                        ) : filteredLogs.length > 0 ? (
                            filteredLogs.map(log => (
                                <tr key={log.log_id || log.id}>
                                    <td style={{ fontWeight: '800' }}>#{String(log.log_id || log.id).padStart(5, '0')}</td>
                                    <td>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                            <div style={{ width: '32px', height: '32px', background: '#f1f5f9', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '0.8rem' }}>
                                                {log.user?.name?.charAt(0)?.toUpperCase() || 'S'}
                                            </div>
                                            <div>
                                                <div style={{ fontWeight: '700', fontSize: '0.9rem' }}>{log.user?.name || 'System'}</div>
                                                <div style={{ fontSize: '0.75rem', color: 'var(--admin-muted)' }}>{log.user?.email || 'System Action'}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td style={{ fontWeight: '600', color: 'var(--admin-ink)' }}>{log.action}</td>
                                    <td style={{ color: 'var(--admin-muted)', fontSize: '0.85rem' }}>{formatDate(log.created_at)}</td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="4" style={{ padding: '4rem', textAlign: 'center', color: 'var(--admin-muted)' }}>
                                    <Activity size={44} strokeWidth={1.2} style={{ marginBottom: '1rem', opacity: 0.5 }} />
                                    <p>No audit logs found.</p>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

