import React, { useCallback, useEffect, useState } from 'react';
import { DashboardLayout } from './DashboardHelper';
import api from '../api/axios';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import {
    Plus, DollarSign, TrendingUp, TrendingDown,
    Download, Trash2, Edit2, PieChart,
    BarChart3, LineChart, Package, Users, Wrench,
    FileCheck, MoreHorizontal, Loader2
} from 'lucide-react';
import {
    Chart as ChartJS,
    ArcElement,
    Tooltip,
    Legend,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    PointElement,
    LineElement,
    Filler
} from 'chart.js';
import { Doughnut, Bar, Line } from 'react-chartjs-2';
import { showSuccess, showError } from '../utils/toast';
import { motion } from 'framer-motion';

ChartJS.register(
    ArcElement,
    Tooltip,
    Legend,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    PointElement,
    LineElement,
    Filler
);

interface Depense {
    id: number;
    montant: number;
    description: string;
    categorie: string;
    date: string;
    chantier_id: number;
}

interface Chantier {
    id: number;
    nom: string;
    budget_total: number;
}

interface DashboardStats {
    budget_total: number;
    total_spent: number;
    remaining: number;
    percentage_spent: number;
    percentage_remaining: number;
    distribution: Record<string, number>;
    monthly_comparison: {
        labels: string[];
        budget: number[];
        expenses: number[];
    };
    trend: {
        labels: string[];
        data: number[];
    };
}

const DepensesManager = () => {
    const [loading, setLoading] = useState(false);
    const [depenses, setDepenses] = useState<Depense[]>([]);
    const [chantiers, setChantiers] = useState<Chantier[]>([]);
    const [selectedChantier, setSelectedChantier] = useState<Chantier | null>(null);
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    
    const [formData, setFormData] = useState({
        montant: '',
        description: '',
        categorie: 'Autres'
    });

    const categories = [
        { name: 'Matériaux', icon: Package, color: '#3b82f6' },
        { name: 'Main d\'œuvre', icon: Users, color: '#22c55e' },
        { name: 'Équipement', icon: Wrench, color: '#f59e0b' },
        { name: 'Permis', icon: FileCheck, color: '#ef4444' },
        { name: 'Autres', icon: MoreHorizontal, color: '#8b5cf6' }
    ];

    const fetchChantiers = useCallback(async () => {
        try {
            const res = await api.get<Chantier[]>('/chantiers');
            setChantiers(res.data);
            setSelectedChantier((prev) => {
                if (prev) return prev;
                return res.data.length > 0 ? res.data[0] : null;
            });
        } catch (e) {
            console.error(e);
        }
    }, []);

    useEffect(() => {
        fetchChantiers();
    }, [fetchChantiers]);

    useEffect(() => {
        if (selectedChantier) {
            fetchData(selectedChantier.id);
        }
    }, [selectedChantier]);

    const fetchData = async (chantierId: number) => {
        setLoading(true);
        try {
            const [depRes, statsRes] = await Promise.all([
                api.get(`/depenses/chantier/${chantierId}`),
                api.get(`/depenses/chantier/${chantierId}/stats`)
            ]);
            setDepenses(depRes.data);
            setStats(statsRes.data);
        } catch (e) {
            console.error(e);
            showError('Erreur lors du chargement des données');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedChantier) return;

        try {
            const payload = {
                montant: parseFloat(formData.montant),
                description: formData.description,
                categorie: formData.categorie,
                chantier_id: selectedChantier.id
            };

            if (editingId) {
                await api.patch(`/depenses/${editingId}`, payload);
                showSuccess('Dépense modifiée');
            } else {
                await api.post('/depenses/', payload);
                showSuccess('Dépense ajoutée');
            }

            setShowForm(false);
            setEditingId(null);
            setFormData({ montant: '', description: '', categorie: 'Autres' });
            fetchData(selectedChantier.id);
        } catch (error) {
            console.error(error);
            showError('Erreur lors de l\'enregistrement');
        }
    };

    const handleDelete = async (id: number) => {
        if (!window.confirm('Voulez-vous vraiment supprimer cette dépense ?')) return;
        try {
            await api.delete(`/depenses/${id}`);
            if (selectedChantier) fetchData(selectedChantier.id);
            showSuccess('Dépense supprimée');
        } catch (e) {
            console.error(e);
            showError('Erreur lors de la suppression');
        }
    };

    const handleEdit = (depense: Depense) => {
        setFormData({
            montant: depense.montant.toString(),
            description: depense.description,
            categorie: depense.categorie
        });
        setEditingId(depense.id);
        setShowForm(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleExport = async (type: 'csv' | 'excel') => {
        if (!selectedChantier) return;
        try {
            const res = await api.get(`/depenses/chantier/${selectedChantier.id}/export/${type}`, {
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `depenses_${selectedChantier.nom}_${new Date().toISOString().split('T')[0]}.${type === 'csv' ? 'csv' : 'xlsx'}`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            showSuccess('Exportation réussie');
        } catch (e) {
            console.error(e);
            showError('Erreur lors de l\'exportation');
        }
    };

    // Chart Data Configurations
    const doughnutData = {
        labels: stats ? Object.keys(stats.distribution) : [],
        datasets: [{
            data: stats ? Object.values(stats.distribution) : [],
            backgroundColor: categories.map(c => c.color),
            borderColor: 'transparent',
            hoverOffset: 10
        }]
    };

    const barData = {
        labels: stats?.monthly_comparison.labels || [],
        datasets: [
            {
                label: 'Budget',
                data: stats?.monthly_comparison.budget || [],
                backgroundColor: '#3b82f6',
                borderRadius: 4,
            },
            {
                label: 'Dépenses',
                data: stats?.monthly_comparison.expenses || [],
                backgroundColor: '#f59e0b',
                borderRadius: 4,
            }
        ]
    };

    const lineData = {
        labels: stats?.trend.labels || [],
        datasets: [{
            label: 'Tendance des dépenses',
            data: stats?.trend.data || [],
            borderColor: '#3b82f6',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            fill: true,
            tension: 0.4,
            pointBackgroundColor: '#3b82f6',
            pointBorderColor: '#fff',
            pointBorderWidth: 2,
            pointRadius: 4,
        }]
    };

    const commonOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: false
            }
        },
        scales: {
            y: {
                beginAtZero: true,
                grid: {
                    color: 'rgba(255, 255, 255, 0.05)'
                },
                ticks: {
                    color: '#94a3b8',
                    callback: (value: string | number) => {
                        const numeric = typeof value === 'number' ? value : Number(value);
                        if (Number.isNaN(numeric)) return String(value);
                        return numeric >= 1000 ? `${numeric / 1000}k` : `${numeric}`;
                    }
                }
            },
            x: {
                grid: {
                    display: false
                },
                ticks: {
                    color: '#94a3b8'
                }
            }
        }
    };

    if (loading) {
        return (
            <DashboardLayout>
                <div className="flex items-center justify-center h-64">
                    <Loader2 className="h-12 w-12 animate-spin text-primary" />
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight dark:text-white">Dépenses & Budget</h1>
                        <p className="text-muted-foreground dark:text-gray-400">Vue d'ensemble financière et suivi budgétaire</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <select
                            className="h-10 rounded-md border border-input bg-background dark:bg-slate-800 dark:border-slate-700 dark:text-white px-3 py-2 text-sm focus:ring-2 focus:ring-primary outline-none"
                            value={selectedChantier?.id || ''}
                            onChange={(e) => {
                                const chantier = chantiers.find(c => c.id === Number(e.target.value));
                                setSelectedChantier(chantier || null);
                            }}
                        >
                            {chantiers.map(c => (
                                <option key={c.id} value={c.id}>{c.nom}</option>
                            ))}
                        </select>
                        <Button variant="outline" onClick={() => handleExport('excel')} className="dark:bg-slate-800 dark:border-slate-700 dark:text-white">
                            <Download className="mr-2 h-4 w-4" />
                            Exporter
                        </Button>
                        <Button onClick={() => setShowForm(!showForm)}>
                            <Plus className="mr-2 h-4 w-4" />
                            Nouvelle Dépense
                        </Button>
                    </div>
                </div>

                {/* Main Stats Row */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <Card className="bg-[#1e293b] border-none shadow-xl text-white">
                        <CardContent className="pt-6">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-gray-400 text-sm font-medium flex items-center gap-2">
                                    <DollarSign className="h-4 w-4" /> Budget Total
                                </span>
                            </div>
                            <div className="text-4xl font-bold">
                                {stats ? (stats.budget_total / 1000000).toFixed(1) : 0}M€
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-[#2d1b1b] border-none shadow-xl text-white relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-10">
                            <TrendingDown className="h-16 w-16" />
                        </div>
                        <CardContent className="pt-6">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-gray-400 text-sm font-medium flex items-center gap-2">
                                    <TrendingUp className="h-4 w-4 text-orange-400" /> Total Dépensé
                                </span>
                            </div>
                            <div className="text-4xl font-bold">
                                {stats ? (stats.total_spent / 1000000).toFixed(1) : 0}M€
                            </div>
                            <p className="text-orange-400 text-sm mt-2 font-medium">
                                {stats?.percentage_spent}% du budget
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="bg-[#0f2d21] border-none shadow-xl text-white relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-10">
                            <TrendingUp className="h-16 w-16" />
                        </div>
                        <CardContent className="pt-6">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-gray-400 text-sm font-medium flex items-center gap-2">
                                    <TrendingUp className="h-4 w-4 text-emerald-400" /> Reste
                                </span>
                            </div>
                            <div className="text-4xl font-bold">
                                {stats ? (stats.remaining >= 1000000 ? `${(stats.remaining / 1000000).toFixed(1)}M€` : `${(stats.remaining / 1000).toFixed(0)}k€`) : 0}
                            </div>
                            <p className="text-emerald-400 text-sm mt-2 font-medium">
                                {stats?.percentage_remaining}% restant
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Charts Row */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Distribution Chart */}
                    <Card className="bg-[#1e293b] border-none shadow-xl text-white">
                        <CardHeader>
                            <CardTitle className="text-lg font-bold flex items-center gap-2">
                                <PieChart className="h-5 w-5 text-blue-400" /> Répartition des Dépenses
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="h-[300px] relative">
                                <Doughnut
                                    data={doughnutData}
                                    options={{
                                                cutout: '70%',
                                        plugins: { legend: { display: false } }
                                    }}
                                />
                                <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none">
                                    <span className="text-3xl font-bold">{stats?.percentage_spent}%</span>
                                    <span className="text-gray-400 text-xs uppercase tracking-wider">Utilisé</span>
                                </div>
                            </div>
                            <div className="mt-6 space-y-2">
                                {categories.map((cat, idx) => {
                                    const amount = stats?.distribution[cat.name] || 0;
                                    const perc = stats ? Math.round((amount / stats.total_spent) * 100) : 0;
                                    return (
                                        <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-slate-800/50">
                                            <div className="flex items-center gap-3">
                                                <div className="h-3 w-3 rounded-full" style={{ backgroundColor: cat.color }} />
                                                <span className="text-sm font-medium">{cat.name}</span>
                                            </div>
                                            <div className="flex items-center gap-4">
                                                <span className="text-xs text-gray-400">{perc}%</span>
                                                <span className="text-sm font-bold">{(amount / 1000).toFixed(1)}k€</span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Monthly Comparison */}
                    <Card className="bg-[#1e293b] border-none shadow-xl text-white">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle className="text-lg font-bold flex items-center gap-2">
                                <BarChart3 className="h-5 w-5 text-orange-400" /> Dépenses Mensuelles vs Budget
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="h-[400px]">
                                <Bar data={barData} options={commonOptions} />
                            </div>
                            <div className="flex justify-center gap-6 mt-4">
                                <div className="flex items-center gap-2">
                                    <div className="h-3 w-3 rounded-full bg-blue-500" />
                                    <span className="text-xs text-gray-400 uppercase font-bold tracking-widest">Budget</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="h-3 w-3 rounded-full bg-orange-500" />
                                    <span className="text-xs text-gray-400 uppercase font-bold tracking-widest">Dépenses</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Trend Chart Row */}
                <Card className="bg-[#1e293b] border-none shadow-xl text-white">
                    <CardHeader>
                        <CardTitle className="text-lg font-bold flex items-center gap-2">
                            <LineChart className="h-5 w-5 text-blue-400" /> Tendance des Dépenses
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[250px]">
                            <Line data={lineData} options={{ ...commonOptions, plugins: { legend: { display: false } } }} />
                        </div>
                    </CardContent>
                </Card>

                {/* Interaction Section: Form and List */}
                <div className="grid grid-cols-1 gap-6">
                    {showForm && (
                        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                            <Card className="dark:bg-slate-900 border-none shadow-lg">
                                <CardHeader>
                                    <CardTitle className="dark:text-white">
                                        {editingId ? 'Modifier la Dépense' : 'Enregistrer une nouvelle dépense'}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium dark:text-gray-200">Montant (€)</label>
                                            <Input
                                                type="number"
                                                step="0.01"
                                                value={formData.montant}
                                                onChange={(e) => setFormData({ ...formData, montant: e.target.value })}
                                                required
                                                className="dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium dark:text-gray-200">Catégorie</label>
                                            <select
                                                className="flex h-10 w-full rounded-md border border-input bg-background dark:bg-slate-800 dark:border-slate-700 dark:text-white px-3 py-2 text-sm"
                                                value={formData.categorie}
                                                onChange={(e) => setFormData({ ...formData, categorie: e.target.value })}
                                            >
                                                {categories.map(c => (
                                                    <option key={c.name} value={c.name}>{c.name}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium dark:text-gray-200">Description</label>
                                            <Input
                                                value={formData.description}
                                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                                required
                                                className="dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                                            />
                                        </div>
                                        <div className="md:col-span-3 flex justify-end gap-3 pt-2">
                                            <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>Annuler</Button>
                                            <Button type="submit">{editingId ? 'Mettre à jour' : 'Enregistrer'}</Button>
                                        </div>
                                    </form>
                                </CardContent>
                            </Card>
                        </motion.div>
                    )}

                    <Card className="dark:bg-slate-900 border-none shadow-sm overflow-hidden">
                        <CardHeader>
                            <CardTitle className="dark:text-white">Historique des Dépenses</CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-slate-800/50 text-gray-400 text-xs uppercase tracking-wider">
                                            <th className="px-6 py-4 font-bold">Date</th>
                                            <th className="px-6 py-4 font-bold">Catégorie</th>
                                            <th className="px-6 py-4 font-bold">Description</th>
                                            <th className="px-6 py-4 font-bold text-right">Montant</th>
                                            <th className="px-6 py-4 font-bold text-center">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y dark:divide-slate-800">
                                        {depenses.map((depense) => (
                                            <tr key={depense.id} className="hover:bg-slate-800/30 transition-colors">
                                                <td className="px-6 py-4 text-sm text-gray-400">
                                                    {new Date(depense.date).toLocaleDateString()}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className="px-2 py-1 rounded-full bg-slate-800 text-xs font-medium text-gray-300 border border-slate-700">
                                                        {depense.categorie}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-sm font-medium dark:text-white">
                                                    {depense.description}
                                                </td>
                                                <td className="px-6 py-4 text-right font-bold text-red-400">
                                                    {depense.montant.toLocaleString()}€
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <div className="flex justify-center gap-1">
                                                        <Button variant="ghost" size="sm" onClick={() => handleEdit(depense)} className="h-8 w-8 p-0 text-blue-400">
                                                            <Edit2 className="h-4 w-4" />
                                                        </Button>
                                                        <Button variant="ghost" size="sm" onClick={() => handleDelete(depense.id)} className="h-8 w-8 p-0 text-red-500">
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            {depenses.length === 0 && (
                                <div className="p-12 text-center text-gray-500">
                                    Aucune dépense trouvée pour ce chantier.
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </DashboardLayout>
    );
};

export default DepensesManager;
