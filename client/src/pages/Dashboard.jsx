import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import api from '../services/api';
import { Upload, FileText, Clock } from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [uploads, setUploads] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    api.get('/upload/history?limit=5').then(({ data }) => setUploads(data.uploads)).catch(() => {});
  }, []);

  const handleUpload = async (file) => {
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const { data } = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setUploads((prev) => [
        { id: data.upload_id, original_name: file.name, parse_status: 'processing', question_count: 0 },
        ...prev,
      ]);
    } catch (err) {
      alert(err.response?.data?.error || '上传失败');
    } finally {
      setUploading(false);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleUpload(file);
  };

  return (
    <div>
      <div className="page-header">
        <h1>首页</h1>
        <p>欢迎回来，{user?.nickname || user?.username}</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>上传题目</h3>
        </div>
        <div
          className={`upload-zone ${dragOver ? 'dragover' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          onClick={() => document.getElementById('fileInput').click()}
        >
          <Upload size={36} color="var(--text-secondary)" />
          <p>点击或拖拽文件到此处上传（Word、PDF、图片等）</p>
          {uploading && <p style={{ color: 'var(--primary)', marginTop: 8 }}>上传中...</p>}
          <input
            id="fileInput"
            type="file"
            style={{ display: 'none' }}
            accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.md,.rtf,.odt,.png,.jpg,.jpeg,.gif,.bmp,.webp"
            onChange={(e) => handleUpload(e.target.files[0])}
          />
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>最近上传</h3>
          <button className="btn btn-sm btn-secondary" onClick={() => navigate('/tree')}>
            管理题库
          </button>
        </div>
        {uploads.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>还没有上传记录</p>
        ) : (
          uploads.map((u) => (
            <div key={u.id} className="question-item" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <FileText size={18} color="var(--text-secondary)" />
              <span style={{ flex: 1 }}>{u.original_name}</span>
              <span className={`status-tag status-${u.parse_status}`}>
                {u.parse_status === 'done' ? `已解析 ${u.question_count} 题` : u.parse_status}
              </span>
              <Clock size={14} color="var(--text-secondary)" />
            </div>
          ))
        )}
      </div>
    </div>
  );
}