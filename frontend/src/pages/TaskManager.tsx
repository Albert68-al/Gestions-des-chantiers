import React, { useEffect, useState } from 'react';
import { DashboardLayout } from './DashboardHelper';
import api from '../api/axios';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import {
    Plus, CheckCircle, Clock, AlertCircle, Timer, LayoutGrid, Search, XCircle,
    Edit2, Trash2, ChevronRight, ListChecks, CalendarDays
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { showSuccess, showError } from '../utils/toast';

interface StatusInfo {
    text: string;
    color: string;
    bg: string;
    icon: React.ComponentType<{ className?: string }>;
}

interface Tache {
    id: number;
    titre: string;
    description: string;
    statut: 'a_faire' | 'en_cours' | 'terminee' | 'bloquee';
    chantier_id: number;
    utilisateur_id?: number | null;
}

interface Chantier {
    id: number;
    nom: string;
}

const TaskManager = () => {
    const [taches, setTaches] = useState<Tache[]>([]);
    const [chantiers, setChantiers] = useState<Chantier[]>([]);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [filterStatus, setFilterStatus] = useState<string>('all');

    const [formData, setFormData] = useState<{ titre: string; description: string; statut: Tache['statut']; chantier_id: number; utilisateur_id: string }>({
        titre: '',
        description: '',
        statut: 'a_faire',
        chantier_id: 0,
        utilisateur_id: ''
    });

    const fetchData = async () => {
        try {
            const [tRes, cRes] = await Promise.all([
                api.get('/taches'),
                api.get('/chantiers')
            ]);
            setTaches(tRes.data);
            setChantiers(cRes.data);
        } catch (e) {
            console.error(e);
            showError('Erreur de chargement');
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const payload = {
                ...formData,
                utilisateur_id: formData.utilisateur_id ? Number(formData.utilisateur_id) : null
            };

            if (editingId) {
                await api.patch(`/taches/${editingId}`, payload);
                showSuccess('Tâche mise à jour');
            } else {
                await api.post('/taches/', payload);
                showSuccess('Tâche créée');
            }

            setShowForm(false);
            setEditingId(null);
            setFormData({ titre: '', description: '', statut: 'a_faire', chantier_id: 0, utilisateur_id: '' });
            fetchData();
        } catch (error) {
            console.error(error);
            showError('Erreur lors de l\'enregistrement');
        }
    };

    const handleDelete = async (id: number) => {
        if (!window.confirm('Supprimer cette tâche ?')) return;
        try {
            await api.delete(`/taches/${id}`);
            fetchData();
            showSuccess('Tâche supprimée');
        } catch (e) {
            console.error(e);
            showError('Erreur lors de la suppression');
        }
    };

    const handleEdit = (tache: Tache) => {
        setFormData({
            titre: tache.titre,
            description: tache.description || '',
            statut: tache.statut,
            chantier_id: tache.chantier_id,
            utilisateur_id: tache.utilisateur_id?.toString() || ''
        });
        setEditingId(tache.id);
        setShowForm(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const getStatusInfo = (status: string): StatusInfo => {
        const info: Record<string, StatusInfo> = {
            'a_faire': { 
                text: 'À Faire', 
                color: 'text-gray-500', 
                bg: 'bg-gray-100 dark:bg-slate-800', 
                icon: Timer 
            },
            'en_cours': { 
                text: 'En Cours', 
                color: 'text-blue-500', 
                bg: 'bg-blue-100/50 dark:bg-blue-900/20', 
                icon: Clock 
            },
            'terminee': { 
                text: 'Terminée', 
                color: 'text-emerald-500', 
                bg: 'bg-emerald-100/50 dark:bg-emerald-900/20', 
                icon: CheckCircle 
            },
            'bloquee': { 
                text: 'Bloquée', 
                color: 'text-red-500', 
                bg: 'bg-red-100/50 dark:bg-red-900/20', 
                icon: AlertCircle 
            }
        };
        return info[status] || info.a_faire;
    };

    const filteredTaches = filterStatus === 'all'
        ? taches
        : taches.filter(t => t.statut === filterStatus);

    return (
        <DashboardLayout>
            <div className="space-y-8 max-w-6xl mx-auto">
                {/* Header */}
                <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                        <h1 className="text-4xl font-black tracking-tight dark:text-white flex items-center gap-3">
                            <LayoutGrid className="h-10 w-10 text-primary" /> Task Manager
                        </h1>
                        <p className="text-muted-foreground dark:text-gray-400 mt-2 font-medium">Gestion du workflow et suivi opérationnel</p>
                    </div>
                    <Button onClick={() => { setShowForm(!showForm); if (showForm) setEditingId(null); }} className="h-12 px-6 rounded-xl shadow-xl shadow-primary/20 font-bold">
                        {showForm ? <XCircle className="mr-2 h-5 w-5" /> : <Plus className="mr-2 h-5 w-5" />}
                        {showForm ? 'Annuler' : 'Nouvelle Tâche'}
                    </Button>
                </header>

                {/* Filters Row */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex bg-white dark:bg-slate-900 p-1.5 rounded-2xl shadow-sm border dark:border-slate-800">
                        {['all', 'a_faire', 'en_cours', 'terminee', 'bloquee'].map(status => (
                            <button
                                key={status}
                                onClick={() => setFilterStatus(status)}
                                className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${filterStatus === status
                                        ? 'bg-primary text-white shadow-lg shadow-primary/30'
                                        : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-800'
                                    }`}
                            >
                                {status === 'all' ? 'Tous' : getStatusInfo(status).text}
                            </button>
                        ))}
                    </div>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Filtrer..."
                            className="h-11 pl-10 pr-4 rounded-xl bg-white dark:bg-slate-900 border dark:border-slate-800 outline-none focus:ring-2 focus:ring-primary w-64 text-sm"
                        />
                    </div>
                </div>

                <AnimatePresence>
                    {showForm && (
                        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
                            <Card className="dark:bg-slate-900 border-none shadow-2xl relative overflow-hidden">
                                <div className="absolute top-0 left-0 w-2 h-full bg-primary" />
                                <CardHeader>
                                    <CardTitle className="dark:text-white text-2xl font-black">
                                        {editingId ? 'Modifier la tâche' : 'Créer une nouvelle tâche'}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <form onSubmit={handleSubmit} className="space-y-6">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div className="space-y-2">
                                                <label className="text-sm font-bold dark:text-gray-200">Intitulé de la tâche</label>
                                                <Input
                                                    value={formData.titre}
                                                    onChange={(e) => setFormData({ ...formData, titre: e.target.value })}
                                                    required
                                                    className="h-12 rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                                                    placeholder="Titre de la tâche..."
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-sm font-bold dark:text-gray-200">Chantier Concerné</label>
                                                <select
                                                    className="flex h-12 w-full rounded-xl border-2 border-gray-100 dark:border-slate-700 bg-background dark:bg-slate-800 dark:text-white px-4 py-2 text-sm focus:border-primary outline-none transition-all"
                                                    value={formData.chantier_id}
                                                    onChange={(e) => setFormData({ ...formData, chantier_id: Number(e.target.value) })}
                                                    required
                                                >
                                                    <option value="">Sélectionner un chantier</option>
                                                    {chantiers.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
                                                </select>
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-bold dark:text-gray-200">Description des travaux</label>
                                            <textarea
                                                className="w-full min-h-[120px] rounded-xl border-2 border-gray-100 dark:border-slate-700 bg-background dark:bg-slate-800 dark:text-white px-4 py-3 text-sm focus:border-primary outline-none transition-all"
                                                value={formData.description}
                                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                                placeholder="Détails techniques, instructions..."
                                            />
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div className="space-y-2">
                                                <label className="text-sm font-bold dark:text-gray-200">État d'avancement</label>
                                                <select
                                                    className="flex h-12 w-full rounded-xl border-2 border-gray-100 dark:border-slate-700 bg-background dark:bg-slate-800 dark:text-white px-4 py-2 text-sm focus:border-primary outline-none"
                                                    value={formData.statut}
                                                    onChange={(e) => setFormData({ ...formData, statut: e.target.value as Tache['statut'] })}
                                                >
                                                    <option value="a_faire">À Faire</option>
                                                    <option value="en_cours">En Cours</option>
                                                    <option value="terminee">Terminée</option>
                                                    <option value="bloquee">Bloquée</option>
                                                </select>
                                            </div>
                                        </div>
                                        <div className="flex justify-end gap-3 border-t dark:border-slate-800 pt-6">
                                            <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>Annuler</Button>
                                            <Button type="submit" className="px-10 h-12 font-bold shadow-lg shadow-primary/20">
                                                {editingId ? 'Mettre à jour la tâche' : 'Lancer la tâche'}
                                            </Button>
                                        </div>
                                    </form>
                                </CardContent>
                            </Card>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Task Grid/List */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {filteredTaches.map(t => {
                        const statusInfo = getStatusInfo(t.statut);
                        const StatusIcon = statusInfo.icon;
                        const chantierNom = chantiers.find(c => c.id === t.chantier_id)?.nom || 'Projet';

                        return (
                            <motion.div layout key={t.id}>
                                <Card className="dark:bg-slate-900 border-none shadow-md hover:shadow-xl transition-all h-full group overflow-hidden">
                                    <CardContent className="p-0 flex flex-col h-full">
                                        <div className={`h-1.5 w-full ${statusInfo.bg.replace('/20', '')}`} />
                                        <div className="p-6 flex flex-col h-full">
                                            <div className="flex justify-between items-start mb-4">
                                                <div className="flex flex-col gap-1">
                                                    <div className="flex items-center gap-2 text-[10px] font-black uppercase text-gray-400 tracking-tighter">
                                                        <CalendarDays className="h-3 w-3" /> {chantierNom}
                                                    </div>
                                                    <h3 className="text-xl font-black dark:text-white mt-1 leading-tight">{t.titre}</h3>
                                                </div>
                                                <div className={`p-2.5 rounded-xl ${statusInfo.bg} ${statusInfo.color}`}>
                                                    <StatusIcon className="h-5 w-5" />
                                                </div>
                                            </div>

                                            <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2 mb-6 flex-grow">
                                                {t.description || "Aucune description fournie pour cette intervention."}
                                            </p>

                                            <div className="flex items-center justify-between mt-auto pt-4 border-t dark:border-slate-800">
                                                <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${statusInfo.bg} ${statusInfo.color}`}>
                                                    {statusInfo.text}
                                                </span>
                                                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <Button variant="ghost" size="sm" onClick={() => handleEdit(t)} className="h-9 w-9 p-0 text-blue-500 rounded-xl hover:bg-blue-50">
                                                        <Edit2 className="h-4 w-4" />
                                                    </Button>
                                                    <Button variant="ghost" size="sm" onClick={() => handleDelete(t.id)} className="h-9 w-9 p-0 text-red-500 rounded-xl hover:bg-red-50">
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                    <Button variant="ghost" size="sm" className="h-9 w-9 p-0 rounded-xl">
                                                        <ChevronRight className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            </motion.div>
                        );
                    })}
                </div>

                {filteredTaches.length === 0 && (
                    <div className="text-center py-24 bg-white dark:bg-slate-900 rounded-[2rem] border-4 border-dashed border-gray-50 dark:border-slate-800">
                        <ListChecks className="h-20 w-20 mx-auto text-gray-200 mb-6" />
                        <h3 className="text-2xl font-black dark:text-white">Workflow impeccable</h3>
                        <p className="text-gray-400 mt-2 max-w-sm mx-auto">Toutes les tâches prévues sont terminées ou aucune n'a été planifiée.</p>
                        <Button onClick={() => setShowForm(true)} className="mt-8 px-10 rounded-xl">
                            Planifier une tâche
                        </Button>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
};

export default TaskManager;
