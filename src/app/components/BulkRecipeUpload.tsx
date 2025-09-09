// components/BulkRecipeUpload.tsx

import React, { useState, useRef } from 'react';
import Papa from 'papaparse';
import { supabase } from '@/lib/supabaseClient';
import toast from 'react-hot-toast';
import { Upload, FileText, Loader2, XCircle } from 'lucide-react';

interface RecipeCsvRow {
    name: string;
    cookingTime?: string;
    servings?: string;
    difficulty?: string;
    ingredients?: string;
    instructions?: string;
    isPremium?: string;
    price?: string;
}

export default function BulkRecipeUpload({ session, onUploadComplete }) {
    const [isLoading, setIsLoading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            parseAndUpload(file);
        }
    };

    const parseAndUpload = (file: File) => {
        setIsLoading(true);
        const toastId = toast.loading('Processing CSV...');

        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: async (results) => {
                const recipesToSave: any[] = results.data.map((row: RecipeCsvRow) => ({
                    name: row.name,
                    cookingTime: row.cookingTime ? parseInt(row.cookingTime, 10) : null,
                    servings: row.servings ? parseInt(row.servings, 10) : null,
                    difficulty: row.difficulty?.toLowerCase() || 'easy',
                    ingredients: row.ingredients ? JSON.parse(row.ingredients) : [],
                    instructions: row.instructions ? JSON.parse(row.instructions) : [],
                    isPremium: row.isPremium?.toLowerCase() === 'true',
                    price: row.price ? parseFloat(row.price) : null,
                }));

                if (recipesToSave.length === 0) {
                    toast.error('No valid recipes found in the CSV.', { id: toastId });
                    setIsLoading(false);
                    return;
                }

                try {
                    // Call the Supabase Edge Function to handle bulk save
                    const { error: functionError } = await supabase.functions.invoke('create-user-recipe', {
                        body: { recipes: recipesToSave },
                    });

                    if (functionError) throw new Error(`Bulk upload failed: ${functionError.message}`);

                    toast.success(`${recipesToSave.length} recipes uploaded!`, { id: toastId });
                    onUploadComplete();
                } catch (error) {
                    toast.error(error.message, { id: toastId });
                    console.error("Bulk upload error:", error);
                } finally {
                    setIsLoading(false);
                }
            },
            error: (error) => {
                toast.error('Failed to parse CSV file.', { id: toastId });
                setIsLoading(false);
            }
        });
    };

    const downloadCsvTemplate = () => {
        const template = "name,cookingTime,servings,difficulty,ingredients,instructions,isPremium,price\n";
        const example = "Classic Pizza,60,4,medium,\"[{\\\"name\\\":\\\"Pizza Dough\\\",\\\"amount\\\":\\\"1 ball\\\"},{\\\"name\\\":\\\"Tomato Sauce\\\",\\\"amount\\\":\\\"1 cup\\\"}]\", \"[\\\"Preheat oven to 400F\\\", \\\"Top dough with sauce and cheese\\\"]\",true,9.99";
        
        const blob = new Blob([template + example], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        if (link.download !== undefined) {
            const url = URL.createObjectURL(blob);
            link.setAttribute("href", url);
            link.setAttribute("download", "recipe_template.csv");
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    return (
        <div className="bg-white p-8 rounded-xl shadow-lg border border-gray-100 flex flex-col items-center justify-center text-center space-y-4">
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".csv"
                className="hidden"
                disabled={isLoading}
            />
            <FileText className="text-gray-400 h-12 w-12" />
            <h3 className="text-xl font-bold text-gray-800">Bulk Upload Recipes</h3>
            <p className="text-gray-600">Got many recipes? Upload them all at once using a CSV file.</p>
            <div className="flex gap-4">
                <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isLoading}
                    className="px-6 py-3 rounded-lg text-white bg-blue-600 hover:bg-blue-700 transition-colors flex items-center gap-2 font-semibold disabled:bg-gray-400"
                >
                    {isLoading ? <Loader2 className="animate-spin" /> : <Upload size={16} />}
                    Upload CSV
                </button>
                <button
                    onClick={downloadCsvTemplate}
                    className="px-6 py-3 rounded-lg text-blue-600 bg-blue-100 hover:bg-blue-200 transition-colors font-semibold"
                >
                    Download Template
                </button>
            </div>
            <p className="text-xs text-gray-400">Note: Images must be uploaded individually after the fact.</p>
        </div>
    );
}