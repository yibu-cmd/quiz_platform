import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { ChevronLeft, ChevronRight, Code } from 'lucide-react';

const typeLabels = {
  single_choice: '单选题',
  multi_choice: '多选题',
  true_false: '判断题',
  fill_blank: '填空题',
  short_answer: '简答题',
  programming: '编程题',
};

export default function QuestionBank() {
  const { nodeId } = useParams();
  const navigate = useNavigate();
  const [questions, setQuestions] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [nodeName, setNodeName] = useState('');
  const limit = 20;

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/questions/bank/${nodeId}`, {
        params: { page, limit, status: 'approved' },
      });
      setQuestions(data.questions);
      setTotal(data.total);
    } catch (err) {
      console.error('加载题目失败', err);
    } finally {
      setLoading(false);
    }
  }, [nodeId, page]);

  useEffect(() => {
    loadQuestions();
    api.get(`/nodes/tree`).then(({ data }) => {
      const findNode = (nodes) => {
        for (const n of nodes) {
          if (n.id === parseInt(nodeId)) return n.name;
          if (n.children) {
            const found = findNode(n.children);
            if (found) return found;
          }
        }
        return null;
      };
      const name = findNode(data);
      if (name) setNodeName(name);
    }).catch(() => {});
  }, [nodeId, loadQuestions]);

  const totalPages = Math.ceil(total / limit);

  return (
    <div>
      <div className="page-header">
        <button
          className="btn btn-sm btn-secondary"
          onClick={() => navigate('/tree')}
          style={{ marginBottom: 12 }}
        >
          <ChevronLeft size={16} /> 返回题库管理
        </button>
        <h1>{nodeName || '题库'}</h1>
        <p>共 {total} 道题目</p>
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-secondary)' }}>加载中...</p>
      ) : questions.length === 0 ? (
        <div className="card">
          <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '40px 0' }}>
            该题库还没有题目，请上传文件或手动添加
          </p>
        </div>
      ) : (
        <div className="card">
          {questions.map((q) => (
            <div key={q.id} className="question-item">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <span className={`question-type type-${q.type}`}>{typeLabels[q.type] || q.type}</span>
                <span className={`difficulty-${q.difficulty}`} style={{ fontSize: '0.8rem' }}>
                  {q.difficulty === 'easy' ? '简单' : q.difficulty === 'medium' ? '中等' : '困难'}
                </span>
                {q.type === 'programming' && (
                  <button
                    className="btn btn-sm btn-primary"
                    style={{ marginLeft: 'auto' }}
                    onClick={() => navigate(`/code/${q.id}`)}
                  >
                    <Code size={14} /> 在线编程
                  </button>
                )}
              </div>
              <div style={{ fontWeight: 500, marginBottom: 8, lineHeight: 1.7 }}>{q.content}</div>
              {q.options && (
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 8 }}>
                  {q.options.map((opt, i) => (
                    <div key={i}>{opt}</div>
                  ))}
                </div>
              )}
              <div style={{ fontSize: '0.85rem', color: 'var(--success)' }}>
                答案：{q.answer}
              </div>
              {q.explanation && (
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                  解析：{q.explanation}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="pagination">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            <ChevronLeft size={14} /> 上一页
          </button>
          <span>{page} / {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
            下一页 <ChevronRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
}