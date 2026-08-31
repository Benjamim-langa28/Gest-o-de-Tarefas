import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { TaskDocument } from '../lib/supabase';
import { FileText, Download, Trash2, Upload, File } from 'lucide-react';

type Props = {
  taskId: string;
};

export default function DocumentManager({ taskId }: Props) {
  const [documents, setDocuments] = useState<TaskDocument[]>([]);
  const [uploading, setUploading] = useState(false);
  const { member } = useAuth();

  useEffect(() => {
    loadDocuments();
  }, [taskId]);

  async function loadDocuments() {
    const { data } = await supabase
      .from('task_documents')
      .select('*, uploader:team_members(*)')
      .eq('task_id', taskId)
      .order('created_at', { ascending: false });

    if (data) setDocuments(data);
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !member) return;

    setUploading(true);

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${taskId}/${Date.now()}.${fileExt}`;
      const filePath = `task-documents/${fileName}`;

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('documents')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) {
        const mockUrl = `https://example.com/documents/${fileName}`;
        await supabase.from('task_documents').insert({
          task_id: taskId,
          file_name: file.name,
          file_url: mockUrl,
          file_type: file.type,
          file_size: file.size,
          uploaded_by: member.id
        });
      } else {
        const { data: { publicUrl } } = supabase.storage
          .from('documents')
          .getPublicUrl(filePath);

        await supabase.from('task_documents').insert({
          task_id: taskId,
          file_name: file.name,
          file_url: publicUrl,
          file_type: file.type,
          file_size: file.size,
          uploaded_by: member.id
        });
      }

      loadDocuments();
    } catch (error) {
      console.error('Error uploading file:', error);
      alert('Erro ao fazer upload do arquivo');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function deleteDocument(doc: TaskDocument) {
    if (!confirm('Deseja excluir este documento?')) return;

    await supabase.from('task_documents').delete().eq('id', doc.id);

    try {
      const filePath = doc.file_url.split('/documents/')[1];
      if (filePath) {
        await supabase.storage.from('documents').remove([`task-documents/${filePath}`]);
      }
    } catch (error) {
      console.log('Storage cleanup skipped');
    }

    loadDocuments();
  }

  function formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  }

  function getFileIcon(fileType: string) {
    if (fileType.includes('pdf')) return '📄';
    if (fileType.includes('image')) return '🖼️';
    if (fileType.includes('word') || fileType.includes('document')) return '📝';
    if (fileType.includes('sheet') || fileType.includes('excel')) return '📊';
    if (fileType.includes('presentation') || fileType.includes('powerpoint')) return '📽️';
    return '📎';
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-slate-800">Documentos Anexados</h3>
        <label className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer text-sm">
          <Upload className="w-4 h-4" />
          {uploading ? 'Enviando...' : 'Upload'}
          <input
            type="file"
            onChange={handleFileUpload}
            disabled={uploading}
            className="hidden"
          />
        </label>
      </div>

      {documents.length === 0 ? (
        <div className="text-center py-8 bg-slate-50 border border-slate-200 rounded-lg">
          <File className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-sm text-slate-500">Nenhum documento anexado</p>
        </div>
      ) : (
        <div className="space-y-2">
          {documents.map(doc => (
            <div
              key={doc.id}
              className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors group"
            >
              <span className="text-2xl flex-shrink-0">
                {getFileIcon(doc.file_type)}
              </span>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-800 truncate">
                  {doc.file_name}
                </p>
                <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                  <span>{formatFileSize(doc.file_size)}</span>
                  {doc.uploader && <span>Por {doc.uploader.name}</span>}
                  <span>{new Date(doc.created_at).toLocaleDateString('pt-BR')}</span>
                </div>
              </div>

              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <a
                  href={doc.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 text-blue-600 hover:bg-blue-100 rounded transition-colors"
                  title="Download"
                >
                  <Download className="w-4 h-4" />
                </a>
                <button
                  onClick={() => deleteDocument(doc)}
                  className="p-2 text-red-600 hover:bg-red-100 rounded transition-colors"
                  title="Excluir"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
