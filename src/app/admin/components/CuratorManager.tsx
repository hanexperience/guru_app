"use client";

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { Trash2, Plus, Search, Book, Utensils, ArrowUp, ArrowDown } from 'lucide-react';
import toast from 'react-hot-toast';

interface Section {
  id: string;
  title: string;
  display_order: number;
  items?: any[];
}

export default function CuratorManager() {
  const [sections, setSections] = useState<Section[]>([]);
  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  
  // Search State
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchType, setSearchType] = useState<'cookbook' | 'meal'>('cookbook');

  useEffect(() => {
    fetchSections();
  }, []);

  const fetchSections = async () => {
    setIsLoading(true);
    // Fetch sections and their items (nested)
    const { data, error } = await supabase
      .from('curated_sections')
      .select(`
        *,
        items:curated_items(
          id, 
          cookbook:cookbooks(id, name, cover_image_url),
          meal:meals(id, name, image)
        )
      `)
      .order('display_order', { ascending: true });

    if (error) toast.error("Failed to load sections");
    else setSections(data || []);
    setIsLoading(false);
  };

  const handleCreateSection = async () => {
    if (!newSectionTitle.trim()) return;
    const { error } = await supabase.from('curated_sections').insert({ 
      title: newSectionTitle,
      display_order: sections.length 
    });
    
    if (error) toast.error(error.message);
    else {
      toast.success("Section created");
      setNewSectionTitle('');
      fetchSections();
    }
  };

  const handleDeleteSection = async (id: string) => {
    if (!confirm("Delete this section and all its items?")) return;
    await supabase.from('curated_sections').delete().eq('id', id);
    setSections(prev => prev.filter(s => s.id !== id));
  };

  // --- Search Logic ---
  const handleSearch = async () => {
    if (searchQuery.length < 3) return;
    
    let query = supabase.from(searchType === 'cookbook' ? 'cookbooks' : 'meals').select('id, name').ilike('name', `%${searchQuery}%`).limit(5);
    
    // For cookbooks, only published ones
    if (searchType === 'cookbook') query = query.eq('is_published', true);

    const { data } = await query;
    setSearchResults(data || []);
  };

  const handleAddItem = async (sectionId: string, item: any) => {
    const payload = {
      section_id: sectionId,
      cookbook_id: searchType === 'cookbook' ? item.id : null,
      meal_id: searchType === 'meal' ? item.id : null,
    };

    const { error } = await supabase.from('curated_items').insert(payload);
    if (error) toast.error("Could not add item");
    else {
      toast.success("Added to section!");
      setActiveSectionId(null); // Close search
      setSearchResults([]); // Clear search
      setSearchQuery('');
      fetchSections(); // Refresh UI
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    await supabase.from('curated_items').delete().eq('id', itemId);
    fetchSections();
  };

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden mb-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-4">
        <h3 className="text-xl font-semibold text-white flex items-center gap-2">
          <Book className="w-5 h-5" />
          Discovery Page Curator
        </h3>
        <p className="text-purple-100 text-sm mt-1">Create custom rows of Cookbooks or Recipes for the homepage.</p>
      </div>

      <div className="p-6 space-y-8">
        
        {/* Create New Section */}
        <div className="flex gap-4 items-end bg-gray-50 p-4 rounded-lg border border-gray-200">
          <div className="flex-grow">
            <label className="block text-sm font-medium text-gray-700 mb-1">New Section Title</label>
            <input 
              value={newSectionTitle}
              onChange={(e) => setNewSectionTitle(e.target.value)}
              placeholder="e.g., 'Winter Warmers' or 'Staff Picks'"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
            />
          </div>
          <button 
            onClick={handleCreateSection}
            className="px-4 py-2 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 transition-colors flex items-center gap-2"
          >
            <Plus size={18} /> Create Row
          </button>
        </div>

        {/* Existing Sections List */}
        <div className="space-y-6">
          {sections.map((section) => (
            <div key={section.id} className="border border-gray-200 rounded-xl overflow-hidden shadow-sm">
              <div className="bg-gray-100 px-4 py-3 flex justify-between items-center">
                <h4 className="font-bold text-gray-800 text-lg">{section.title}</h4>
                <div className="flex items-center gap-2">
                   <button onClick={() => setActiveSectionId(activeSectionId === section.id ? null : section.id)} className="text-xs bg-white border border-gray-300 px-3 py-1 rounded-full hover:bg-gray-50 text-gray-600 font-medium">
                      {activeSectionId === section.id ? 'Close' : '+ Add Items'}
                   </button>
                   <button onClick={() => handleDeleteSection(section.id)} className="text-red-500 hover:text-red-700 p-1">
                      <Trash2 size={18} />
                   </button>
                </div>
              </div>

              {/* Items in this section */}
              <div className="p-4 bg-white">
                {section.items && section.items.length > 0 ? (
                  <div className="flex flex-wrap gap-3">
                    {section.items.map((item: any) => {
                      const isCookbook = !!item.cookbook;
                      const data = item.cookbook || item.meal;
                      return (
                        <div key={item.id} className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg pr-2 overflow-hidden max-w-[200px]">
                          {data?.cover_image_url || data?.image ? (
                             <img src={data.cover_image_url || data.image} className="w-10 h-10 object-cover" />
                          ) : (
                             <div className={`w-10 h-10 flex items-center justify-center ${isCookbook ? 'bg-blue-100 text-blue-500' : 'bg-green-100 text-green-500'}`}>
                                {isCookbook ? <Book size={16} /> : <Utensils size={16} />}
                             </div>
                          )}
                          <span className="text-xs font-medium truncate flex-grow">{data?.name || 'Unknown'}</span>
                          <button onClick={() => handleRemoveItem(item.id)} className="text-gray-400 hover:text-red-500"><Trash2 size={14} /></button>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-gray-400 italic">No items in this row yet.</p>
                )}

                {/* Search Area (Only shows when "Add Items" is clicked) */}
                {activeSectionId === section.id && (
                  <div className="mt-4 p-4 bg-purple-50 rounded-lg border border-purple-100 animate-in fade-in slide-in-from-top-2">
                    <div className="flex gap-2 mb-3">
                      <button onClick={() => setSearchType('cookbook')} className={`text-xs px-3 py-1 rounded-full ${searchType === 'cookbook' ? 'bg-purple-600 text-white' : 'bg-white text-gray-600 border'}`}>Find Cookbooks</button>
                      <button onClick={() => setSearchType('meal')} className={`text-xs px-3 py-1 rounded-full ${searchType === 'meal' ? 'bg-emerald-600 text-white' : 'bg-white text-gray-600 border'}`}>Find Recipes</button>
                    </div>
                    <div className="flex gap-2">
                        <input 
                          autoFocus
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                          placeholder={`Search ${searchType} name...`}
                          className="flex-grow px-3 py-2 text-sm border border-purple-200 rounded-md focus:ring-2 focus:ring-purple-500 outline-none"
                        />
                        <button onClick={handleSearch} className="bg-purple-600 text-white p-2 rounded-md"><Search size={18} /></button>
                    </div>
                    
                    {/* Search Results */}
                    {searchResults.length > 0 && (
                      <div className="mt-2 bg-white rounded-md border border-gray-200 shadow-sm max-h-40 overflow-y-auto">
                        {searchResults.map(res => (
                          <div key={res.id} onClick={() => handleAddItem(section.id, res)} className="p-2 hover:bg-gray-50 cursor-pointer text-sm border-b last:border-0 flex justify-between">
                            <span>{res.name}</span>
                            <span className="text-xs text-purple-600 font-bold">+ Add</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}