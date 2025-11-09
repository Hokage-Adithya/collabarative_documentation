import React, { useState, useEffect } from 'react';
import { documentService, Collaborator } from '../services/documentService';

interface ShareModalProps {
  documentId: number;
  isOwner: boolean;
  onClose: () => void;
}

const ShareModal: React.FC<ShareModalProps> = ({ documentId, isOwner, onClose }) => {
  const [email, setEmail] = useState('');
  const [canEdit, setCanEdit] = useState(true);
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadCollaborators();
  }, [documentId]);

  const loadCollaborators = async () => {
    try {
      const data = await documentService.getCollaborators(documentId);
      setCollaborators(data);
    } catch (err) {
      console.error('Failed to load collaborators:', err);
    }
  };

  const handleShare = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      await documentService.shareDocument(documentId, email, canEdit);
      setSuccess(`Document shared with ${email}`);
      setEmail('');
      loadCollaborators();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to share document');
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (userId: number) => {
    if (!window.confirm('Remove this collaborator?')) return;

    try {
      await documentService.removeCollaborator(documentId, userId);
      setSuccess('Collaborator removed');
      loadCollaborators();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to remove collaborator');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold">Share Document</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-2xl"
          >
            ×
          </button>
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
            {success}
          </div>
        )}

        {isOwner && (
          <form onSubmit={handleShare} className="mb-6">
            <div className="mb-4">
              <label className="block text-gray-700 text-sm font-bold mb-2">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="user@example.com"
                required
              />
            </div>

            <div className="mb-4">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={canEdit}
                  onChange={(e) => setCanEdit(e.target.checked)}
                  className="mr-2"
                />
                <span className="text-sm text-gray-700">
                  Can edit (uncheck for view-only access)
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 text-white py-2 px-4 rounded-md hover:bg-indigo-700 disabled:bg-gray-400"
            >
              {loading ? 'Sharing...' : 'Share Document'}
            </button>
          </form>
        )}

        <div>
          <h3 className="text-lg font-semibold mb-3">Collaborators</h3>
          {collaborators.length === 0 ? (
            <p className="text-gray-500 text-sm">No collaborators yet</p>
          ) : (
            <div className="space-y-2">
              {collaborators.map((collaborator) => (
                <div
                  key={collaborator.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded"
                >
                  <div>
                    <div className="font-medium">{collaborator.username}</div>
                    <div className="text-sm text-gray-600">{collaborator.email}</div>
                    <div className="text-xs text-gray-500">
                      {collaborator.can_edit ? 'Can edit' : 'View only'}
                    </div>
                  </div>
                  {isOwner && (
                    <button
                      onClick={() => handleRemove(collaborator.id)}
                      className="text-red-600 hover:text-red-800 text-sm"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ShareModal;
