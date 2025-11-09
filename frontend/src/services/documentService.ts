import api from './api';

export interface Document {
  id: number;
  title: string;
  content: string;
  owner_id: number;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface Collaborator {
  id: number;
  email: string;
  username: string;
  can_edit: boolean;
}

export interface CreateDocumentData {
  title: string;
  content?: string;
  is_public?: boolean;
}

export interface UpdateDocumentData {
  title?: string;
  content?: string;
  is_public?: boolean;
}

export interface ShareDocumentData {
  email: string;
  can_edit: boolean;
}

export const documentService = {
  getDocuments: async (): Promise<Document[]> => {
    const response = await api.get('/api/documents/');
    return response.data;
  },

  getDocument: async (id: number): Promise<Document> => {
    const response = await api.get(`/api/documents/${id}`);
    return response.data;
  },

  createDocument: async (data: CreateDocumentData): Promise<Document> => {
    const response = await api.post('/api/documents/', data);
    return response.data;
  },

  updateDocument: async (id: number, data: UpdateDocumentData): Promise<Document> => {
    const response = await api.put(`/api/documents/${id}`, data);
    return response.data;
  },

  deleteDocument: async (id: number): Promise<void> => {
    await api.delete(`/api/documents/${id}`);
  },

  shareDocument: async (documentId: number, email: string, canEdit: boolean = true) => {
    const response = await api.post(`/api/documents/${documentId}/share`, {
      email,
      can_edit: canEdit,
    });
    return response.data;
  },

  getCollaborators: async (documentId: number): Promise<Collaborator[]> => {
    const response = await api.get(`/api/documents/${documentId}/collaborators`);
    return response.data;
  },

  removeCollaborator: async (documentId: number, userId: number) => {
    const response = await api.delete(`/api/documents/${documentId}/collaborators/${userId}`);
    return response.data;
  },
};
