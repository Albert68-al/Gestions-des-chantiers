import React, { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { DashboardLayout } from './DashboardHelper';
import api from '../api/axios';
import { Link } from 'react-router-dom';
import {
    Trash2, Edit2, Plus,
    X, Building, TrendingUp, DollarSign, AlertCircle,
    PieChart, BarChart3, ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { showSuccess, showError } from '../utils/toast';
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
    LineElement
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

interface Chantier {
    id: number;
    nom: string;
    localisation: string;
    statut: string;
    progression: number;
    date_debut: string;
    budget_total: number;
}

type IconType = React.ComponentType<{ className?: string }>;

type StatCardProps = {
    title: string;
    value: string | number;
    subValue: string;
    icon: IconType;
    color: string;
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

const StatCard = ({ title, value, subValue, icon: Icon, color }: StatCardProps) => (
    <Card className="overflow-hidden border-none shadow-md hover:shadow-lg transition-shadow dark:bg-slate-900">
        <CardContent className="p-6">
            <div className="flex justify-between items-start">
                <div>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</p>
                    <h3 className="text-2xl font-bold mt-1 dark:text-white">{value}</h3>
                    <p className="text-xs text-gray-400 mt-2 font-medium">
                        {subValue}
                    </p>
                </div>
                <div className={`p-3 rounded-xl ${color} bg-opacity-20`}>
                    <Icon className={`h-6 w-6 ${color.replace('bg-', 'text-')}`} />
                </div>
            </div>
        </CardContent>
    </Card>
);

const ProgressBarItem = ({ label, percentage, status, id, onEdit, onDelete }: {
    label: string,
    percentage: number,
    status: string,
    id: number,
    onEdit: () => void,
    onDelete: () => void
}) => {
    let statusColor = "text-blue-500 bg-blue-50 dark:bg-blue-900/20";
    let barColor = "bg-primary";

    if (status === 'suspendu') {
        statusColor = "text-red-500 bg-red-50 dark:bg-red-900/20";
        barColor = "bg-red-500";
    } else if (status === 'termine') {
        statusColor = "text-emerald-500 bg-emerald-50 dark:bg-emerald-900/20";
        barColor = "bg-emerald-500";
    }

    return (
        <div className="group relative py-6 px-6 hover:bg-gray-50/50 dark:hover:bg-slate-800/30 transition-all">
            <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-3">
                    <Link to={`/sites/${id}`} className="font-bold text-lg dark:text-white hover:text-primary transition-colors">
                        {label}
                    </Link>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${statusColor}`}>
                        {status.replace('_', ' ')}
                    </span>
                </div>
                <div className="flex items-center gap-4">
                    <span className="text-sm font-extrabold dark:text-white">{percentage}%</span>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="sm" onClick={onEdit} className="h-8 w-8 p-0 text-blue-500">
                            <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={onDelete} className="h-8 w-8 p-0 text-red-500">
                            <Trash2 className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" asChild className="h-8 w-8 p-0">
                            <Link to={`/sites/${id}`}>
                                <ChevronRight className="h-4 w-4" />
                            </Link>
                        </Button>
                    </div>
                </div>
            </div>
            <div className="w-full h-2.5 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${percentage}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className={`h-full rounded-full ${barColor}`}
                />
            </div>
        </div>
    );
};

const SiteList = () => {
    const [chantiers, setChantiers] = useState<Chantier[]>([]);
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);

    const [formData, setFormData] = useState({
        nom: '',
        localisation: '',
        date_debut: '',
        budget_total: '',
        statut: 'planifie',
        progression: 0
    });

    const fetchData = async () => {
        try {
            const [chantiersRes, statsRes] = await Promise.all([
                api.get('/chantiers'),
                api.get('/dashboard/stats')
            ]);
            setChantiers(chantiersRes.data);
            setStats(statsRes.data);
        } catch (e) {
            console.error(e);
            showError('Erreur lors du chargement des données');
        } finally {
            // Loading finished
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const dataToSubmit = {
                ...formData,
                budget_total: parseFloat(formData.budget_total),
                progression: Number(formData.progression),
                date_debut: new Date(formData.date_debut).toISOString()
            };

            if (editingId) {
                await api.patch(`/chantiers/${editingId}`, dataToSubmit);
            } else {
                await api.post('/chantiers/', dataToSubmit);
            }

            setShowForm(false);
            setEditingId(null);
            setFormData({
                nom: '', localisation: '', date_debut: '',
                budget_total: '', statut: 'planifie', progression: 0
            });
            fetchData();
            showSuccess(editingId ? 'Chantier modifié' : 'Chantier créé');
        } catch (error) {
            console.error(error);
            showError('Erreur lors de l\'enregistrement');
        }
    };

    const handleDelete = async (id: number) => {
        if (!window.confirm('Supprimer ce chantier ?')) return;
        try {
            await api.delete(`/chantiers/${id}`);
            fetchData();
            showSuccess('Chantier supprimé');
        } catch (e) {
            console.error(e);
            showError('Erreur lors de la suppression');
        }
    };

    const handleEdit = (chantier: Chantier) => {
        setFormData({
            nom: chantier.nom,
            localisation: chantier.localisation,
            date_debut: chantier.date_debut.split('T')[0],
            budget_total: chantier.budget_total.toString(),
            statut: chantier.statut,
            progression: chantier.progression
        });
        setEditingId(chantier.id);
        setShowForm(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const doughnutData = {
        labels: ['Used', 'Remaining'],
        datasets: [{
            data: [stats?.budgetConsumed || 0, 100 - (stats?.budgetConsumed || 0)],
            backgroundColor: ['#3b82f6', '#10b981'],
            borderWidth: 0,
            hoverOffset: 4
        }]
    };

    const barData = {
        labels: stats?.monthlyData.labels || [],
        datasets: [
            {
                label: 'Sites',
                data: stats?.monthlyData.sites || [],
                backgroundColor: '#3b82f6',
                borderRadius: 4,
            },
            {
                label: 'Completed',
                data: stats?.monthlyData.completed || [],
                backgroundColor: '#10b981',
                borderRadius: 4,
            }
        ]
    };

    return (
        <DashboardLayout>
            <div className="space-y-8 max-w-7xl mx-auto">
                <header className="flex justify-between items-start">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight dark:text-white">Dashboard Chantiers</h1>
                        <p className="text-gray-500 dark:text-gray-400 mt-1">Gérez et suivez l'avancement global de vos projets</p>
                    </div>
                    <Button onClick={() => setShowForm(!showForm)} className="shadow-lg shadow-primary/20">
                        {showForm ? <X className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
                        {showForm ? 'Annuler' : 'Nouveau Chantier'}
                    </Button>
                </header>

                {/* Stats Grid */}
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                        title="Total Sites"
                        value={stats?.totalSites || 0}
                        subValue="+2 this month"
                        icon={Building}
                        color="bg-blue-500"
                    />
                    <StatCard
                        title="Active Sites"
                        value={stats?.activeSites || 0}
                        subValue="Currently running"
                        icon={TrendingUp}
                        color="bg-emerald-500"
                    />
                    <StatCard
                        title="Budget Consumed"
                        value={`${stats?.budgetConsumed || 0}%`}
                        subValue={`${(stats?.totalExpenses || 0).toLocaleString()}€ of ${(stats?.totalBudget || 0).toLocaleString()}€`}
                        icon={DollarSign}
                        color="bg-orange-500"
                    />
                    <StatCard
                        title="Overdue Tasks"
                        value={stats?.overdueTasks || 0}
                        subValue="Needs immediate attention"
                        icon={AlertCircle}
                        color="bg-red-500"
                    />
                </div>

                <AnimatePresence>
                    {showForm && (
                        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
                            <Card className="dark:bg-slate-900 border-none shadow-xl">
                                <CardHeader>
                                    <CardTitle className="dark:text-white">{editingId ? 'Modifier le chantier' : 'Nouveau Chantier'}</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium dark:text-gray-200">Nom</label>
                                            <Input value={formData.nom} onChange={e => setFormData({ ...formData, nom: e.target.value })} required />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium dark:text-gray-200">Localisation</label>
                                            <Input value={formData.localisation} onChange={e => setFormData({ ...formData, localisation: e.target.value })} required />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium dark:text-gray-200">Budget (€)</label>
                                            <Input type="number" value={formData.budget_total} onChange={e => setFormData({ ...formData, budget_total: e.target.value })} required />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium dark:text-gray-200">Date de début</label>
                                            <Input type="date" value={formData.date_debut} onChange={e => setFormData({ ...formData, date_debut: e.target.value })} required />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium dark:text-gray-200">Statut</label>
                                            <select className="flex h-10 w-full rounded-md border border-input bg-background dark:bg-slate-800 dark:border-slate-700 dark:text-white px-3 py-2 text-sm"
                                                value={formData.statut} onChange={e => setFormData({ ...formData, statut: e.target.value })}>
                                                <option value="planifie">Planifié</option>
                                                <option value="en_cours">En Cours</option>
                                                <option value="termine">Terminé</option>
                                                <option value="suspendu">Suspendu</option>
                                            </select>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium dark:text-gray-200">Progression (%)</label>
                                            <Input type="number" value={formData.progression} onChange={e => setFormData({ ...formData, progression: Number(e.target.value) })} />
                                        </div>
                                        <div className="md:col-span-3">
                                            <Button type="submit" className="w-full">{editingId ? 'Mettre à jour' : 'Créer le chantier'}</Button>
                                        </div>
                                    </form>
                                </CardContent>
                            </Card>
                        </motion.div>
                    )}
                </AnimatePresence>

                <div className="grid gap-6 md:grid-cols-2">
                    <Card className="dark:bg-slate-900 border-none shadow-md">
                        <CardHeader>
                            <CardTitle className="text-lg font-bold flex items-center gap-2 dark:text-white">
                                <PieChart className="h-5 w-5 text-primary" /> Budget Distribution
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="h-[250px] relative">
                                <Doughnut data={doughnutData} options={{ cutout: '75%', plugins: { legend: { display: false } } }} />
                                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                    <span className="text-3xl font-bold dark:text-white">{stats?.budgetConsumed || 0}%</span>
                                    <span className="text-xs text-gray-400 uppercase tracking-widest font-bold">Consommé</span>
                                </div>
                            </div>
                            <div className="flex justify-center gap-8 mt-6">
                                <div className="flex items-center gap-2">
                                    <div className="h-3 w-3 rounded-full bg-blue-500" />
                                    <span className="text-sm font-medium dark:text-gray-300">Utilisé</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="h-3 w-3 rounded-full bg-emerald-500" />
                                    <span className="text-sm font-medium dark:text-gray-300">Restant</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="dark:bg-slate-900 border-none shadow-md">
                        <CardHeader>
                            <CardTitle className="text-lg font-bold flex items-center gap-2 dark:text-white">
                                <BarChart3 className="h-5 w-5 text-emerald-500" /> Monthly Overview
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="h-[320px]">
                                <Bar data={barData} options={{
                                    responsive: true,
                                    maintainAspectRatio: false,
                                    plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, padding: 20 } } },
                                    scales: { y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.05)' } }, x: { grid: { display: false } } }
                                }} />
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <Card className="dark:bg-slate-900 border-none shadow-lg overflow-hidden">
                    <CardHeader className="flex flex-row items-center justify-between border-b dark:border-slate-800 pb-6 px-8">
                        <div>
                            <CardTitle className="text-xl font-bold dark:text-white">Active Construction Sites</CardTitle>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Liste détaillée et avancement des chantiers</p>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="divide-y dark:divide-slate-800">
                            {chantiers.map(c => (
                                <ProgressBarItem
                                    key={c.id}
                                    id={c.id}
                                    label={c.nom}
                                    percentage={c.progression}
                                    status={c.statut}
                                    onEdit={() => handleEdit(c)}
                                    onDelete={() => handleDelete(c.id)}
                                />
                            ))}
                            {chantiers.length === 0 && (
                                <div className="p-20 text-center">
                                    <Building className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                                    <p className="text-gray-500">Aucun chantier enregistré.</p>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </DashboardLayout>
    );
};

export default SiteList;
