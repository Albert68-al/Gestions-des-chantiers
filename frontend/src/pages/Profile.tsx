import React, { useEffect, useState } from 'react';
import { DashboardLayout } from './DashboardHelper';
import api from '../api/axios';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { User, Lock, History, Save, Camera, Eye } from 'lucide-react';
import { showSuccess, showError } from '../utils/toast';
import { motion } from 'framer-motion';

interface UserProfile {
    id: number;
    email: string;
    nom: string;
    role: string;
    photo_profil: string | null;
    is_active: boolean;
}

interface Activity {
    id: number;
    action: string;
    entity_type: string;
    entity_id: number;
    timestamp: string;
    details: string | null;
}

const Profile = () => {
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [activities, setActivities] = useState<Activity[]>([]);
    const [activeTab, setActiveTab] = useState<'profile' | 'password' | 'history'>('profile');
    const [loading, setLoading] = useState(false);

    // Profile form
    const [profileForm, setProfileForm] = useState({
        nom: '',
        email: '',
    });

    // Password form
    const [passwordForm, setPasswordForm] = useState({
        current_password: '',
        new_password: '',
        confirm_password: ''
    });

    useEffect(() => {
        fetchProfile();
        fetchActivities();
    }, []);

    useEffect(() => {
        if (profile) {
            setProfileForm({
                nom: profile.nom,
                email: profile.email
            });
        }
    }, [profile]);

    const fetchProfile = async () => {
        try {
            const res = await api.get('/profile/me');
            setProfile(res.data);
        } catch (e) {
            console.error(e);
            showError('Erreur lors du chargement du profil');
        }
    };

    const fetchActivities = async () => {
        try {
            const res = await api.get('/profile/activity?limit=20');
            setActivities(res.data);
        } catch (e) {
            console.error(e);
        }
    };

    const handleProfileUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            await api.patch('/profile/me', profileForm);
            showSuccess('Profil mis à jour avec succès');
            fetchProfile();
        } catch (error) {
            console.error(error);
            showError('Erreur lors de la mise à jour du profil');
        } finally {
            setLoading(false);
        }
    };

    const handlePasswordChange = async (e: React.FormEvent) => {
        e.preventDefault();

        if (passwordForm.new_password !== passwordForm.confirm_password) {
            showError('Les mots de passe ne correspondent pas');
            return;
        }

        if (passwordForm.new_password.length < 6) {
            showError('Le mot de passe doit contenir au moins 6 caractères');
            return;
        }

        setLoading(true);
        try {
            await api.post('/profile/change-password', {
                current_password: passwordForm.current_password,
                new_password: passwordForm.new_password
            });
            showSuccess('Mot de passe changé avec succès');
            setPasswordForm({ current_password: '', new_password: '', confirm_password: '' });
        } catch (error: unknown) {
            console.error(error);
            type AxiosLikeError = { response?: { data?: { detail?: unknown } } };
            const detail = (error as AxiosLikeError).response?.data?.detail;
            showError(typeof detail === 'string' ? detail : 'Erreur lors du changement de mot de passe');
        } finally {
            setLoading(false);
        }
    };

    const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('file', file);

        setLoading(true);
        try {
            const res = await api.post('/upload/image/', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            await api.patch('/profile/me', { photo_profil: res.data.url });
            showSuccess('Photo de profil mise à jour');
            fetchProfile();
        } catch (error) {
            console.error(error);
            showError('Erreur lors de l\'upload de la photo');
        } finally {
            setLoading(false);
        }
    };

    const getActionIcon = (action: string) => {
        switch (action) {
            case 'created': return '✨';
            case 'updated': return '✏️';
            case 'deleted': return '🗑️';
            case 'viewed': return '👁️';
            default: return '📌';
        }
    };

    const formatEntityType = (type: string) => {
        const types: Record<string, string> = {
            'chantier': 'Chantier',
            'tache': 'Tâche',
            'materiel': 'Matériel',
            'depense': 'Dépense',
            'rapport': 'Rapport',
            'profile': 'Profil',
            'password': 'Mot de passe'
        };
        return types[type] || type;
    };

    const getRoleBadgeColor = (role: string) => {
        switch (role.toLowerCase()) {
            case 'admin': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
            case 'chef_chantier':
            case 'chef':
                return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
            case 'ouvrier': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
            default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400';
        }
    };

    if (!profile) {
        return (
            <DashboardLayout>
                <div className="flex items-center justify-center h-96">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="space-y-6">
                {/* Header */}
                <div>
                    <h1 className="text-3xl font-bold tracking-tight dark:text-white">Mon Profil</h1>
                    <p className="text-muted-foreground dark:text-gray-400">Gérez vos informations personnelles</p>
                </div>

                {/* Profile Summary Card */}
                <Card className="dark:bg-slate-900 border-none shadow-lg">
                    <CardContent className="p-6">
                        <div className="flex flex-col md:flex-row items-center gap-6">
                            <div className="relative group">
                                {profile.photo_profil ? (
                                    <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-primary shadow-lg">
                                        <img src={profile.photo_profil} alt="Profile" className="w-full h-full object-cover" />
                                    </div>
                                ) : (
                                    <div className="w-24 h-24 rounded-full bg-primary/10 dark:bg-primary/20 flex items-center justify-center border-4 border-primary shadow-lg">
                                        <User className="h-12 w-12 text-primary" />
                                    </div>
                                )}
                                <label className="absolute bottom-0 right-0 bg-primary text-white p-2 rounded-full cursor-pointer hover:bg-primary/90 transition-colors shadow-lg">
                                    <Camera className="h-4 w-4" />
                                    <input type="file" className="hidden" accept="image/*" onChange={handlePhotoUpload} />
                                </label>
                            </div>
                            <div className="flex-1 text-center md:text-left">
                                <h2 className="text-2xl font-bold dark:text-white">{profile.nom}</h2>
                                <p className="text-gray-500 dark:text-gray-400">{profile.email}</p>
                                <div className="mt-2 flex justify-center md:justify-start gap-2">
                                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${getRoleBadgeColor(profile.role)}`}>
                                        {profile.role}
                                    </span>
                                    {profile.is_active && (
                                        <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400">
                                            Actif
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Tabs */}
                <div className="flex gap-2 border-b dark:border-slate-800">
                    <button
                        onClick={() => setActiveTab('profile')}
                        className={`px-4 py-2 font-medium transition-colors ${activeTab === 'profile'
                                ? 'border-b-2 border-primary text-primary'
                                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
                            }`}
                    >
                        <User className="inline-block mr-2 h-4 w-4" />
                        Informations
                    </button>
                    <button
                        onClick={() => setActiveTab('password')}
                        className={`px-4 py-2 font-medium transition-colors ${activeTab === 'password'
                                ? 'border-b-2 border-primary text-primary'
                                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
                            }`}
                    >
                        <Lock className="inline-block mr-2 h-4 w-4" />
                        Sécurité
                    </button>
                    <button
                        onClick={() => setActiveTab('history')}
                        className={`px-4 py-2 font-medium transition-colors ${activeTab === 'history'
                                ? 'border-b-2 border-primary text-primary'
                                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
                            }`}
                    >
                        <History className="inline-block mr-2 h-4 w-4" />
                        Historique
                    </button>
                </div>

                {/* Tab Content */}
                <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                >
                    {activeTab === 'profile' && (
                        <Card className="dark:bg-slate-900 border-none shadow-sm">
                            <CardHeader>
                                <CardTitle className="dark:text-white">Informations personnelles</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <form onSubmit={handleProfileUpdate} className="space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium dark:text-gray-200">Nom complet</label>
                                            <Input
                                                value={profileForm.nom}
                                                onChange={(e) => setProfileForm({ ...profileForm, nom: e.target.value })}
                                                className="dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                                                required
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium dark:text-gray-200">Email</label>
                                            <Input
                                                type="email"
                                                value={profileForm.email}
                                                onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                                                className="dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                                                required
                                            />
                                        </div>
                                    </div>
                                    <Button type="submit" disabled={loading} className="w-full md:w-auto">
                                        <Save className="mr-2 h-4 w-4" />
                                        {loading ? 'Enregistrement...' : 'Enregistrer les modifications'}
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>
                    )}

                    {activeTab === 'password' && (
                        <Card className="dark:bg-slate-900 border-none shadow-sm">
                            <CardHeader>
                                <CardTitle className="dark:text-white">Changer le mot de passe</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <form onSubmit={handlePasswordChange} className="space-y-4">
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium dark:text-gray-200">Mot de passe actuel</label>
                                        <Input
                                            type="password"
                                            value={passwordForm.current_password}
                                            onChange={(e) => setPasswordForm({ ...passwordForm, current_password: e.target.value })}
                                            className="dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                                            required
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium dark:text-gray-200">Nouveau mot de passe</label>
                                        <Input
                                            type="password"
                                            value={passwordForm.new_password}
                                            onChange={(e) => setPasswordForm({ ...passwordForm, new_password: e.target.value })}
                                            className="dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                                            minLength={6}
                                            required
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium dark:text-gray-200">Confirmer le nouveau mot de passe</label>
                                        <Input
                                            type="password"
                                            value={passwordForm.confirm_password}
                                            onChange={(e) => setPasswordForm({ ...passwordForm, confirm_password: e.target.value })}
                                            className="dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                                            minLength={6}
                                            required
                                        />
                                    </div>
                                    <Button type="submit" disabled={loading} className="w-full md:w-auto">
                                        <Lock className="mr-2 h-4 w-4" />
                                        {loading ? 'Changement...' : 'Changer le mot de passe'}
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>
                    )}

                    {activeTab === 'history' && (
                        <Card className="dark:bg-slate-900 border-none shadow-sm">
                            <CardHeader>
                                <CardTitle className="dark:text-white">Historique d'activité</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-3">
                                    {activities.map((activity) => (
                                        <div key={activity.id} className="flex items-start gap-4 p-4 border dark:border-slate-800 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors">
                                            <div className="text-2xl">{getActionIcon(activity.action)}</div>
                                            <div className="flex-1">
                                                <p className="font-medium dark:text-white">
                                                    {activity.action === 'created' && 'Création d\'un(e) '}
                                                    {activity.action === 'updated' && 'Modification d\'un(e) '}
                                                    {activity.action === 'deleted' && 'Suppression d\'un(e) '}
                                                    {activity.action === 'viewed' && 'Consultation d\'un(e) '}
                                                    <span className="text-primary">{formatEntityType(activity.entity_type)}</span>
                                                </p>
                                                {activity.details && (
                                                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{activity.details}</p>
                                                )}
                                                <p className="text-xs text-muted-foreground dark:text-gray-500 mt-1">
                                                    {new Date(activity.timestamp).toLocaleString('fr-FR', {
                                                        day: 'numeric',
                                                        month: 'long',
                                                        year: 'numeric',
                                                        hour: '2-digit',
                                                        minute: '2-digit'
                                                    })}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                    {activities.length === 0 && (
                                        <div className="text-center py-12">
                                            <Eye className="h-12 w-12 text-gray-300 dark:text-slate-700 mx-auto mb-4" />
                                            <p className="text-gray-500 dark:text-gray-400">Aucune activité récente</p>
                                        </div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    )}
                </motion.div>
            </div>
        </DashboardLayout>
    );
};

export default Profile;
