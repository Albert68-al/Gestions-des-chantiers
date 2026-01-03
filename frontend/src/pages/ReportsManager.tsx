import React, { useCallback, useEffect, useState } from 'react';
import { DashboardLayout } from './DashboardHelper';
import api from '../api/axios';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import {
    FileText, Camera, Calendar, Trash2,
    Edit2, Plus, X, Image as ImageIcon, Search,
    FileSpreadsheet
} from 'lucide-react';
import { showSuccess, showError } from '../utils/toast';
import { motion, AnimatePresence } from 'framer-motion';

interface Photo {
    id: number;
    url: string;
}

interface Rapport {
    id: number;
    contenu: string;
    date: string;
    photos: Photo[];
}

interface Chantier {
    id: number;
    nom: string;
}

const ReportsManager = () => {
    const [loading, setLoading] = useState(false);
    const [rapports, setRapports] = useState<Rapport[]>([]);
    const [chantiers, setChantiers] = useState<Chantier[]>([]);
    const [selectedChantier, setSelectedChantier] = useState<Chantier | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
        const [formData, setFormData] = useState({
        contenu: '',
        photos: [] as string[]
    });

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
            fetchRapports(selectedChantier.id);
        }
    }, [selectedChantier]);

    const fetchRapports = async (chantierId: number) => {
        try {
            const res = await api.get(`/rapports/chantier/${chantierId}`);
            setRapports(res.data);
        } catch (e) {
            console.error(e);
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files) return;

        setLoading(true);
        const uploadedUrls: string[] = [...formData.photos];

        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const uploadFormData = new FormData();
            uploadFormData.append('file', file);

            try {
                const res = await api.post('/upload/image/', uploadFormData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
                uploadedUrls.push(res.data.url);
            } catch (error) {
                console.error('Error uploading file:', error);
                showError('Erreur lors de l\'upload de l\'image');
            }
        }

        setFormData({ ...formData, photos: uploadedUrls });
        setLoading(false);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedChantier) return;

        try {
            if (editingId) {
                await api.patch(`/rapports/${editingId}`, {
                    contenu: formData.contenu
                    // Backend update_rapport only supports contenu for now
                });
                showSuccess('Rapport mis à jour');
            } else {
                await api.post('/rapports/', {
                    contenu: formData.contenu,
                    chantier_id: selectedChantier.id,
                    photos: formData.photos
                });
                showSuccess('Rapport créé');
            }
            setShowForm(false);
            setEditingId(null);
            setFormData({ contenu: '', photos: [] });
            fetchRapports(selectedChantier.id);
        } catch (error) {
            console.error(error);
            showError('Erreur lors de l\'enregistrement');
        }
    };

    const handleDelete = async (id: number) => {
        if (!window.confirm('Supprimer ce rapport ?')) return;
        try {
            await api.delete(`/rapports/${id}`);
            if (selectedChantier) fetchRapports(selectedChantier.id);
            showSuccess('Rapport supprimé');
        } catch (e) {
            console.error(e);
            showError('Erreur lors de la suppression');
        }
    };

    const handleEdit = (rapport: Rapport) => {
        setFormData({
            contenu: rapport.contenu,
            photos: rapport.photos.map(p => p.url)
        });
        setEditingId(rapport.id);
        setShowForm(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleExport = async (type: 'csv' | 'excel') => {
        if (!selectedChantier) return;
        try {
            const response = await api.get(`/rapports/chantier/${selectedChantier.id}/export/${type}`, {
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `rapports_${selectedChantier.nom}_${new Date().toISOString().split('T')[0]}.${type === 'csv' ? 'csv' : 'xlsx'}`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            showSuccess('Exportation réussie');
        } catch (error) {
            console.error('Export error:', error);
            showError('Erreur lors de l\'exportation');
        }
    };

    return (
        <DashboardLayout>
            <div className="space-y-6 max-w-6xl mx-auto">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight dark:text-white flex items-center gap-2">
                            <FileText className="h-8 w-8 text-primary" /> Rapports de Chantier
                        </h1>
                        <p className="text-muted-foreground dark:text-gray-400 mt-1">Journal quotidien et documentation photographique</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" onClick={() => handleExport('excel')} className="dark:bg-slate-800 dark:border-slate-700 dark:text-gray-300">
                            <FileSpreadsheet className="mr-2 h-4 w-4" /> Export Excel
                        </Button>
                        <Button onClick={() => { setShowForm(!showForm); if (showForm) setEditingId(null); }} className="shadow-lg shadow-primary/20">
                            {showForm ? <X className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
                            {showForm ? 'Annuler' : 'Nouveau Rapport'}
                        </Button>
                    </div>
                </div>

                {/* Filter / Selector */}
                <Card className="dark:bg-slate-900 border-none shadow-sm overflow-hidden">
                    <div className="h-1 bg-gradient-to-r from-primary to-blue-600" />
                    <CardContent className="p-4 flex flex-col md:flex-row items-center justify-between gap-4">
                        <div className="flex items-center gap-3 w-full md:w-auto">
                            <label className="text-sm font-bold dark:text-gray-200">PROJET :</label>
                            <select
                                className="h-10 rounded-lg border border-input bg-background dark:bg-slate-800 dark:border-slate-700 dark:text-white px-4 py-2 text-sm focus:ring-2 focus:ring-primary outline-none"
                                value={selectedChantier?.id || ''}
                                onChange={(e) => {
                                    const chantier = chantiers.find(c => c.id === Number(e.target.value));
                                    setSelectedChantier(chantier || null);
                                }}
                            >
                                {chantiers.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
                            </select>
                        </div>
                        <div className="relative w-full md:w-64">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Rechercher un rapport..."
                                className="w-full h-10 pl-10 pr-4 rounded-lg bg-gray-100 dark:bg-slate-800 border-none text-sm outline-none focus:ring-2 focus:ring-primary/50 dark:text-white"
                            />
                        </div>
                    </CardContent>
                </Card>

                <AnimatePresence>
                    {showForm && (
                        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
                            <Card className="dark:bg-slate-900 border-none shadow-xl">
                                <CardHeader>
                                    <CardTitle className="dark:text-white">
                                        {editingId ? 'Modifier le rapport journalier' : 'Nouveau compte-rendu journalier'}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <form onSubmit={handleSubmit} className="space-y-6">
                                        <div className="space-y-2">
                                            <label className="text-sm font-semibold dark:text-gray-200">Description détaillée des travaux</label>
                                            <textarea
                                                className="w-full min-h-[200px] rounded-xl border-2 border-gray-100 dark:border-slate-800 bg-background dark:bg-slate-800 dark:text-white px-4 py-3 text-sm focus:border-primary outline-none transition-all placeholder:text-gray-400"
                                                placeholder="Décrivez les activités du jour, les incidents éventuels, et les progrès réalisés..."
                                                value={formData.contenu}
                                                onChange={(e) => setFormData({ ...formData, contenu: e.target.value })}
                                                required
                                            />
                                        </div>

                                        {!editingId && (
                                            <div className="space-y-4">
                                                <label className="text-sm font-semibold dark:text-gray-200 flex items-center gap-2">
                                                    <Camera className="h-4 w-4" /> Galerie Photos (Documentation)
                                                </label>
                                                <div className="flex flex-wrap gap-4">
                                                    {formData.photos.map((url, idx) => (
                                                        <div key={idx} className="relative w-24 h-24 rounded-xl overflow-hidden shadow-md group border dark:border-slate-700">
                                                            <img src={url} alt="Uploaded" className="w-full h-full object-cover" />
                                                            <button
                                                                type="button"
                                                                onClick={() => setFormData({ ...formData, photos: formData.photos.filter((_, i) => i !== idx) })}
                                                                className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                                            >
                                                                <X className="h-3 w-3" />
                                                            </button>
                                                        </div>
                                                    ))}
                                                    <label className="w-24 h-24 flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 dark:border-slate-800 hover:border-primary cursor-pointer transition-all bg-gray-50 dark:bg-slate-800/50">
                                                        <Plus className="h-6 w-6 text-gray-400" />
                                                        <span className="text-[10px] text-gray-500 font-bold mt-1 uppercase">Ajouter</span>
                                                        <input type="file" multiple className="hidden" accept="image/*" onChange={handleFileUpload} />
                                                    </label>
                                                </div>
                                            </div>
                                        )}

                                        <div className="flex justify-end gap-3 pt-4 border-t dark:border-slate-800">
                                            <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>Annuler</Button>
                                            <Button type="submit" disabled={loading} className="px-8 flex gap-2">
                                                {loading ? 'Upload en cours...' : (editingId ? 'Mettre à jour' : 'Enregistrer le rapport')}
                                            </Button>
                                        </div>
                                    </form>
                                </CardContent>
                            </Card>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Reports List */}
                <div className="grid grid-cols-1 gap-6">
                    {rapports.map((rapport) => (
                        <Card key={rapport.id} className="dark:bg-slate-900 border-none shadow-md hover:shadow-lg transition-all overflow-hidden group">
                            <div className="flex flex-col md:flex-row">
                                {/* Left Side: Date and Info */}
                                <div className="md:w-64 bg-slate-50 dark:bg-slate-800/50 p-6 flex flex-col justify-between border-b md:border-b-0 md:border-r dark:border-slate-800">
                                    <div className="space-y-4">
                                        <div className="flex items-center gap-2 text-primary">
                                            <Calendar className="h-5 w-5" />
                                            <span className="font-bold text-lg">
                                                {new Date(rapport.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}
                                            </span>
                                        </div>
                                        <div className="text-xs uppercase font-black text-gray-400 tracking-widest">
                                            {new Date(rapport.date).toLocaleDateString('fr-FR', { weekday: 'long' })}
                                        </div>
                                        <div className="text-sm text-gray-500 font-medium">
                                            {new Date(rapport.date).getFullYear()}
                                        </div>
                                    </div>
                                    <div className="flex gap-2 pt-4">
                                        <Button variant="ghost" size="sm" onClick={() => handleEdit(rapport)} className="h-9 w-9 p-0 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20">
                                            <Edit2 className="h-4 w-4" />
                                        </Button>
                                        <Button variant="ghost" size="sm" onClick={() => handleDelete(rapport.id)} className="h-9 w-9 p-0 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20">
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>

                                {/* Right Side: Content and Photos */}
                                <div className="flex-1 p-6">
                                    <div className="flex justify-between items-start mb-4">
                                        <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Compte-rendu #{rapport.id}</span>
                                        <div className="flex gap-1">
                                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                        </div>
                                    </div>
                                    <p className="text-gray-700 dark:text-gray-200 text-sm leading-relaxed whitespace-pre-wrap mb-6">
                                        {rapport.contenu}
                                    </p>

                                    {rapport.photos.length > 0 && (
                                        <div className="flex flex-wrap gap-2">
                                            {rapport.photos.map((photo) => (
                                                <div
                                                    key={photo.id}
                                                    className="w-16 h-16 rounded-lg overflow-hidden border dark:border-slate-800 cursor-pointer hover:ring-2 hover:ring-primary transition-all ring-offset-2 dark:ring-offset-slate-950"
                                                    onClick={() => window.open(photo.url, '_blank')}
                                                >
                                                    <img src={photo.url} alt="Progress" className="w-full h-full object-cover" />
                                                </div>
                                            ))}
                                            {rapport.photos.length > 4 && (
                                                <div className="w-16 h-16 rounded-lg bg-gray-100 dark:bg-slate-800 flex items-center justify-center text-xs font-bold text-gray-400">
                                                    +{rapport.photos.length - 4}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </Card>
                    ))}

                    {rapports.length === 0 && !showForm && (
                        <div className="p-20 text-center bg-gray-50/50 dark:bg-slate-900/50 rounded-3xl border-2 border-dashed border-gray-100 dark:border-slate-800">
                            <ImageIcon className="h-16 w-16 mx-auto mb-4 text-gray-300" />
                            <h3 className="text-xl font-bold dark:text-white">Aucun rapport disponible</h3>
                            <p className="text-gray-500 max-w-xs mx-auto mt-2">Sélectionnez un chantier ou créez votre premier rapport journalier.</p>
                        </div>
                    )}
                </div>
            </div>
        </DashboardLayout>
    );
};

export default ReportsManager;
