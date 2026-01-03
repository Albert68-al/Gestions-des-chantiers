import React, { useState } from 'react';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Camera, Image as ImageIcon, Send } from 'lucide-react';
import api from '../api/axios';

const ReportCreator = ({ chantierId, onReportCreated }: { chantierId: number, onReportCreated: () => void }) => {
    const [content, setContent] = useState('');
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setSelectedFile(file);
            setPreviewUrl(URL.createObjectURL(file));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!content) return;

        setLoading(true);
        try {
            let photoUrl = '';

            // 1. Upload Image if exists
            if (selectedFile) {
                const formData = new FormData();
                formData.append('file', selectedFile);
                const uploadRes = await api.post('/upload/image/', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
                photoUrl = uploadRes.data.url;
            }

            // 2. Create Report
            await api.post('/rapports/', {
                contenu: content,
                chantier_id: chantierId,
                photos: photoUrl ? [photoUrl] : []
            });

            // Reset
            setContent('');
            setSelectedFile(null);
            setPreviewUrl(null);
            onReportCreated();

        } catch (error) {
            console.error("Error creating report", error);
            alert("Erreur lors de la création du rapport");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Card>
            <CardContent className="p-4 space-y-4">
                <h3 className="font-semibold text-lg">Nouveau Rapport</h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <textarea
                        className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        placeholder="Décrivez l'avancement ou un incident..."
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                    />

                    {previewUrl && (
                        <div className="relative w-full h-40 bg-gray-100 rounded-md overflow-hidden">
                            <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                            <button
                                type="button"
                                className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1"
                                onClick={() => { setSelectedFile(null); setPreviewUrl(null); }}
                            >
                                X
                            </button>
                        </div>
                    )}

                    <div className="flex justify-between items-center">
                        <div className="flex gap-2">
                            <Input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                id="image-upload"
                                onChange={handleFileChange}
                            />
                            <Button type="button" variant="outline" size="sm" onClick={() => document.getElementById('image-upload')?.click()}>
                                <ImageIcon className="h-4 w-4 mr-2" />
                                Galerie
                            </Button>

                            {/* On mobile, standard input type=file captures camera if 'capture' is allowed, but strictly forcing it: */}
                            <input
                                type="file"
                                accept="image/*"
                                capture="environment"
                                className="hidden"
                                id="camera-upload"
                                onChange={handleFileChange}
                            />
                            <Button type="button" variant="outline" size="sm" onClick={() => document.getElementById('camera-upload')?.click()}>
                                <Camera className="h-4 w-4 mr-2" />
                                Photo
                            </Button>
                        </div>

                        <Button type="submit" disabled={loading || !content}>
                            {loading ? 'Envoi...' : <><Send className="h-4 w-4 mr-2" /> Envoyer</>}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
};

export default ReportCreator;
