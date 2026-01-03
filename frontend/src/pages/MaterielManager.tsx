import React, { useCallback, useEffect, useState } from 'react';
import { DashboardLayout } from './DashboardHelper';
import api from '../api/axios';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import {
    Plus, Wrench, Hammer, Truck, AlertCircle, CheckCircle2,
    XCircle, Trash2, Edit2, Box, Search, Filter, HardHat,
    ChevronRight, ShieldCheck, Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { showSuccess, showError } from '../utils/toast';

interface Materiel {
    id: number;
    nom: string;
    type: string;
    etat: 'neuf' | 'bon' | 'usage' | 'en_panne';
    chantier_id: number;
}

interface Chantier {
    id: number;
    nom: string;
}

type IconType = React.ComponentType<{ className?: string }>;

type EtatDetails = {
    bg: string;
    text: string;
    icon: IconType;
    label: string;
};

const MaterielManager = () => {
    const [materiels, setMateriels] = useState<Materiel[]>([]);
    const [chantiers, setChantiers] = useState<Chantier[]>([]);
    const [selectedChantier, setSelectedChantier] = useState<number | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [searchQuery, setSearchQuery] = useState('');

    const [formData, setFormData] = useState<{ nom: string; type: string; etat: Materiel['etat']; chantier_id: number }>({
        nom: '',
        type: '',
        etat: 'bon',
        chantier_id: 0
    });

    const fetchChantiers = useCallback(async () => {
        try {
            const res = await api.get<Chantier[]>('/chantiers');
            setChantiers(res.data);
            setSelectedChantier((prev) => {
                if (prev) return prev;
                return res.data.length > 0 ? res.data[0].id : null;
            });
        } catch (e) {
            console.error(e);
            showError('Erreur lors du chargement des projets');
        }
    }, []);

    useEffect(() => {
        fetchChantiers();
    }, [fetchChantiers]);

    useEffect(() => {
        if (selectedChantier) {
            fetchMateriels(selectedChantier);
        } else {
            setMateriels([]);
        }
    }, [selectedChantier]);

    const fetchMateriels = async (chantierId: number) => {
        try {
            const res = await api.get(`/materiels/chantier/${chantierId}`);
            setMateriels(res.data);
        } catch (e) {
            console.error(e);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const data = {
                ...formData,
                chantier_id: selectedChantier
            };
            if (editingId) {
                await api.patch(`/materiels/${editingId}`, data);
                showSuccess('Équipement mis à jour');
            } else {
                await api.post('/materiels/', data);
                showSuccess('Équipement ajouté à l\'inventaire');
            }
            setShowForm(false);
            setEditingId(null);
            setFormData({ nom: '', type: '', etat: 'bon', chantier_id: 0 });
            if (selectedChantier) fetchMateriels(selectedChantier);
        } catch (error) {
            console.error(error);
            showError('Erreur lors de l\'enregistrement');
        }
    };

    const handleDelete = async (id: number) => {
        if (!window.confirm('Supprimer cet équipement de l\'inventaire ?')) return;
        try {
            await api.delete(`/materiels/${id}`);
            if (selectedChantier) fetchMateriels(selectedChantier);
            showSuccess('Matériel retiré avec succès');
        } catch (e) {
            console.error(e);
            showError('Impossible de supprimer l\'élément');
        }
    };

    const handleEdit = (materiel: Materiel) => {
        setFormData({
            nom: materiel.nom,
            type: materiel.type,
            etat: materiel.etat,
            chantier_id: materiel.chantier_id
        });
        setEditingId(materiel.id);
        setShowForm(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const getIconByType = (type: string) => {
        const lowerType = type.toLowerCase();
        if (lowerType.includes('marteau') || lowerType.includes('outil')) return Hammer;
        if (lowerType.includes('camion') || lowerType.includes('véhicule')) return Truck;
        if (lowerType.includes('élec') || lowerType.includes('power')) return Zap;
        return Wrench;
    };

    const getEtatDetails = (etat: string) => {
        const details: Record<Materiel['etat'], EtatDetails> = {
            neuf: { bg: 'bg-emerald-100 dark:bg-emerald-900/30', text: 'text-emerald-700 dark:text-emerald-400', icon: ShieldCheck, label: 'Neuf' },
            bon: { bg: 'bg-blue-100 dark:bg-blue-900/30', text: 'text-blue-700 dark:text-blue-400', icon: CheckCircle2, label: 'Bon État' },
            usage: { bg: 'bg-amber-100 dark:bg-amber-900/30', text: 'text-amber-700 dark:text-amber-400', icon: AlertCircle, label: 'Usagé' },
            en_panne: { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-700 dark:text-red-400', icon: XCircle, label: 'Hors Service' }
        };

        const key = etat as Materiel['etat'];
        return details[key] || details.bon;
    };

    const filteredMateriels = materiels.filter(m =>
        m.nom.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.type.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <DashboardLayout>
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                    <div className="flex items-center gap-4">
                        <div className="p-4 bg-primary/10 rounded-2xl">
                            <Box className="h-8 w-8 text-primary" />
                        </div>
                        <div>
                            <h1 className="text-3xl font-black dark:text-white leading-tight">Gestion du Matériel</h1>
                            <p className="text-gray-500 dark:text-gray-400 font-medium">Inventaire logistique et maintenance</p>
                        </div>
                    </div>
                    <Button
                        onClick={() => { setShowForm(!showForm); if (!showForm) setEditingId(null); }}
                        className={`h-12 px-6 rounded-xl font-bold transition-all shadow-xl ${showForm ? 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white' : 'bg-primary shadow-primary/20 hover:scale-105'}`}
                    >
                        {showForm ? <XCircle className="mr-2 h-5 w-5" /> : <Plus className="mr-2 h-5 w-5" />}
                        {showForm ? 'Fermer' : 'Ajouter un équipement'}
                    </Button>
                </div>

                {/* Dashboard Tools */}
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                    <Card className="lg:col-span-1 dark:bg-slate-900 border-none shadow-lg">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-black uppercase tracking-widest text-gray-400">Projet Actif</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <select
                                    className="w-full h-12 rounded-xl border-2 border-gray-50 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/50 px-4 text-sm font-bold dark:text-white outline-none focus:ring-2 focus:ring-primary transition-all"
                                    value={selectedChantier || ''}
                                    onChange={(e) => setSelectedChantier(Number(e.target.value))}
                                >
                                    {chantiers.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
                                </select>
                                <div className="p-4 rounded-xl bg-primary/5 border border-primary/10">
                                    <div className="text-xs font-bold text-primary uppercase mb-1">Résumé Inventaire</div>
                                    <div className="text-2xl font-black dark:text-white">{materiels.length} <span className="text-sm font-medium text-gray-500">équipements</span></div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <div className="lg:col-sm-3 lg:col-span-3 space-y-6">
                        {/* Search and Form */}
                        <div className="flex flex-col sm:flex-row gap-4">
                            <div className="relative flex-1">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                                <input
                                    type="text"
                                    placeholder="Rechercher par nom, type, marque..."
                                    className="w-full h-12 pl-12 pr-4 rounded-xl dark:bg-slate-900 border-none shadow-md outline-none focus:ring-2 focus:ring-primary dark:text-white"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>
                            <Button variant="outline" className="h-12 w-12 p-0 border-none bg-white dark:bg-slate-900 shadow-md">
                                <Filter className="h-5 w-5 text-gray-500" />
                            </Button>
                        </div>

                        <AnimatePresence mode="wait">
                            {showForm && (
                                <motion.div key="form" initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
                                    <Card className="dark:bg-slate-900 border-none shadow-2xl relative overflow-hidden">
                                        <div className="h-2 w-full bg-primary" />
                                        <CardHeader>
                                            <CardTitle className="text-2xl font-black dark:text-white">
                                                {editingId ? 'Modifier l\'équipement' : 'Nouvel enregistrement matériel'}
                                            </CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            <form onSubmit={handleSubmit} className="space-y-6">
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                    <div className="space-y-2">
                                                        <label className="text-xs font-bold text-gray-400 uppercase ml-1">Désignation</label>
                                                        <Input
                                                            placeholder="Ex: Scie Circulaire Bosch GKS"
                                                            value={formData.nom}
                                                            onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                                                            className="h-12 rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                                                            required
                                                        />
                                                    </div>
                                                    <div className="space-y-2">
                                                        <label className="text-xs font-bold text-gray-400 uppercase ml-1">Classification / Type</label>
                                                        <Input
                                                            placeholder="Ex: Électroportatif"
                                                            value={formData.type}
                                                            onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                                                            className="h-12 rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                                                            required
                                                        />
                                                    </div>
                                                    <div className="space-y-2">
                                                        <label className="text-xs font-bold text-gray-400 uppercase ml-1">État de marche</label>
                                                        <select
                                                            className="flex h-12 w-full rounded-xl border-2 border-gray-50 dark:border-slate-700 bg-background dark:bg-slate-800 px-4 text-sm dark:text-white outline-none focus:border-primary transition-all"
                                                            value={formData.etat}
                                                            onChange={(e) => setFormData({ ...formData, etat: e.target.value as Materiel['etat'] })}
                                                        >
                                                            <option value="neuf">Neuf / Sous Garantie</option>
                                                            <option value="bon">Bon État Opérationnel</option>
                                                            <option value="usage">Usagé (Maintenance à prévoir)</option>
                                                            <option value="en_panne">En Panne / HS</option>
                                                        </select>
                                                    </div>
                                                </div>
                                                <div className="flex justify-end gap-3 pt-6 border-t dark:border-slate-800">
                                                    <Button type="button" variant="ghost" className="rounded-xl px-6" onClick={() => setShowForm(false)}>Annuler</Button>
                                                    <Button type="submit" className="h-12 px-10 rounded-xl font-bold shadow-lg shadow-primary/20">
                                                        {editingId ? 'Valider les modifications' : 'Ajouter à l\'inventaire'}
                                                    </Button>
                                                </div>
                                            </form>
                                        </CardContent>
                                    </Card>
                                </motion.div>
                            )}

                            {!showForm && (
                                <motion.div key="list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {filteredMateriels.map((m) => {
                                        const TypeIcon = getIconByType(m.type);
                                        const status = getEtatDetails(m.etat);
                                        const StatusIcon = status.icon;

                                        return (
                                            <Card key={m.id} className="dark:bg-slate-900 border-none shadow-md hover:shadow-xl transition-all group overflow-hidden">
                                                <CardContent className="p-6">
                                                    <div className="flex justify-between items-start mb-6">
                                                        <div className="flex items-center gap-4">
                                                            <div className="p-3 bg-gray-50 dark:bg-slate-800 rounded-2xl group-hover:bg-primary/10 transition-colors">
                                                                <TypeIcon className="h-6 w-6 text-gray-500 group-hover:text-primary transition-colors" />
                                                            </div>
                                                            <div>
                                                                <h3 className="font-black text-lg dark:text-white leading-tight">{m.nom}</h3>
                                                                <span className="text-xs font-bold text-gray-400 flex items-center gap-1 uppercase tracking-tighter">
                                                                    <HardHat className="h-3 w-3" /> {m.type}
                                                                </span>
                                                            </div>
                                                        </div>
                                                        <div className={`p-2 rounded-xl ${status.bg} ${status.text}`}>
                                                            <StatusIcon className="h-5 w-5" />
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center justify-between mt-4 size-full">
                                                        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl ${status.bg}`}>
                                                            <span className={`text-[10px] font-black uppercase tracking-wider ${status.text}`}>
                                                                {status.label}
                                                            </span>
                                                        </div>
                                                        <div className="flex gap-2">
                                                            <Button variant="ghost" size="sm" onClick={() => handleEdit(m)} className="h-9 w-9 p-0 text-blue-500 rounded-xl hover:bg-blue-50 dark:hover:bg-blue-900/20">
                                                                <Edit2 className="h-4 w-4" />
                                                            </Button>
                                                            <Button variant="ghost" size="sm" onClick={() => handleDelete(m.id)} className="h-9 w-9 p-0 text-red-500 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20">
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                            <Button variant="ghost" size="sm" className="h-9 w-9 p-0 rounded-xl">
                                                                <ChevronRight className="h-4 w-4" />
                                                            </Button>
                                                        </div>
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        );
                                    })}

                                    {filteredMateriels.length === 0 && (
                                        <div className="col-span-full py-24 text-center bg-white dark:bg-slate-900 rounded-[2.5rem] border-4 border-dashed border-gray-50 dark:border-slate-800">
                                            <Wrench className="h-16 w-16 mx-auto mb-6 text-gray-200" />
                                            <h3 className="text-2xl font-black dark:text-white">Inventaire vide</h3>
                                            <p className="text-gray-400 mt-2 max-w-xs mx-auto">Aucun équipement ne correspond à votre recherche pour ce chantier.</p>
                                            <Button onClick={() => setShowForm(true)} className="mt-8 px-10 rounded-xl h-12">
                                                Référencer un outil
                                            </Button>
                                        </div>
                                    )}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
};

export default MaterielManager;
