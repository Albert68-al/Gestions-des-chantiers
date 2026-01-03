import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import {
    LayoutDashboard,
    HardHat,
    Building,
    DollarSign,
    ListChecks,
    Wrench,
    Moon,
    Sun,
    ChevronUp,
    TrendingUp,
    AlertCircle,
    User,
    FileText
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import api from '../api/axios';
import { motion } from 'framer-motion';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
    PointElement,
    LineElement,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    ArcElement,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend
);

type IconType = React.ComponentType<{ className?: string }>;

type NavItemProps = {
    to: string;
    icon: IconType;
    label: string;
    active: boolean;
};

type StatCardProps = {
    title: string;
    value: string | number;
    subValue: string;
    icon: IconType;
    color: string;
    trend?: boolean;
};

interface DashboardStats {
    totalSites: number;
    activeSites: number;
    budgetConsumed: number;
    totalBudget: number;
    totalExpenses: number;
    overdueTasks: number;
    monthlyData: {
        labels: string[];
        sites: number[];
        completed: number[];
    };
}

interface ChantierSummary {
    id: number;
    nom: string;
    statut: string;
    progression: number;
}

// Navigation Item Component
const NavItem = ({ to, icon: Icon, label, active }: NavItemProps) => (
    <Link to={to}>
        <div className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all duration-200 ${active
            ? 'bg-primary/10 text-primary font-semibold'
            : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
            }`}>
            <Icon className="h-4 w-4" />
            <span className="text-sm">{label}</span>
        </div>
    </Link>
);

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
    const { user, logout } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const location = useLocation();

    const navItems = [
        { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
        { to: '/sites', icon: Building, label: 'Sites' },
        { to: '/tasks', icon: ListChecks, label: 'Tasks' },
        { to: '/materiel', icon: Wrench, label: 'Materials' },
        { to: '/depenses', icon: DollarSign, label: 'Expenses' },
        { to: '/reports', icon: FileText, label: 'Reports' },
        { to: '/profile', icon: User, label: 'Profile' },
    ];

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-950 transition-colors duration-300">
            {/* Top Navigation */}
            <header className="sticky top-0 z-50 w-full bg-white dark:bg-slate-900 border-b dark:border-slate-800 shadow-sm">
                <div className="container mx-auto px-4 h-16 flex items-center justify-between">
                    <div className="flex items-center space-x-8">
                        <Link to="/" className="flex items-center space-x-2">
                            <div className="bg-primary/20 p-1.5 rounded-lg">
                                <HardHat className="h-6 w-6 text-primary" />
                            </div>
                            <span className="font-bold text-xl tracking-tight dark:text-white">ConstructPro</span>
                        </Link>

                        <nav className="hidden lg:flex items-center space-x-1">
                            {navItems.map((item) => (
                                <NavItem
                                    key={item.to}
                                    to={item.to}
                                    icon={item.icon}
                                    label={item.label}
                                    active={location.pathname === item.to}
                                />
                            ))}
                        </nav>
                    </div>

                    <div className="flex items-center space-x-4">
                        <button
                            onClick={toggleTheme}
                            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-500 dark:text-gray-400 transition-colors"
                        >
                            {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
                        </button>

                        <div className="h-8 w-px bg-gray-200 dark:bg-slate-800 mx-2" />

                        <div className="flex items-center space-x-3">
                            <div className="hidden md:block text-right">
                                <p className="text-sm font-semibold dark:text-white">{user?.nom}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">{user?.role?.replace('_', ' ')}</p>
                            </div>
                            <Button variant="ghost" className="p-1 h-auto" onClick={logout}>
                                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                                    {user?.nom?.charAt(0) || 'U'}
                                </div>
                            </Button>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="container mx-auto px-4 py-8">
                {children}
            </main>
        </div>
    );
};

const StatCard = ({ title, value, subValue, icon: Icon, color, trend }: StatCardProps) => (
    <Card className="overflow-hidden border-none shadow-md hover:shadow-lg transition-shadow dark:bg-slate-900">
        <CardContent className="p-6">
            <div className="flex justify-between items-start">
                <div>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</p>
                    <h3 className="text-2xl font-bold mt-1 dark:text-white">{value}</h3>
                    <div className="flex items-center mt-2 space-x-1">
                        {trend && <ChevronUp className="h-3 w-3 text-secondary" />}
                        <p className={`text-xs ${trend ? 'text-secondary font-medium' : 'text-gray-400'}`}>
                            {subValue}
                        </p>
                    </div>
                </div>
                <div className={`p-3 rounded-xl ${color} bg-opacity-20`}>
                    <Icon className={`h-6 w-6 ${color.replace('bg-', 'text-')}`} />
                </div>
            </div>
        </CardContent>
    </Card>
);

const ProgressBar = ({ label, percentage, status }: { label: string, percentage: number, status: string }) => {
    let statusClass = "text-blue-500 bg-blue-50 dark:bg-blue-900/20";
    if (status === 'Delayed') statusClass = "text-red-500 bg-red-50 dark:bg-red-900/20";
    if (status === 'Near Complete') statusClass = "text-emerald-500 bg-emerald-50 dark:bg-emerald-900/20";

    return (
        <div className="space-y-2">
            <div className="flex justify-between items-center text-sm">
                <span className="font-medium dark:text-gray-200">{label}</span>
                <div className="flex items-center space-x-3">
                    <span className="text-gray-500 dark:text-gray-400 font-bold">{percentage}%</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase transition-all duration-300 ${statusClass}`}>
                        {status}
                    </span>
                </div>
            </div>
            <div className="w-full h-2 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${percentage}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className={`h-full rounded-full ${status === 'Delayed' ? 'bg-red-500' : status === 'Near Complete' ? 'bg-emerald-500' : 'bg-primary'
                        }`}
                />
            </div>
        </div>
    );
};

const Dashboard = () => {
    const { theme } = useTheme();
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [chantiers, setChantiers] = useState<ChantierSummary[]>([]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [statsRes, chantiersRes] = await Promise.all([
                    api.get<DashboardStats>('/dashboard/stats'),
                    api.get<ChantierSummary[]>('/chantiers?limit=4')
                ]);
                setStats(statsRes.data);
                setChantiers(chantiersRes.data);
            } catch (e) {
                console.error(e);
            }
        };
        fetchData();
    }, []);

    if (!stats) {
        return (
            <div className="flex items-center justify-center h-96">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    const doughnutData = {
        labels: ['Used', 'Remaining'],
        datasets: [{
            data: stats ? [stats.budgetConsumed, 100 - stats.budgetConsumed] : [0, 100],
            backgroundColor: ['#0EA5E9', '#10B981'],
            borderWidth: 0,
            hoverOffset: 4
        }]
    };

    const barData = {
        labels: stats?.monthlyData.labels || ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        datasets: [
            {
                label: 'Sites',
                data: stats?.monthlyData.sites || [0, 0, 0, 0, 0, 0],
                backgroundColor: '#0EA5E9',
                borderRadius: 4,
            },
            {
                label: 'Completed',
                data: stats?.monthlyData.completed || [0, 0, 0, 0, 0, 0],
                backgroundColor: '#10B981',
                borderRadius: 4,
            }
        ]
    };

    const chartOptions = {
        responsive: true,
        plugins: {
            legend: {
                display: true,
                position: 'bottom' as const,
                labels: {
                    color: theme === 'dark' ? '#94A3B8' : '#64748B',
                    usePointStyle: true,
                    padding: 20
                }
            },
        },
        scales: {
            y: {
                beginAtZero: true,
                grid: {
                    color: theme === 'dark' ? '#1E293B' : '#F1F5F9'
                },
                ticks: {
                    color: theme === 'dark' ? '#94A3B8' : '#64748B'
                }
            },
            x: {
                grid: {
                    display: false
                },
                ticks: {
                    color: theme === 'dark' ? '#94A3B8' : '#64748B'
                }
            }
        }
    };

    return (
        <div className="space-y-8 max-w-7xl mx-auto">
            <header>
                <h1 className="text-3xl font-bold tracking-tight dark:text-white">Dashboard</h1>
                <p className="text-gray-500 dark:text-gray-400 mt-1">Welcome back! Here's your construction overview</p>
            </header>

            {/* Stats Grid */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    title="Total Sites"
                    value={stats.totalSites}
                    subValue="+3 this month"
                    icon={Building}
                    color="bg-primary"
                    trend={true}
                />
                <StatCard
                    title="Active Sites"
                    value={stats.activeSites}
                    subValue="Currently running"
                    icon={TrendingUp}
                    color="bg-secondary"
                />
                <StatCard
                    title="Budget Consumed"
                    value={`${stats.budgetConsumed}%`}
                    subValue="$1.3M of $2M"
                    icon={DollarSign}
                    color="bg-accent"
                />
                <StatCard
                    title="Overdue Tasks"
                    value={stats.overdueTasks}
                    subValue="Needs attention"
                    icon={AlertCircle}
                    color="bg-red-500"
                />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                {/* Budget Distribution */}
                <Card className="border-none shadow-md transition-all dark:bg-slate-900">
                    <CardHeader>
                        <CardTitle className="text-lg font-bold dark:text-white">Budget Distribution</CardTitle>
                    </CardHeader>
                    <CardContent className="pb-8">
                        <div className="h-[250px] flex items-center justify-center relative">
                            <Doughnut
                                data={doughnutData}
                                options={{
                                    cutout: '75%',
                                    plugins: { legend: { display: false } }
                                }}
                            />
                            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                <span className="text-4xl font-bold dark:text-white">{stats.budgetConsumed}%</span>
                                <span className="text-sm text-gray-400">Used</span>
                            </div>
                        </div>
                        <div className="flex justify-center space-x-12 mt-6">
                            <div className="flex items-center space-x-2">
                                <div className="h-3 w-3 rounded-full bg-primary" />
                                <span className="text-sm font-medium dark:text-gray-300">Used: 65%</span>
                            </div>
                            <div className="flex items-center space-x-2">
                                <div className="h-3 w-3 rounded-full bg-secondary" />
                                <span className="text-sm font-medium dark:text-gray-300">Remaining: 35%</span>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Monthly Overview */}
                <Card className="border-none shadow-md transition-all dark:bg-slate-900">
                    <CardHeader>
                        <CardTitle className="text-lg font-bold dark:text-white">Monthly Overview</CardTitle>
                    </CardHeader>
                    <CardContent className="pb-8">
                        <div className="h-[280px]">
                            <Bar data={barData} options={chartOptions} />
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Active Construction Sites */}
            <Card className="border-none shadow-md transition-all dark:bg-slate-900 overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-lg font-bold dark:text-white">Active Construction Sites</CardTitle>
                    <Button variant="ghost" size="sm" className="text-primary hover:bg-primary/5" asChild>
                        <Link to="/sites">View All</Link>
                    </Button>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="divide-y dark:divide-slate-800">
                        {chantiers.map((c) => (
                            <div key={c.id} className="px-6 py-6 hover:bg-gray-50/50 dark:hover:bg-slate-800/30 transition-colors">
                                <ProgressBar label={c.nom} percentage={c.progression} status={c.statut === 'en_cours' ? 'In Progress' : c.statut === 'termine' ? 'Near Complete' : 'Delayed'} />
                            </div>
                        ))}
                        {chantiers.length === 0 && (
                            <div className="p-12 text-center text-gray-500">Aucun chantier actif.</div>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

export default function DashboardHelper() {
    return (
        <DashboardLayout>
            <Dashboard />
        </DashboardLayout>
    );
}

export { DashboardLayout };
