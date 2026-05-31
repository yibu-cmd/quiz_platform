import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Play, Send, ChevronLeft, Loader } from 'lucide-react';

export default function CodeEditor() {
  const { questionId } = useParams();
  const navigate = useNavigate();
  const [question, setQuestion] = useState(null);
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    api.get(`/questions/bank/0?page=1&limit=100`).then(({ data }) => {
      const q = data.questions.find((q) => q.id === parseInt(questionId));
      if (q) setQuestion(q);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [questionId]);

  const handleRun = async () => {
    setRunning(true);
    setResult(null);
    try {
      const { data } = await api.post('/judge/run', { code, language, input: '' });
      setResult({ type: 'run', ...data });
    } catch (err) {
      setResult({ type: 'run', result: 'runtime_error', error: err.response?.data?.error || '运行失败' });
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    setRunning(true);
    setResult(null);
    try {
      const { data } = await api.post('/judge/submit', { question_id: questionId, code, language });
      setResult({ type: 'submit', ...data });
    } catch (err) {
      setResult({ type: 'submit', result: 'runtime_error', error: err.response?.data?.error || '提交失败' });
    } finally {
      setRunning(false);
    }
  };

  const resultLabel = {
    accepted: '通过',
    wrong_answer: '答案错误',
    time_limit_exceeded: '超时',
    runtime_error: '运行错误',
  };

  if (loading) {
    return <div className="loading-screen">加载中...</div>;
  }

  if (!question) {
    return (
      <div>
        <p>题目不存在</p>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>
          <ChevronLeft size={16} /> 返回
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <button
          className="btn btn-sm btn-secondary"
          onClick={() => navigate(-1)}
          style={{ marginBottom: 12 }}
        >
          <ChevronLeft size={16} /> 返回
        </button>
        <h1>{question.content}</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: 8 }}>
          {question.explanation}
        </p>
      </div>

      <div className="code-editor-area">
        <div className="code-panel">
          <div className="code-panel-header">
            <select value={language} onChange={(e) => setLanguage(e.target.value)}>
              <option value="javascript">JavaScript</option>
              <option value="python">Python</option>
            </select>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-sm btn-secondary" onClick={handleRun} disabled={running}>
                <Play size={14} /> {running ? '运行中...' : '运行'}
              </button>
              <button className="btn btn-sm btn-primary" onClick={handleSubmit} disabled={running}>
                <Send size={14} /> {running ? '提交中...' : '提交'}
              </button>
            </div>
          </div>
          <textarea
            className="code-textarea"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder={
              language === 'javascript'
                ? '// 在此输入 JavaScript 代码\nconsole.log("Hello, World!");'
                : '# 在此输入 Python 代码\nprint("Hello, World!")'
            }
            spellCheck={false}
          />
        </div>

        <div className="result-panel">
          <div className="code-panel-header">
            <span>运行结果</span>
          </div>
          <div className="result-content">
            {running ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-secondary)' }}>
                <Loader size={16} style={{ animation: 'spin 1s linear infinite' }} /> 执行中...
              </div>
            ) : result ? (
              <div>
                <div style={{ marginBottom: 12 }}>
                  <span className={`status-tag status-${result.result}`}>
                    {resultLabel[result.result] || result.result}
                  </span>
                  {result.time_used !== undefined && (
                    <span style={{ marginLeft: 12, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      耗时: {result.time_used}ms
                    </span>
                  )}
                </div>
                {result.error && (
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--error)', marginBottom: 4 }}>错误信息：</div>
                    <pre>{result.error}</pre>
                  </div>
                )}
                {result.output !== undefined && result.output !== '' && (
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 4 }}>输出：</div>
                    <pre>{result.output}</pre>
                  </div>
                )}
                {result.type === 'submit' && result.result === 'accepted' && (
                  <div style={{ marginTop: 12, color: 'var(--success)', fontWeight: 500 }}>
                    恭喜，答案正确！
                  </div>
                )}
              </div>
            ) : (
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                编写代码后点击「运行」测试，或点击「提交」进行判题
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}