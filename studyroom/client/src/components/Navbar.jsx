import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="nav">
      <Link to={user ? '/' : '/login'} className="brand">StudyRoom</Link>
      {user ? (
        <nav>
          <NavLink to="/" end>Rooms</NavLink>
          <NavLink to="/history">My sessions</NavLink>
          <NavLink to="/demo">Demo room</NavLink>
          <span className="who">{user.name} <small>({user.role})</small></span>
          <button className="ghost" onClick={async () => { await logout(); navigate('/login'); }}>
            Log out
          </button>
        </nav>
      ) : (
        <nav>
          <NavLink to="/demo">Demo room</NavLink>
          <NavLink to="/login">Log in</NavLink>
          <NavLink to="/register">Sign up</NavLink>
        </nav>
      )}
    </header>
  );
}
