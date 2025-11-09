import { io, Socket } from 'socket.io-client';

const WS_URL = process.env.REACT_APP_WS_URL || 'http://localhost:8000';

class WebSocketService {
  private socket: Socket | null = null;
  private documentId: number | null = null;

  connect(token: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.socket = io(WS_URL, {
        auth: { token },
        transports: ['websocket'],
      });

      this.socket.on('connect', () => {
        console.log('WebSocket connected');
        resolve();
      });

      this.socket.on('connect_error', (error) => {
        console.error('WebSocket connection error:', error);
        reject(error);
      });

      this.socket.on('disconnect', () => {
        console.log('WebSocket disconnected');
      });
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.documentId = null;
    }
  }

  async joinDocument(documentId: number): Promise<any> {
    if (!this.socket) {
      throw new Error('WebSocket not connected');
    }

    return new Promise((resolve, reject) => {
      this.socket!.emit('join_document', { document_id: documentId }, (response: any) => {
        if (response.error) {
          reject(new Error(response.error));
        } else {
          this.documentId = documentId;
          resolve(response);
        }
      });
    });
  }

  sendTextChange(changes: any, version: number): void {
    if (!this.socket || !this.documentId) {
      throw new Error('Not connected to a document');
    }

    this.socket.emit('text_change', {
      changes,
      version,
    });
  }

  sendCursorMove(line: number, column: number): void {
    if (!this.socket || !this.documentId) {
      throw new Error('Not connected to a document');
    }

    this.socket.emit('cursor_move', {
      line,
      column,
    });
  }

  sendSelectionChange(selection: any): void {
    if (!this.socket || !this.documentId) {
      throw new Error('Not connected to a document');
    }

    this.socket.emit('selection_change', {
      selection,
    });
  }

  onTextChange(callback: (data: any) => void): void {
    if (this.socket) {
      this.socket.on('text_change', callback);
    }
  }

  onCursorMove(callback: (data: any) => void): void {
    if (this.socket) {
      this.socket.on('cursor_move', callback);
    }
  }

  onSelectionChange(callback: (data: any) => void): void {
    if (this.socket) {
      this.socket.on('selection_change', callback);
    }
  }

  onUserJoined(callback: (data: any) => void): void {
    if (this.socket) {
      this.socket.on('user_joined', callback);
    }
  }

  onUserLeft(callback: (data: any) => void): void {
    if (this.socket) {
      this.socket.on('user_left', callback);
    }
  }

  offAllListeners(): void {
    if (this.socket) {
      this.socket.off('text_change');
      this.socket.off('cursor_move');
      this.socket.off('selection_change');
      this.socket.off('user_joined');
      this.socket.off('user_left');
    }
  }
}

export default new WebSocketService();
