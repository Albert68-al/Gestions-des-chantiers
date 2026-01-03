import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '../components/ui/card';
import { HardHat } from 'lucide-react';
import api from '../api/axios';
import { motion } from 'framer-motion';
import axios from 'axios';

const LoginPage = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const { login } = useAuth();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        try {
            // 1. Get Token
            const formData = new URLSearchParams();
            formData.append('username', email);
            formData.append('password', password);

            const response = await api.post('/token', formData, {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
            });

            const { access_token } = response.data;

            // 2. Login in context (which fetches user profile)
            await login(access_token);

        } catch (err: unknown) {
            console.error(err);
            if (axios.isAxiosError(err) && err.response) {
                // The request was made and the server responded with a status code
                // that falls out of the range of 2xx
                type ApiErrorData = { detail?: unknown };
                const errorDetail = (err.response.data as ApiErrorData | undefined)?.detail;
                const errorMessage = typeof errorDetail === 'object' ? JSON.stringify(errorDetail, null, 2) : errorDetail;
                setError(`Erreur ${err.response.status}: ${errorMessage}`);
            } else if (axios.isAxiosError(err) && err.request) {
                // The request was made but no response was received
                setError("Erreur réseau : Pas de réponse du serveur. Vérifiez que le backend tourne.");
            } else {
                // Something happened in setting up the request that triggered an Error
                const message = err instanceof Error ? err.message : 'Erreur inconnue';
                setError(`Erreur : ${message}`);
            }
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-slate-950 p-4 transition-colors duration-300">
            <Card className="w-full max-w-md shadow-2xl border-none dark:bg-slate-900">
                <CardHeader className="space-y-2 text-center">
                    <div className="flex justify-center mb-4">
                        <motion.div
                            initial={{ scale: 0.5, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ duration: 0.5 }}
                            className="bg-primary/10 p-4 rounded-2xl"
                        >
                            <HardHat className="h-12 w-12 text-primary" />
                        </motion.div>
                    </div>
                    <CardTitle className="text-3xl font-bold dark:text-white tracking-tight">Gestion de Chantiers</CardTitle>
                    <CardDescription className="dark:text-gray-400">Connectez-vous pour accéder à votre espace</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="space-y-2">
                            <label htmlFor="email" className="text-sm font-semibold dark:text-gray-200">Email</label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="nom@exemple.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="bg-gray-50 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <label htmlFor="password" className="text-sm font-semibold dark:text-gray-200">Mot de passe</label>
                            </div>
                            <Input
                                id="password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="bg-gray-50 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                                required
                            />
                        </div>
                        {error && (
                            <motion.p
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="text-sm text-red-500 font-medium"
                            >
                                {error}
                            </motion.p>
                        )}
                        <Button type="submit" className="w-full h-11 bg-primary hover:bg-primary/90 transition-all font-bold text-lg">
                            Se connecter
                        </Button>
                    </form>

                    <div className="mt-6 text-center">
                        <Link to="/register" className="text-sm text-primary font-medium hover:underline transition-all">
                            Pas encore de compte ? S'inscrire
                        </Link>
                    </div>
                </CardContent>
                <CardFooter className="flex justify-center border-t dark:border-slate-800 mt-4 pt-4">
                    <p className="text-xs text-gray-400">© 2026 ConstructApp. Tous droits réservés.</p>
                </CardFooter>
            </Card>
        </div>
    );
};

export default LoginPage;
