import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Toaster } from 'react-hot-toast';
import LoginPage from './pages/Login';
import RegisterPage from './pages/Register';
import DashboardHelper from './pages/DashboardHelper';
import SiteList from './pages/SiteList';
import SiteDetail from './pages/SiteDetail';
import PrivateRoute from './components/PrivateRoute';
import TaskManager from './pages/TaskManager';
import Profile from './pages/Profile';
import MaterielManager from './pages/MaterielManager';
import DepensesManager from './pages/DepensesManager';
import ReportsManager from './pages/ReportsManager';

function App() {
    return (
        <Router>
            <ThemeProvider>
                <AuthProvider>
                    <Toaster
                        position="top-right"
                        toastOptions={{
                            className: 'dark:bg-slate-800 dark:text-white',
                            duration: 4000,
                        }}
                    />
                    <div className="min-h-screen bg-gray-50 dark:bg-slate-900 transition-colors duration-300">
                        <Routes>
                            <Route path="/login" element={<LoginPage />} />
                            <Route path="/register" element={<RegisterPage />} />

                            {/* Protected Routes */}
                            <Route element={<PrivateRoute />}>
                                {/* DashboardHelper will dispatch to role specific dashboards if needed, or just show the main one */}
                                <Route path="/" element={<DashboardHelper />} />
                                <Route path="/sites" element={<SiteList />} />
                                <Route path="/sites/:id" element={<SiteDetail />} />
                                <Route path="/tasks" element={<TaskManager />} />
                                <Route path="/materiel" element={<MaterielManager />} />
                                <Route path="/depenses" element={<DepensesManager />} />
                                <Route path="/reports" element={<ReportsManager />} />
                                <Route path="/profile" element={<Profile />} />
                            </Route>

                            <Route path="*" element={<Navigate to="/" replace />} />
                        </Routes>
                    </div>
                </AuthProvider>
            </ThemeProvider>
        </Router>
    );
}

export default App;
