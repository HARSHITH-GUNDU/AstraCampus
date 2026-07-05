import React, { useState, useEffect } from 'react';
import { FileUp, FileText, Sparkles, RefreshCw } from 'lucide-react';

interface PDFResource {
  id: number;
  filename: string;
  summary: string;
  uploaded_at: string;
}

interface PdfSummarizerProps {
  token: string;
}

export const PdfSummarizer: React.FC<PdfSummarizerProps> = ({ token }) => {
  const [pdfs, setPdfs] = useState<PDFResource[]>([]);
  const [uploading, setUploading] = useState(false);
  const [loadingList, setLoadingList] = useState(false);
  const [selectedSummary, setSelectedSummary] = useState<string>('');
  const [selectedFilename, setSelectedFilename] = useState<string>('');

  const fetchPdfs = async () => {
    setLoadingList(true);
    try {
      const res = await fetch('http://localhost:8000/api/v1/study/pdfs', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (Array.isArray(data)) {
        setPdfs(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    fetchPdfs();
  }, [token]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    
    const formData = new FormData();
    formData.append('file', file);
    
    setUploading(true);
    try {
      const res = await fetch('http://localhost:8000/api/v1/study/upload-pdf', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });
      const data = await res.json();
      if (data.success) {
        setSelectedSummary(data.summary);
        setSelectedFilename(data.filename);
        fetchPdfs();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-5 flex flex-col h-[520px]">
      <div className="flex items-center gap-2 mb-4 border-b border-gray-800 pb-3">
        <FileText className="h-5 w-5 text-indigo-400" />
        <h3 className="font-semibold text-white text-lg">Syllabus & PDF Summarizer</h3>
      </div>

      {/* Upload Zone */}
      <div className="border border-dashed border-gray-850 hover:border-gray-700 bg-gray-950/40 rounded-xl p-6 text-center transition mb-4 relative">
        <input 
          type="file" 
          accept=".pdf" 
          onChange={handleFileUpload} 
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          disabled={uploading}
        />
        {uploading ? (
          <div className="flex flex-col items-center justify-center space-y-2">
            <RefreshCw className="h-8 w-8 text-indigo-400 animate-spin" />
            <span className="text-sm font-semibold text-white">Analyzing material with Study Assistant...</span>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center">
            <FileUp className="h-9 w-9 text-indigo-400 mb-2" />
            <span className="text-sm font-semibold text-white">Drop learning material PDF here</span>
            <span className="text-xs text-gray-400 mt-0.5">Click to choose a file from your system</span>
          </div>
        )}
      </div>

      {/* Two column lists */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 min-h-0">
        {/* PDF list */}
        <div className="border border-gray-850 bg-gray-950/40 rounded-xl p-3 flex flex-col min-h-0">
          <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Uploaded Materials</h4>
          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {loadingList ? (
              <div className="h-full flex items-center justify-center"><RefreshCw className="h-4 w-4 animate-spin text-gray-600" /></div>
            ) : pdfs.length === 0 ? (
              <p className="text-xs text-gray-500 text-center py-6">No resources uploaded.</p>
            ) : (
              pdfs.map((pdf) => (
                <div 
                  key={pdf.id}
                  onClick={() => { setSelectedSummary(pdf.summary); setSelectedFilename(pdf.filename); }}
                  className={`p-2.5 rounded-lg border text-left cursor-pointer transition flex items-center gap-2.5 ${
                    selectedFilename === pdf.filename 
                      ? 'bg-indigo-600/10 border-indigo-500 text-indigo-400' 
                      : 'bg-gray-900 border-gray-850 hover:border-gray-800 text-gray-300'
                  }`}
                >
                  <FileText className="h-4 w-4 shrink-0" />
                  <span className="text-xs font-medium truncate">{pdf.filename}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Selected Summary */}
        <div className="border border-gray-850 bg-gray-950/40 rounded-xl p-3 flex flex-col min-h-0">
          <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Study Assistant Insight</h4>
          <div className="flex-1 overflow-y-auto pr-1">
            {selectedSummary ? (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 w-fit text-[10px] font-bold uppercase tracking-wider">
                  <Sparkles className="h-3 w-3" /> Summary
                </div>
                <div className="text-xs text-gray-300 whitespace-pre-line leading-relaxed">{selectedSummary}</div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center text-gray-500 py-6">
                <FileText className="h-8 w-8 mb-1.5 text-gray-700" />
                <p className="text-xs font-semibold">No resource selected</p>
                <p className="text-[10px] text-gray-400 max-w-[160px] mx-auto mt-0.5">Select a PDF material file from the list to display summaries.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
