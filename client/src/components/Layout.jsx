import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import { Home, FolderTree, LogOut, Upload } from 'lucide-react';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>刷题平台</h2>
        </div>
        <nav className="sidebar-nav">
          <NavLink to="/" end>
            <Home size={18} /> 首页
          </NavLink>
          <NavLink to="/tree">
            <FolderTree size={18} /> 题库管理
          </NavLink>
        </nav>
        <div className="sidebar-footer">
          <div style={{ marginBottom: 8 }}>{user?.nickname || user?.username}</div>
          <button className="btn btn-sm btn-secondary" onClick={handleLogout}>
            <LogOut size={14} /> 退出登录
          </button>
        </div>
      </aside>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}