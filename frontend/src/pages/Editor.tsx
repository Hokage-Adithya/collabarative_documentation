import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { documentService, Document } from '../services/documentService';
import websocketService from '../services/websocketService';
import ShareModal from '../components/ShareModal';
import RichTextEditor from '../components/RichTextEditor';
import AIAssistant from '../components/AIAssistant';
import PresenceIndicator from '../components/PresenceIndicator';

const Editor: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [document, setDocument] = useState<Document | null>(null);
  const [content, setContent] = useState('');
  const [title, setTitle] = useState('');
  const [activeUsers, setActiveUsers] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [connected, setConnected] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showAI, setShowAI] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [canEdit, setCanEdit] = useState(true);
  const [selectedText, setSelectedText] = useState('');
  const [cursorIndex, setCursorIndex] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const saveTimeoutRef = useRef<NodeJS.Timeout>();
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!id) return;

    const init = async () => {
      try {
        console.log('Loading document:', id);
        // Load document
        const doc = await documentService.getDocument(parseInt(id));
        console.log('Document loaded:', doc);
        setDocument(doc);
        setContent(doc.content);
        setTitle(doc.title);
        const ownerStatus = doc.owner_id === user?.id;
        setIsOwner(ownerStatus);

        // Check edit permissions
        if (ownerStatus) {
          setCanEdit(true);
        } else {
          // Check if user is a collaborator with edit permission
          try {
            const collaborators = await documentService.getCollaborators(parseInt(id));
            const currentUserCollab = collaborators.find(c => c.id === user?.id);
            setCanEdit(currentUserCollab?.can_edit || false);
            console.log('Edit permission:', currentUserCollab?.can_edit || false);
          } catch (err) {
            console.log('Not a collaborator, setting to read-only');
            setCanEdit(false);
          }
        }

        // Connect to WebSocket
        const token = localStorage.getItem('access_token');
        if (token) {
          console.log('Connecting to WebSocket...');
          await websocketService.connect(token);
          console.log('WebSocket connected, joining document...');
          const response = await websocketService.joinDocument(parseInt(id));
          console.log('Joined document:', response);
          setConnected(true);
          setActiveUsers(Array.isArray(response.active_users) ? response.active_users : []);

          // Set up WebSocket listeners
          websocketService.onTextChange((data) => {
            console.log('Received text change:', data);
            if (data.user_id !== user?.id) {
              setContent(data.changes.content);
            }
          });

          websocketService.onUserJoined((data) => {
            console.log('User joined:', data.username);
          });

          websocketService.onUserLeft((data) => {
            console.log('User left:', data.username);
          });
        }
      } catch (error) {
        console.error('Failed to initialize editor:', error);
        alert('Failed to load document');
        navigate('/dashboard');
      }
    };

    init();

    return () => {
      console.log('Cleaning up editor...');
      websocketService.offAllListeners();
      websocketService.disconnect();
    };
  }, [id, navigate, user?.id]);

  const handleContentChange = (newContent: string) => {
    if (!canEdit) {
      alert('You only have view-only access to this document');
      return;
    }

    setContent(newContent);

    // Send change to other users via WebSocket
    if (connected && websocketService) {
      try {
        websocketService.sendTextChange(
          { content: newContent },
          Date.now()
        );
      } catch (error) {
        console.error('Failed to send text change:', error);
      }
    }

    // Auto-save after 1 second of no changes
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(() => {
      handleSave(newContent);
    }, 1000);
  };

  const handleTitleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!canEdit) {
      alert('You only have view-only access to this document');
      return;
    }

    const newTitle = e.target.value;
    setTitle(newTitle);

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(() => {
      handleSave(content, newTitle);
    }, 1000);
  };

  const handleSave = async (contentToSave?: string, titleToSave?: string) => {
    if (!id) return;

    setSaving(true);
    try {
      console.log('Saving document...');
      await documentService.updateDocument(parseInt(id), {
        content: contentToSave || content,
        title: titleToSave || title,
      });
      console.log('Document saved successfully');
    } catch (error) {
      console.error('Failed to save document:', error);
      alert('Failed to save document. Your changes may not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleSelectionChange = (range: any, selection: string) => {
    setSelectedText(selection);
  };

  const handleCursorChange = (index: number) => {
    setCursorIndex(index);
    if (connected) {
      websocketService.sendCursorMove(index, 0);
    }
  };

  const handleAIInsert = (text: string) => {
    // Insert AI text at the end of current content
    const newContent = content + '\n\n' + text;
    setContent(newContent);
    handleSave(newContent);
  };

  const handleAIReplace = (text: string) => {
    // Replace selected text with AI suggestion
    if (selectedText && content.includes(selectedText)) {
      const newContent = content.replace(selectedText, text);
      setContent(newContent);
      handleSave(newContent);
      setSelectedText('');
    } else {
      // If no selection, just insert at the end
      handleAIInsert(text);
    }
  };

  const handleCursorMove = () => {
    if (!textareaRef.current || !connected) return;

    const textarea = textareaRef.current;
    const position = textarea.selectionStart;
    const textBeforeCursor = textarea.value.substring(0, position);
    const lines = textBeforeCursor.split('\n');
    const line = lines.length - 1;
    const column = lines[lines.length - 1].length;

    websocketService.sendCursorMove(line, column);
  };

  if (!document) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <div className="border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4 flex-1">
              <button
                onClick={() => navigate('/dashboard')}
                className="text-gray-600 hover:text-gray-900"
              >
                 Back
              </button>
              <input
                type="text"
                value={title}
                onChange={handleTitleChange}
                className={`text-xl font-semibold border-none focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded px-2 py-1 ${!canEdit ? 'bg-gray-50 cursor-not-allowed' : ''}`}
                readOnly={!canEdit}
              />
            </div>
            <div className="flex items-center space-x-4">
              <PresenceIndicator users={activeUsers} currentUserId={user?.id} />
              
              <button
                onClick={() => setShowAI(!showAI)}
                className={`${showAI ? 'bg-purple-600' : 'bg-gray-600'} text-white px-4 py-2 rounded-md hover:opacity-90 text-sm font-medium`}
                title="AI Assistant"
              >
                🤖 AI
              </button>
              
              <button
                onClick={() => setShowShareModal(true)}
                className="bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700 text-sm font-medium"
              >
                Share
              </button>
              <span className="text-sm text-gray-500">
                {saving ? 'Saving...' : 'Saved'}
              </span>
              <span className="text-sm text-gray-500">
                {connected ? `🟢 Online` : '🔴 Offline'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 relative max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        {!canEdit && (
          <div className="mb-4 bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded">
            <p className="text-sm font-medium">
              📖 View-only mode - You do not have permission to edit this document
            </p>
          </div>
        )}
        
        <div className="h-full">
          <RichTextEditor
            value={content}
            onChange={handleContentChange}
            readOnly={!canEdit}
            onSelectionChange={handleSelectionChange}
            onCursorChange={handleCursorChange}
          />
        </div>

        {showAI && (
          <AIAssistant
            selectedText={selectedText}
            onInsert={handleAIInsert}
            onReplace={handleAIReplace}
          />
        )}
      </div>

      {showShareModal && (
        <ShareModal
          documentId={parseInt(id!)}
          isOwner={isOwner}
          onClose={() => setShowShareModal(false)}
        />
      )}
    </div>
  );
};

export default Editor;
