import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Folder, FolderOpen, BookOpen, Plus, Trash2, Upload } from 'lucide-react';

export default function QuestionTree() {
  const [tree, setTree] = useState([]);
  const [creating, setCreating] = useState({ show: false, parentId: null });
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState('folder');
  const [uploading, setUploading] = useState(false);
  const navigate = useNavigate();

  const loadTree = useCallback(async () => {
    try {
      const { data } = await api.get('/nodes/tree');
      setTree(data);
    } catch (err) {
      console.error('加载题库树失败', err);
    }
  }, []);

  useEffect(() => { loadTree(); }, [loadTree]);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    try {
      await api.post('/nodes', {
        parent_id: creating.parentId,
        name: newName,
        type: newType,
      });
      setCreating({ show: false, parentId: null });
      setNewName('');
      await loadTree();
    } catch (err) {
      alert(err.response?.data?.error || '创建失败');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('确定删除？子节点也会一并删除。')) return;
    try {
      await api.delete(`/nodes/${id}`);
      await loadTree();
    } catch (err) {
      alert(err.response?.data?.error || '删除失败');
    }
  };

  const handleFileUpload = async (e, nodeId) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const { data: uploadRes } = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      alert(`文件已上传，正在解析中（上传ID: ${uploadRes.upload_id}）`);
    } catch (err) {
      alert(err.response?.data?.error || '上传失败');
    } finally {
      setUploading(false);
    }
  };

  const renderNode = (node, depth = 0) => {
    const isFolder = node.type === 'folder';
    const Icon = isFolder ? Folder : BookOpen;

    return (
      <div key={node.id}>
        <div
          className={`tree-node ${node.type}`}
          style={{ paddingLeft: 12 + depth * 24 }}
          onClick={() => {
            if (node.type === 'bank') {
              navigate(`/bank/${node.id}`);
            }
          }}
        >
          <Icon size={16} color={isFolder ? 'var(--warning)' : 'var(--primary)'} />
          <span style={{ flex: 1 }}>{node.name}</span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            {isFolder ? '目录' : '题库'}
          </span>
          <button
            className="btn btn-sm"
            style={{ padding: '2px 6px', fontSize: '0.7rem' }}
            onClick={(e) => {
              e.stopPropagation();
              setCreating({ show: true, parentId: node.id });
            }}
          >
            <Plus size={12} />
          </button>
          {node.type === 'bank' && (
            <label className="btn btn-sm" style={{ padding: '2px 6px', fontSize: '0.7rem', cursor: 'pointer' }}>
              <Upload size={12} />
              <input
                type="file"
                style={{ display: 'none' }}
                accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.md,.rtf,.odt,.png,.jpg,.jpeg,.gif,.bmp,.webp"
                onChange={(e) => handleFileUpload(e, node.id)}
                onClick={(e) => e.stopPropagation()}
              />
            </label>
          )}
          <button
            className="btn btn-sm"
            style={{ padding: '2px 6px', fontSize: '0.7rem' }}
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(node.id);
            }}
          >
            <Trash2 size={12} />
          </button>
        </div>
        {node.children && node.children.length > 0 && (
          <div className="tree-children">
            {node.children.map((child) => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div>
      <div className="page-header">
        <h1>题库管理</h1>
        <p>像文件夹一样管理题库结构，点击题库开始刷题</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>题库目录</h3>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="btn btn-sm btn-primary"
              onClick={() => setCreating({ show: true, parentId: null })}
            >
              <Plus size={14} /> 新建
            </button>
          </div>
        </div>

        {tree.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', padding: '20px 0', textAlign: 'center' }}>
            还没有题库，点击「新建」创建第一个目录或题库
          </p>
        ) : (
          <div className="tree-container">
            {tree.map((node) => renderNode(node))}
          </div>
        )}
      </div>

      {creating.show && (
        <div className="modal-overlay" onClick={() => setCreating({ show: false, parentId: null })}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>新建节点</h2>
            <div className="form-group">
              <label>节点类型</label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value)}
                style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 'var(--radius)' }}
              >
                <option value="folder">目录（不可刷题）</option>
                <option value="bank">题库（可刷题）</option>
              </select>
            </div>
            <div className="form-group">
              <label>名称</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="如：数据结构 第一章"
                autoFocus
                onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              />
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setCreating({ show: false, parentId: null })}>
                取消
              </button>
              <button className="btn btn-primary" onClick={handleCreate}>
                创建
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}