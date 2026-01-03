import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { DashboardLayout } from './DashboardHelper';
import api from '../api/axios';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import ReportCreator from '../components/ReportCreator';

interface Chantier {
    id: number;
    nom: string;
    localisation: string;
    date_debut: string;
    statut: string;
    budget_total: number;
    progression: number;
}

const SiteDetail = () => {
    const { id } = useParams();
    const [chantier, setChantier] = useState<Chantier | null>(null);

    useEffect(() => {
        const fetchChantier = async () => {
            try {
                const res = await api.get(`/chantiers/${id}`);
                setChantier(res.data);
            } catch (e) {
                console.error(e);
            }
        };
        if (id) fetchChantier();
    }, [id]);

    if (!chantier) return <DashboardLayout><div>Chargement...</div></DashboardLayout>;

    return (
        <DashboardLayout>
            <div className="space-y-6">
                <div>
                    <h1 className="text-3xl font-bold">{chantier.nom}</h1>
                    <p className="text-muted-foreground flex items-center gap-2">
                        {chantier.localisation} • {new Date(chantier.date_debut).toLocaleDateString()}
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <Card className="col-span-2">
                        <CardHeader>
                            <CardTitle>Vue d'ensemble</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p>Statut: {chantier.statut}</p>
                            <p>Budget: {chantier.budget_total} €</p>
                            <p>Progression: {chantier.progression}%</p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader><CardTitle>Actions Rapides</CardTitle></CardHeader>
                        <CardContent className="space-y-2">
                            <div className="bg-slate-100 p-2 rounded text-center cursor-pointer hover:bg-slate-200">Ajouter Tâche</div>
                            <div className="bg-slate-100 p-2 rounded text-center cursor-pointer hover:bg-slate-200">Ajouter Dépense</div>
                            <div className="bg-slate-100 p-2 rounded text-center cursor-pointer hover:bg-slate-200">Nouveau Rapport</div>
                        </CardContent>
                    </Card>

                    <div className="col-span-1 md:col-span-3 mt-6">
                        <ReportCreator chantierId={Number(id)} onReportCreated={() => window.location.reload()} />
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
};

export default SiteDetail;
