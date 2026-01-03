import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '../components/ui/card';
import { HardHat, ArrowLeft } from 'lucide-react';
import api from '../api/axios';
import axios from 'axios';

const RegisterPage = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [nom, setNom] = useState('');
    const [role, setRole] = useState('ouvrier');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        // Validation
        if (password !== confirmPassword) {
            setError('Les mots de passe ne correspondent pas');
            return;
        }

        if (password.length < 6) {
            setError('Le mot de passe doit contenir au moins 6 caractères');
            return;
        }

        if (!nom.trim()) {
            setError('Le nom est requis');
            return;
        }

        setLoading(true);

        try {
            // 1. Register user
            await api.post('/register', {
                email,
                password,
                nom,
                role
            });

            // 2. Login automatically
            const formData = new URLSearchParams();
            formData.append('username', email);
            formData.append('password', password);

            const response = await api.post('/token', formData, {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
            });

            const { access_token } = response.data;
            await login(access_token);

        } catch (err: unknown) {
            console.error(err);
            if (axios.isAxiosError(err)) {
                type ApiErrorData = { detail?: unknown };
                const detail = (err.response?.data as ApiErrorData | undefined)?.detail;

                if (typeof detail === 'string' && detail.trim()) {
                    setError(detail);
                } else if (err.response?.status === 400) {
                    setError('Cet email est déjà enregistré');
                } else {
                    setError('Erreur lors de l\'inscription. Veuillez réessayer.');
                }
            } else {
                setError('Erreur lors de l\'inscription. Veuillez réessayer.');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-gray-100 p-4">
            <Card className="w-full max-w-md shadow-xl">
                <CardHeader className="space-y-1 text-center">
                    <div className="flex justify-center mb-4">
                        <div className="bg-primary/20 p-3 rounded-full">
                            <HardHat className="h-10 w-10 text-primary" />
                        </div>
                    </div>
                    <CardTitle className="text-2xl font-bold">Créer un compte</CardTitle>
                    <CardDescription>Inscrivez-vous pour accéder à la plateforme</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <label htmlFor="nom" className="text-sm font-medium leading-none">
                                Nom complet
                            </label>
                            <Input
                                id="nom"
                                type="text"
                                placeholder="Jean Dupont"
                                value={nom}
                                onChange={(e) => setNom(e.target.value)}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <label htmlFor="email" className="text-sm font-medium leading-none">
                                Email
                            </label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="nom@exemple.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <label htmlFor="role" className="text-sm font-medium leading-none">
                                Rôle
                            </label>
                            <select
                                id="role"
                                value={role}
                                onChange={(e) => setRole(e.target.value)}
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                            >
                                <option value="ouvrier">Ouvrier</option>
                                <option value="chef_chantier">Chef de Chantier</option>
                                <option value="admin">Administrateur</option>
                            </select>
                        </div>

                        <div className="space-y-2">
                            <label htmlFor="password" className="text-sm font-medium leading-none">
                                Mot de passe
                            </label>
                            <Input
                                id="password"
                                type="password"
                                placeholder="Minimum 6 caractères"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <label htmlFor="confirmPassword" className="text-sm font-medium leading-none">
                                Confirmer le mot de passe
                            </label>
                            <Input
                                id="confirmPassword"
                                type="password"
                                placeholder="Retapez votre mot de passe"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                required
                            />
                        </div>

                        {error && <p className="text-sm text-red-500">{error}</p>}

                        <Button type="submit" className="w-full" disabled={loading}>
                            {loading ? 'Inscription en cours...' : 'S\'inscrire'}
                        </Button>
                    </form>

                    <div className="mt-4 text-center">
                        <Link to="/login" className="text-sm text-primary hover:underline inline-flex items-center gap-1">
                            <ArrowLeft className="h-4 w-4" />
                            Déjà un compte ? Se connecter
                        </Link>
                    </div>
                </CardContent>
                <CardFooter className="flex justify-center">
                    <p className="text-xs text-muted-foreground">© 2024 ConstructApp. Tous droits réservés.</p>
                </CardFooter>
            </Card>
        </div>
    );
};

export default RegisterPage;
