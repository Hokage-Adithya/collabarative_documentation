import React, { useState } from 'react';
import api from '../services/api';

interface AIAssistantProps {
  selectedText: string;
  onInsert: (text: string) => void;
  onReplace: (text: string) => void;
}

const AIAssistant: React.FC<AIAssistantProps> = ({ selectedText, onInsert, onReplace }) => {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [chatResponse, setChatResponse] = useState('');

  const handleAction = async (action: string) => {
    if (!selectedText && action !== 'continue') {
      alert('Please select some text first');
      return;
    }

    setLoading(true);
    setResult('');

    try {
      const response = await api.post('/api/ai/assist', {
        text: selectedText || 'Continue writing this document.',
        action: action
      });

      if (response.data && response.data.result) {
        setResult(response.data.result);
      } else {
        throw new Error('Invalid response from AI');
      }
    } catch (error: any) {
      console.error('AI error:', error);
      const errorMsg = error.response?.data?.detail || error.message || 'AI assistant failed';
      alert(`AI Error: ${errorMsg}`);
      setResult('');
    } finally {
      setLoading(false);
    }
  };

  const handleChat = async () => {
    if (!chatInput.trim()) {
      alert('Please enter a question');
      return;
    }

    setLoading(true);
    setChatResponse('');
    
    try {
      const response = await api.post('/api/ai/chat', {
        text: chatInput,
        action: 'chat'
      });

      if (response.data && response.data.message) {
        setChatResponse(response.data.message);
      } else {
        throw new Error('Invalid response from AI');
      }
    } catch (error: any) {
      console.error('AI chat error:', error);
      const errorMsg = error.response?.data?.detail || error.message || 'AI chat failed';
      alert(`AI Chat Error: ${errorMsg}`);
      setChatResponse('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed right-4 top-20 w-80 bg-white rounded-lg shadow-xl border border-gray-200 p-4 max-h-[80vh] overflow-y-auto z-50">
      <h3 className="text-lg font-bold mb-4 flex items-center text-gray-800">
        <span className="mr-2">🤖</span>
        AI Writing Assistant
      </h3>

      {selectedText && (
        <div className="mb-4 p-2 bg-blue-50 rounded text-sm border border-blue-200">
          <div className="font-semibold text-blue-900 mb-1">Selected text:</div>
          <div className="text-blue-700 italic truncate max-h-20 overflow-hidden">{selectedText.substring(0, 150)}...</div>
        </div>
      )}

      <div className="space-y-2 mb-4">
        <button
          onClick={() => handleAction('continue')}
          disabled={loading}
          className="w-full bg-indigo-600 text-white px-3 py-2 rounded text-sm font-medium hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors shadow-sm active:transform active:scale-95"
        >
          ✏️ Continue Writing
        </button>
        
        <button
          onClick={() => handleAction('summarize')}
          disabled={loading || !selectedText}
          className="w-full bg-purple-600 text-white px-3 py-2 rounded text-sm font-medium hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors shadow-sm active:transform active:scale-95"
        >
          📝 Summarize
        </button>
        
        <button
          onClick={() => handleAction('fix_grammar')}
          disabled={loading || !selectedText}
          className="w-full bg-green-600 text-white px-3 py-2 rounded text-sm font-medium hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors shadow-sm active:transform active:scale-95"
        >
          ✅ Fix Grammar
        </button>
        
        <div className="flex space-x-2">
          <button
            onClick={() => handleAction('make_professional')}
            disabled={loading || !selectedText}
            className="flex-1 bg-blue-600 text-white px-2 py-2 rounded text-xs font-medium hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors shadow-sm active:transform active:scale-95"
          >
            👔 Professional
          </button>
          <button
            onClick={() => handleAction('make_casual')}
            disabled={loading || !selectedText}
            className="flex-1 bg-orange-600 text-white px-2 py-2 rounded text-xs font-medium hover:bg-orange-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors shadow-sm active:transform active:scale-95"
          >
            😊 Casual
          </button>
        </div>
      </div>

      {loading && (
        <div className="text-center py-4 bg-gray-50 rounded">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          <p className="text-sm text-gray-600 mt-2 font-medium">AI is thinking...</p>
        </div>
      )}

      {result && !loading && (
        <div className="mb-4 p-3 bg-gray-50 rounded border border-gray-200">
          <div className="font-semibold text-sm mb-2 text-gray-800">AI Suggestion:</div>
          <div className="text-sm mb-3 whitespace-pre-wrap text-gray-700 max-h-40 overflow-y-auto">{result}</div>
          <div className="flex space-x-2">
            <button
              onClick={() => onReplace(result)}
              className="flex-1 bg-green-600 text-white px-3 py-2 rounded text-xs font-medium hover:bg-green-700 transition-colors shadow-sm active:transform active:scale-95"
            >
              Replace
            </button>
            <button
              onClick={() => onInsert(result)}
              className="flex-1 bg-blue-600 text-white px-3 py-2 rounded text-xs font-medium hover:bg-blue-700 transition-colors shadow-sm active:transform active:scale-95"
            >
              Insert
            </button>
            <button
              onClick={() => setResult('')}
              className="px-3 py-2 border border-gray-300 rounded text-xs font-medium hover:bg-gray-100 transition-colors shadow-sm active:transform active:scale-95"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      <div className="border-t pt-4 mt-4">
        <div className="font-semibold text-sm mb-2 text-gray-800">💬 Ask AI</div>
        <textarea
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          onKeyPress={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleChat();
            }
          }}
          placeholder="Ask a question about your document..."
          className="w-full px-3 py-2 border border-gray-300 rounded text-sm mb-2 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          rows={3}
        />
        <button
          onClick={handleChat}
          disabled={loading || !chatInput.trim()}
          className="w-full bg-indigo-600 text-white px-3 py-2 rounded text-sm font-medium hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors shadow-sm active:transform active:scale-95"
        >
          Ask AI
        </button>

        {chatResponse && !loading && (
          <div className="mt-3 p-3 bg-indigo-50 rounded text-sm border border-indigo-200">
            <div className="font-semibold text-indigo-900 mb-1">AI:</div>
            <div className="text-indigo-800">{chatResponse}</div>
            <button
              onClick={() => setChatResponse('')}
              className="mt-2 text-xs text-indigo-600 hover:text-indigo-800 font-medium"
            >
              Clear response
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AIAssistant;
